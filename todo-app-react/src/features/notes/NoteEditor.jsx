import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import ScreenshotCapture from '@/shared/components/ScreenshotCapture';
import OCRCapture from '@/shared/components/OCRCapture';
import LinkEmbed, { LinkPreview } from '@/shared/components/LinkEmbed';
import {
  markdownToRichHtml,
  richHtmlToMarkdown,
  sanitizeRichHtml,
  resolveImageReference,
  isSafeMediaUrl,
  isSafeLinkUrl
} from './noteRichText';
import {
  Bold, Italic, Underline, Strikethrough, Heading, List, ListOrdered,
  CheckSquare, Quote, Code2, FileCode, ImagePlus, Link as LinkIcon,
  Bookmark, X, Eye, Edit3, Archive, Share2, Check, ZoomIn,
  ChevronLeft, ChevronRight, FileText
} from 'lucide-react';

const TEMPLATES = {
  meeting: {
    title: 'Meeting Notes',
    content: '# Meeting Notes\n\n## Date & Attendees\n- Date: \n- Attendees: \n\n## Agenda\n- \n\n## Action Items\n- [ ] Follow up\n'
  },
  project: {
    title: 'Project Plan',
    content: '# Project Plan\n\n## Objective\n\n\n## Milestones\n1. Phase 1\n2. Phase 2\n\n## Tasks\n- [ ] Scope architecture\n'
  },
  technical: {
    title: 'Technical Spec',
    content: '# Technical Note\n\n## Overview\n\n\n```js\n// Implementation snippet\n```\n'
  }
};

function blocksToMarkdown(note) {
  if (!note) return '';
  if (typeof note.content === 'string' && note.content.trim()) return note.content;
  if (Array.isArray(note.blocks)) {
    return note.blocks
      .map((b) => {
        if (b.type === 'heading1') return `# ${b.content || ''}`;
        if (b.type === 'heading2') return `## ${b.content || ''}`;
        if (b.type === 'heading3') return `### ${b.content || ''}`;
        if (b.type === 'bullet') return `- ${b.content || ''}`;
        if (b.type === 'numbered') return `1. ${b.content || ''}`;
        if (b.type === 'todo') return `- [${b.checked ? 'x' : ' '}] ${b.content || ''}`;
        if (b.type === 'code') return `\`\`\`\n${b.content || ''}\n\`\`\``;
        return typeof b.content === 'string' ? b.content : '';
      })
      .join('\n');
  }
  return '';
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Empty image data'));
        return;
      }

      // Preserve SVGs & animated GIFs directly without rasterizing onto canvas
      if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
        resolve(rawUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 1280;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            resolve(rawUrl);
            return;
          }
          if (w <= maxW) {
            resolve(rawUrl);
            return;
          }
          h = Math.round((h * maxW) / w);
          w = maxW;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const out = canvas.toDataURL(outputType, 0.85);
          resolve(out && out.startsWith('data:image/') && out.length > 24 ? out : rawUrl);
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function renderInlineMarkdownNodes(text, images, onZoomImage) {
  const tokenRegex = /(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*)/g;
  const parts = String(text ?? '').split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    const imgMatch = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const src = resolveImageReference(imgMatch[2].trim(), images);
      if (!src) return imgMatch[1] || part;
      return (
        <span
          key={idx}
          className="life-inline-img-wrap"
          onClick={() => onZoomImage({ url: src, name: imgMatch[1] || 'Image' })}
        >
          <img src={src} alt={imgMatch[1] || 'Note image'} />
        </span>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch && isSafeLinkUrl(linkMatch[2].trim())) {
      return (
        <a
          key={idx}
          href={linkMatch[2].trim()}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#225BFF] dark:text-blue-400 underline font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }

    if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
      return (
        <strong key={idx}>
          <em>{part.slice(3, -3)}</em>
        </strong>
      );
    }

    if (
      ((part.startsWith('**') && part.endsWith('**')) ||
        (part.startsWith('__') && part.endsWith('__'))) &&
      part.length > 4
    ) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return <s key={idx}>{part.slice(2, -2)}</s>;
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

const NoteEditor = ({ note, folders = ['Personal', 'Work', 'Ideas', 'Archive'], onSave, onClose }) => {
  const initialMarkdown = blocksToMarkdown(note);
  const initialImages = Array.isArray(note?.images) ? note.images : [];
  const initialHtml = note?.richHtml
    ? sanitizeRichHtml(note.richHtml)
    : markdownToRichHtml(initialMarkdown, initialImages);

  const [noteData, setNoteData] = useState({
    title: note?.title || '',
    content: initialMarkdown,
    richHtml: initialHtml,
    folder: note?.folder || 'Personal',
    tags: Array.isArray(note?.tags) ? note.tags : [],
    isPinned: !!note?.isPinned,
    archived: !!note?.archived,
    links: Array.isArray(note?.links) ? note.links : [],
    images: initialImages
  });

  const [tagInput, setTagInput] = useState('');
  const [mode, setMode] = useState('rich'); // rich | markdown | preview
  const [copiedShare, setCopiedShare] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [showImageUrlBar, setShowImageUrlBar] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [lightboxImage, setLightboxImage] = useState(null);
  const [activeFormats, setActiveFormats] = useState({});

  const editorRef = useRef(null);
  const textareaRef = useRef(null);
  const imageInputRef = useRef(null);
  const savedRangeRef = useRef(null);
  const hydratedNoteKeyRef = useRef(null);
  const lastModeRef = useRef(null);

  const noteIdentity = note ? `${note.id || 'draft'}-${note.updatedAt || ''}-${note.title || ''}` : 'new-blank';

  // Populate editable DOM whenever note changes or entering Rich mode
  useEffect(() => {
    if (mode !== 'rich' || !editorRef.current) {
      lastModeRef.current = mode;
      return;
    }
    if (lastModeRef.current !== 'rich' || hydratedNoteKeyRef.current !== noteIdentity) {
      editorRef.current.innerHTML = noteData.richHtml || '';
      hydratedNoteKeyRef.current = noteIdentity;
      lastModeRef.current = 'rich';
    }
  }, [mode, noteIdentity, noteData.richHtml]);

  // Re-initialize when note prop changes while modal stays open
  useEffect(() => {
    if (!note) return;
    const md = blocksToMarkdown(note);
    const imgs = Array.isArray(note.images) ? note.images : [];
    const html = note.richHtml ? sanitizeRichHtml(note.richHtml) : markdownToRichHtml(md, imgs);
    setNoteData({
      title: note.title || '',
      content: md,
      richHtml: html,
      folder: note.folder || 'Personal',
      tags: Array.isArray(note.tags) ? note.tags : [],
      isPinned: !!note.isPinned,
      archived: !!note.archived,
      links: Array.isArray(note.links) ? note.links : [],
      images: imgs
    });
    if (editorRef.current && mode === 'rich') {
      editorRef.current.innerHTML = html;
    }
  }, [note]);

  const syncActiveFormats = useCallback(() => {
    if (mode !== 'rich' || !editorRef.current) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const anchor = sel.anchorNode;
    if (!anchor || !editorRef.current.contains(anchor)) return;

    try {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    } catch {}

    let cur = anchor.nodeType === 1 ? anchor : anchor.parentElement;
    let heading = '';
    let inQuote = false;
    let inCode = false;
    let inPre = false;
    let inTodo = false;

    while (cur && cur !== editorRef.current) {
      const tag = cur.tagName?.toUpperCase();
      if (tag === 'H1' || tag === 'H2' || tag === 'H3') heading = tag;
      if (tag === 'BLOCKQUOTE') inQuote = true;
      if (tag === 'PRE') inPre = true;
      if (tag === 'CODE' && cur.parentElement?.tagName?.toUpperCase() !== 'PRE') inCode = true;
      if (cur.getAttribute?.('data-type') === 'todo') inTodo = true;
      cur = cur.parentElement;
    }

    let bold = false;
    let italic = false;
    let underline = false;
    let strike = false;
    let bullet = false;
    let ordered = false;
    try {
      bold = document.queryCommandState('bold');
      italic = document.queryCommandState('italic');
      underline = document.queryCommandState('underline');
      strike = document.queryCommandState('strikeThrough');
      bullet = document.queryCommandState('insertUnorderedList');
      ordered = document.queryCommandState('insertOrderedList');
    } catch {}

    setActiveFormats({
      bold,
      italic,
      underline,
      strike,
      bullet,
      ordered,
      heading,
      quote: inQuote,
      code: inCode,
      pre: inPre,
      todo: inTodo
    });
  }, [mode]);

  useEffect(() => {
    document.addEventListener('selectionchange', syncActiveFormats);
    return () => document.removeEventListener('selectionchange', syncActiveFormats);
  }, [syncActiveFormats]);

  const syncFromRichDom = useCallback(() => {
    const el = editorRef.current;
    if (!el) return null;
    const cleanHtml = sanitizeRichHtml(el.innerHTML);
    const md = richHtmlToMarkdown(cleanHtml);
    setNoteData((prev) => ({
      ...prev,
      richHtml: cleanHtml,
      content: md
    }));
    return { richHtml: cleanHtml, content: md };
  }, []);

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    if (mode === 'rich') {
      syncFromRichDom();
    } else if (mode === 'markdown') {
      const freshHtml = markdownToRichHtml(noteData.content, noteData.images);
      setNoteData((prev) => ({ ...prev, richHtml: freshHtml }));
    }
    setMode(nextMode);
  };

  const restoreOrFocusEditor = () => {
    const el = editorRef.current;
    if (!el) return null;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    } else if (sel && (!sel.rangeCount || !el.contains(sel.anchorNode))) {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    return sel;
  };

  const insertHtmlNodeAtCursor = (node) => {
    const el = editorRef.current;
    if (!el) return;
    const sel = restoreOrFocusEditor();
    if (!sel || sel.rangeCount === 0) {
      el.appendChild(node);
      syncFromRichDom();
      return;
    }
    const range = sel.getRangeAt(0);
    range.deleteContents();
    range.insertNode(node);

    // Place caret cleanly right after inserted node
    const after = document.createRange();
    after.setStartAfter(node);
    after.collapse(true);
    sel.removeAllRanges();
    sel.addRange(after);
    syncFromRichDom();
  };

  const applyMarkdownFormatting = (format) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    let inserted = '';
    let cursorPos = start;

    switch (format) {
      case 'bold':
        inserted = `**${selectedText || 'bold text'}**`;
        cursorPos = selectedText ? start + inserted.length : start + 2;
        break;
      case 'italic':
        inserted = `*${selectedText || 'italic text'}*`;
        cursorPos = selectedText ? start + inserted.length : start + 1;
        break;
      case 'underline':
        inserted = `${selectedText || 'underlined text'}`;
        cursorPos = start + inserted.length;
        break;
      case 'strike':
        inserted = `~~${selectedText || 'strikethrough'}~~`;
        cursorPos = selectedText ? start + inserted.length : start + 2;
        break;
      case 'heading':
        inserted = `\n# ${selectedText || 'Heading'}`;
        cursorPos = start + inserted.length;
        break;
      case 'bullet':
        inserted = `\n- ${selectedText || 'List item'}`;
        cursorPos = start + inserted.length;
        break;
      case 'number':
        inserted = `\n1. ${selectedText || 'List item'}`;
        cursorPos = start + inserted.length;
        break;
      case 'checkbox':
        inserted = `\n- [ ] ${selectedText || 'Action item'}`;
        cursorPos = start + inserted.length;
        break;
      case 'quote':
        inserted = `\n> ${selectedText || 'Quote'}`;
        cursorPos = start + inserted.length;
        break;
      case 'inlineCode':
        inserted = `\`${selectedText || 'code'}\``;
        cursorPos = selectedText ? start + inserted.length : start + 1;
        break;
      case 'codeBlock':
        inserted = `\n\`\`\`js\n${selectedText || '// Write code here'}\n\`\`\`\n`;
        cursorPos = start + 7;
        break;
      default:
        return;
    }

    const updatedMd = text.substring(0, start) + inserted + text.substring(end);
    setNoteData((prev) => ({
      ...prev,
      content: updatedMd,
      richHtml: markdownToRichHtml(updatedMd, prev.images)
    }));

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  };

  const applyRichFormatting = (format) => {
    if (mode === 'markdown') {
      applyMarkdownFormatting(format);
      return;
    }
    if (mode === 'preview') {
      setMode('rich');
      setTimeout(() => {
        if (editorRef.current && !editorRef.current.innerHTML && noteData.richHtml) {
          editorRef.current.innerHTML = noteData.richHtml;
        }
        applyRichFormatting(format);
      }, 20);
      return;
    }

    const el = editorRef.current;
    if (!el) return;
    const sel = restoreOrFocusEditor();

    switch (format) {
      case 'bold':
        document.execCommand('bold', false, null);
        break;
      case 'italic':
        document.execCommand('italic', false, null);
        break;
      case 'underline':
        document.execCommand('underline', false, null);
        break;
      case 'strike':
        document.execCommand('strikeThrough', false, null);
        break;
      case 'heading': {
        const current = activeFormats.heading;
        const nextTag = current === 'H1' ? 'H2' : current === 'H2' ? 'P' : 'H1';
        document.execCommand('formatBlock', false, nextTag);
        break;
      }
      case 'bullet':
        document.execCommand('insertUnorderedList', false, null);
        break;
      case 'number':
        document.execCommand('insertOrderedList', false, null);
        break;
      case 'quote': {
        const nextTag = activeFormats.quote ? 'P' : 'BLOCKQUOTE';
        document.execCommand('formatBlock', false, nextTag);
        break;
      }
      case 'inlineCode': {
        const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
        if (!range) break;
        let anchorParent = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement;
        const existingCode = anchorParent?.closest?.('code');
        if (existingCode && el.contains(existingCode) && existingCode.parentElement?.tagName !== 'PRE') {
          const textNode = document.createTextNode(existingCode.textContent || '');
          existingCode.replaceWith(textNode);
          const r = document.createRange();
          r.selectNodeContents(textNode);
          r.collapse(false);
          sel.removeAllRanges();
          sel.addRange(r);
          break;
        }
        const selected = range.toString();
        const codeEl = document.createElement('code');
        codeEl.textContent = selected || 'code';
        range.deleteContents();
        range.insertNode(codeEl);
        const space = document.createTextNode('\u00A0');
        codeEl.after(space);
        const nextRange = document.createRange();
        if (selected) {
          nextRange.setStartAfter(space);
          nextRange.collapse(true);
        } else {
          nextRange.selectNodeContents(codeEl);
        }
        sel.removeAllRanges();
        sel.addRange(nextRange);
        break;
      }
      case 'codeBlock': {
        const selected = sel?.toString() || '// Write code here';
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = selected;
        pre.appendChild(code);
        insertHtmlNodeAtCursor(pre);
        const p = document.createElement('p');
        p.innerHTML = '<br />';
        pre.after(p);
        syncFromRichDom();
        syncActiveFormats();
        return;
      }
      case 'checkbox': {
        const selected = sel?.toString()?.trim() || 'Action item';
        const row = document.createElement('div');
        row.className = 'life-todo-row';
        row.setAttribute('data-type', 'todo');
        row.setAttribute('data-checked', 'false');

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.setAttribute('contenteditable', 'false');

        const span = document.createElement('span');
        span.className = 'life-todo-text';
        span.textContent = selected;

        row.appendChild(cb);
        row.appendChild(span);

        insertHtmlNodeAtCursor(row);
        const r = document.createRange();
        r.selectNodeContents(span);
        if (!sel?.toString()) {
          // Select placeholder 'Action item' so typing immediately replaces it
          r.selectNodeContents(span);
        } else {
          r.collapse(false);
        }
        const curSel = window.getSelection();
        curSel?.removeAllRanges();
        curSel?.addRange(r);
        syncFromRichDom();
        syncActiveFormats();
        return;
      }
      default:
        return;
    }

    syncFromRichDom();
    syncActiveFormats();
  };

  const insertImageEntry = useCallback(
    (imgObj) => {
      setNoteData((prev) => {
        const nextImages = [...prev.images, imgObj];
        const mdTag = `![${imgObj.name || 'Image'}](image://${imgObj.id})`;

        if (mode === 'rich' && editorRef.current) {
          const fig = document.createElement('figure');
          fig.className = 'life-inline-img-wrap';
          fig.setAttribute('data-image-id', String(imgObj.id));
          fig.setAttribute('contenteditable', 'false');

          const imgEl = document.createElement('img');
          imgEl.src = imgObj.url;
          imgEl.alt = imgObj.name || 'Note image';
          fig.appendChild(imgEl);

          const pAfter = document.createElement('p');
          pAfter.innerHTML = '<br />';

          const el = editorRef.current;
          el.focus();
          const sel = window.getSelection();
          if (sel && savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
            sel.removeAllRanges();
            sel.addRange(savedRangeRef.current);
          }

          if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            range.insertNode(pAfter);
            range.insertNode(fig);
            const afterRange = document.createRange();
            afterRange.setStart(pAfter, 0);
            afterRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(afterRange);
          } else {
            el.appendChild(fig);
            el.appendChild(pAfter);
          }

          const cleanHtml = sanitizeRichHtml(el.innerHTML);
          return {
            ...prev,
            images: nextImages,
            richHtml: cleanHtml,
            content: richHtmlToMarkdown(cleanHtml)
          };
        }

        const nextContent = prev.content ? `${prev.content}\n${mdTag}` : mdTag;
        return {
          ...prev,
          images: nextImages,
          content: nextContent,
          richHtml: markdownToRichHtml(nextContent, nextImages)
        };
      });
    },
    [mode]
  );

  const handleImageFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f && f.type?.startsWith('image/'));
    if (files.length === 0) return;

    setErrorMsg('');
    for (const file of files) {
      try {
        const dataUrl = await readImageAsDataUrl(file);
        if (!isSafeMediaUrl(dataUrl)) continue;
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        insertImageEntry({
          id,
          url: dataUrl,
          name: file.name || 'Image'
        });
      } catch (err) {
        setErrorMsg(err?.message || 'Failed to attach image');
      }
    }
  };

  const handleInsertImageUrl = (e) => {
    e.preventDefault();
    const raw = imageUrlInput.trim();
    if (!raw) return;
    if (!isSafeMediaUrl(raw)) {
      setErrorMsg('Please enter a valid http(s):// or data:image/ URL');
      return;
    }
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const name = raw.split('/').pop()?.split('?')[0] || 'Linked image';
    insertImageEntry({ id, url: raw, name });
    setImageUrlInput('');
    setShowImageUrlBar(false);
    setErrorMsg('');
  };

  const handleRemoveImage = (imageId) => {
    if (mode === 'rich' && editorRef.current) {
      const fig = editorRef.current.querySelector(`[data-image-id="${CSS.escape(String(imageId))}"]`);
      fig?.remove();
    }
    setNoteData((prev) => {
      const nextImages = prev.images.filter((i) => String(i.id) !== String(imageId));
      const cleanHtml =
        mode === 'rich' && editorRef.current
          ? sanitizeRichHtml(editorRef.current.innerHTML)
          : prev.richHtml;
      const nextContent = (mode === 'rich' ? richHtmlToMarkdown(cleanHtml) : prev.content)
        .replace(new RegExp(`!\\[[^\\]]*\\]\\(image://${String(imageId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)\\n?`, 'g'), '')
        .trim();
      return {
        ...prev,
        images: nextImages,
        richHtml: mode === 'rich' ? cleanHtml : markdownToRichHtml(nextContent, nextImages),
        content: nextContent
      };
    });
    if (lightboxImage && String(lightboxImage.id) === String(imageId)) {
      setLightboxImage(null);
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (items) {
      const imageFiles = [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        await handleImageFiles(imageFiles);
        return;
      }
    }

    // Paste plain text cleanly inside contentEditable so foreign page styles don't leak in
    if (mode === 'rich') {
      const text = e.clipboardData?.getData('text/plain');
      if (text) {
        e.preventDefault();
        document.execCommand('insertText', false, text);
        syncFromRichDom();
      }
    }
  };

  const handleEditorClick = (e) => {
    // Handle interactive checklist toggle
    const cb = e.target?.closest?.('.life-todo-row input[type="checkbox"]');
    if (cb) {
      const row = cb.closest('.life-todo-row');
      if (row) {
        const checked = !!cb.checked;
        if (checked) cb.setAttribute('checked', '');
        else cb.removeAttribute('checked');
        row.setAttribute('data-checked', checked ? 'true' : 'false');
        syncFromRichDom();
      }
      return;
    }

    // Open full-size lightbox preview when clicking any inline image
    const img = e.target?.closest?.('.life-inline-img-wrap img');
    if (img) {
      const wrap = img.closest('.life-inline-img-wrap');
      const imgId = wrap?.getAttribute('data-image-id');
      setLightboxImage({
        id: imgId || null,
        url: img.getAttribute('src'),
        name: img.getAttribute('alt') || 'Image preview'
      });
    }
  };

  const handleEditorKeyDown = (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      applyRichFormatting('bold');
      return;
    }
    if (mod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      applyRichFormatting('italic');
      return;
    }
    if (mod && e.key.toLowerCase() === 'u') {
      e.preventDefault();
      applyRichFormatting('underline');
      return;
    }

    // Smooth Enter inside checklist row creates next checklist item (or exits if blank)
    if (e.key === 'Enter' && !e.shiftKey) {
      const sel = window.getSelection();
      const anchor = sel?.anchorNode;
      const el = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
      const todoRow = el?.closest?.('.life-todo-row');
      if (todoRow && editorRef.current?.contains(todoRow)) {
        e.preventDefault();
        const textSpan = todoRow.querySelector('.life-todo-text');
        const currentText = (textSpan?.textContent || '').trim();
        if (!currentText) {
          const p = document.createElement('p');
          p.innerHTML = '<br />';
          todoRow.replaceWith(p);
          const range = document.createRange();
          range.setStart(p, 0);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        } else {
          const nextRow = document.createElement('div');
          nextRow.className = 'life-todo-row';
          nextRow.setAttribute('data-type', 'todo');
          nextRow.setAttribute('data-checked', 'false');

          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.setAttribute('contenteditable', 'false');

          const span = document.createElement('span');
          span.className = 'life-todo-text';
          span.appendChild(document.createElement('br'));

          nextRow.appendChild(cb);
          nextRow.appendChild(span);
          todoRow.after(nextRow);

          const range = document.createRange();
          range.setStart(span, 0);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        }
        syncFromRichDom();
      }
    }
  };

  const handleSave = useCallback(() => {
    let latestContent = noteData.content;
    let latestHtml = noteData.richHtml;

    if (mode === 'rich' && editorRef.current) {
      latestHtml = sanitizeRichHtml(editorRef.current.innerHTML);
      latestContent = richHtmlToMarkdown(latestHtml);
    } else if (mode === 'markdown') {
      latestHtml = markdownToRichHtml(latestContent, noteData.images);
    }

    const derivedTitle =
      noteData.title.trim() ||
      latestContent.split('\n')[0]?.replace(/^#+\s*/, '').replace(/^!\[[^\]]*\]\([^)]+\)$/, '').trim().slice(0, 50) ||
      (noteData.images.length > 0 ? 'Image Note' : 'Untitled Note');

    if (!noteData.title.trim() && !latestContent.trim() && noteData.images.length === 0 && noteData.links.length === 0) {
      setErrorMsg('Please enter a title, content, or attach an image');
      return;
    }

    onSave({
      ...noteData,
      title: derivedTitle,
      content: latestContent,
      richHtml: latestHtml,
      updatedAt: new Date().toISOString(),
      createdAt: note?.createdAt || new Date().toISOString()
    });
  }, [mode, note, noteData, onSave]);

  useEffect(() => {
    const onWindowKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
        return;
      }
      if (e.key === 'Escape') {
        if (lightboxImage) {
          setLightboxImage(null);
        } else if (showImageUrlBar) {
          setShowImageUrlBar(false);
        } else {
          onClose?.();
        }
      }
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [handleSave, lightboxImage, showImageUrlBar, onClose]);

  const handleScreenshot = async (url, blob) => {
    const dataUrl = blob ? await readImageAsDataUrl(blob) : url;
    if (!dataUrl) return;
    insertImageEntry({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      url: dataUrl,
      name: 'Screenshot'
    });
  };

  const handleOCRResult = (extractedText) => {
    if (!extractedText) return;
    if (mode === 'rich' && editorRef.current) {
      const p = document.createElement('p');
      p.textContent = extractedText;
      editorRef.current.appendChild(p);
      syncFromRichDom();
      return;
    }
    setNoteData((prev) => {
      const nextContent = prev.content ? `${prev.content}\n\n${extractedText}` : extractedText;
      return {
        ...prev,
        content: nextContent,
        richHtml: markdownToRichHtml(nextContent, prev.images)
      };
    });
  };

  const handleLinkEmbed = (linkData) => {
    setNoteData((prev) => ({
      ...prev,
      links: [...prev.links, linkData]
    }));
  };

  const handleCopyMarkdown = () => {
    const contentText = mode === 'rich' && editorRef.current
      ? richHtmlToMarkdown(sanitizeRichHtml(editorRef.current.innerHTML))
      : noteData.content;
    const md = `# ${noteData.title || 'Untitled Note'}\n\n${contentText}`;
    navigator.clipboard.writeText(md);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const applyTemplate = (templateKey) => {
    const tpl = TEMPLATES[templateKey];
    if (!tpl) return;
    setNoteData((prev) => {
      const nextContent = prev.content ? `${prev.content}\n\n${tpl.content}` : tpl.content;
      const nextHtml = markdownToRichHtml(nextContent, prev.images);
      if (editorRef.current && mode === 'rich') {
        editorRef.current.innerHTML = nextHtml;
      }
      return {
        ...prev,
        title: prev.title || tpl.title,
        content: nextContent,
        richHtml: nextHtml
      };
    });
  };

  const handleAddTag = () => {
    const cleaned = tagInput.trim().replace(/^#/, '');
    if (cleaned && !noteData.tags.includes(cleaned)) {
      setNoteData((prev) => ({ ...prev, tags: [...prev.tags, cleaned] }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setNoteData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove)
    }));
  };

  const togglePreviewChecklist = (lineIndex) => {
    const lines = String(noteData.content || '').split('\n');
    const line = lines[lineIndex];
    if (!line) return;
    if (/^[-*]\s\[ \]\s?/.test(line)) {
      lines[lineIndex] = line.replace(/^([-*]\s)\[ \]/, '$1[x]');
    } else if (/^[-*]\s\[x\]\s?/i.test(line)) {
      lines[lineIndex] = line.replace(/^([-*]\s)\[x\]/i, '$1[ ]');
    } else {
      return;
    }
    const nextMd = lines.join('\n');
    setNoteData((prev) => ({
      ...prev,
      content: nextMd,
      richHtml: markdownToRichHtml(nextMd, prev.images)
    }));
  };

  const renderMarkdownPreview = (text) => {
    if (!text?.trim() && noteData.images.length === 0) {
      return <p className="text-sm text-zinc-400 italic">Nothing written yet.</p>;
    }

    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    const blocks = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.trim().startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        blocks.push(
          <pre key={`code-${i}`}>
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        i++;
        continue;
      }

      if (/^[-*]\s\[(x| )\]\s?/i.test(line)) {
        const idxSnapshot = i;
        const checked = /^[-*]\s\[x\]/i.test(line);
        const body = line.replace(/^[-*]\s\[(x| )\]\s?/i, '');
        blocks.push(
          <div key={`todo-${i}`} className="life-todo-row" data-checked={checked ? 'true' : 'false'}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => togglePreviewChecklist(idxSnapshot)}
            />
            <span className="life-todo-text">
              {renderInlineMarkdownNodes(body, noteData.images, setLightboxImage)}
            </span>
          </div>
        );
        i++;
        continue;
      }

      if (/^(?:[-*]|•)\s+/.test(line) && !/^[-*]\s\[(x| )\]\s?/i.test(line)) {
        const items = [];
        while (
          i < lines.length &&
          /^(?:[-*]|•)\s+/.test(lines[i]) &&
          !/^[-*]\s\[(x| )\]\s?/i.test(lines[i])
        ) {
          items.push(lines[i].replace(/^(?:[-*]|•)\s+/, ''));
          i++;
        }
        blocks.push(
          <ul key={`ul-${i}`}>
            {items.map((it, idx) => (
              <li key={idx}>{renderInlineMarkdownNodes(it, noteData.images, setLightboxImage)}</li>
            ))}
          </ul>
        );
        continue;
      }

      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\d+\.\s+/, ''));
          i++;
        }
        blocks.push(
          <ol key={`ol-${i}`}>
            {items.map((it, idx) => (
              <li key={idx}>{renderInlineMarkdownNodes(it, noteData.images, setLightboxImage)}</li>
            ))}
          </ol>
        );
        continue;
      }

      if (line.startsWith('### ')) {
        blocks.push(<h3 key={`h3-${i}`}>{renderInlineMarkdownNodes(line.slice(4), noteData.images, setLightboxImage)}</h3>);
      } else if (line.startsWith('## ')) {
        blocks.push(<h2 key={`h2-${i}`}>{renderInlineMarkdownNodes(line.slice(3), noteData.images, setLightboxImage)}</h2>);
      } else if (line.startsWith('# ')) {
        blocks.push(<h1 key={`h1-${i}`}>{renderInlineMarkdownNodes(line.slice(2), noteData.images, setLightboxImage)}</h1>);
      } else if (line.startsWith('> ')) {
        blocks.push(
          <blockquote key={`bq-${i}`}>
            {renderInlineMarkdownNodes(line.slice(2), noteData.images, setLightboxImage)}
          </blockquote>
        );
      } else if (line.trim() === '') {
        blocks.push(<p key={`sp-${i}`} className="h-2" />);
      } else {
        blocks.push(
          <p key={`p-${i}`}>
            {renderInlineMarkdownNodes(line, noteData.images, setLightboxImage)}
          </p>
        );
      }

      i++;
    }

    return <div className="life-markdown-preview space-y-1">{blocks}</div>;
  };

  const formatButtons = [
    { id: 'bold', label: 'Bold (Ctrl+B)', icon: Bold, active: !!activeFormats.bold },
    { id: 'italic', label: 'Italic (Ctrl+I)', icon: Italic, active: !!activeFormats.italic },
    { id: 'underline', label: 'Underline (Ctrl+U)', icon: Underline, active: !!activeFormats.underline },
    { id: 'strike', label: 'Strikethrough', icon: Strikethrough, active: !!activeFormats.strike },
    { id: 'heading', label: 'Heading (H1/H2)', icon: Heading, active: !!activeFormats.heading },
    { id: 'bullet', label: 'Bullet List', icon: List, active: !!activeFormats.bullet },
    { id: 'number', label: 'Numbered List', icon: ListOrdered, active: !!activeFormats.ordered },
    { id: 'checkbox', label: 'Checklist', icon: CheckSquare, active: !!activeFormats.todo },
    { id: 'quote', label: 'Quote', icon: Quote, active: !!activeFormats.quote },
    { id: 'inlineCode', label: 'Inline Code', icon: Code2, active: !!activeFormats.code },
    { id: 'codeBlock', label: 'Code Block', icon: FileCode, active: !!activeFormats.pre }
  ];

  const isRichEmpty = !noteData.content?.trim() && !noteData.richHtml?.replace(/<[^>]+>/g, '').trim() && noteData.images.length === 0;
  const activeLightboxIdx = lightboxImage
    ? noteData.images.findIndex((im) => String(im.id) === String(lightboxImage.id) || im.url === lightboxImage.url)
    : -1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        className="bg-white dark:bg-[#121215] border-0 sm:border sm:border-gray-200 dark:border-white/[0.1] rounded-none sm:rounded-2xl shadow-2xl max-w-4xl w-full h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-5 py-3 sm:py-4 border-b border-gray-200/80 dark:border-white/[0.08] shrink-0">
          <input
            type="text"
            value={noteData.title}
            onChange={(e) => {
              setNoteData((prev) => ({ ...prev, title: e.target.value }));
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Note Title..."
            className="text-xl font-bold bg-transparent text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none flex-1 min-w-0"
          />

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              onChange={(e) => {
                if (e.target.value) applyTemplate(e.target.value);
                e.target.value = '';
              }}
              defaultValue=""
              className="hidden sm:block px-2.5 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-[#1A1A1D] text-gray-700 dark:text-gray-200 border border-gray-200/70 dark:border-white/[0.08]"
            >
              <option value="">Templates...</option>
              <option value="meeting">Meeting Notes</option>
              <option value="project">Project Plan</option>
              <option value="technical">Technical Spec</option>
            </select>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-[#225BFF] dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
              title="Copy Markdown to share"
            >
              {copiedShare ? <Check size={16} className="text-emerald-500" /> : <Share2 size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setNoteData((prev) => ({ ...prev, isPinned: !prev.isPinned }))}
              className={`p-2 rounded-lg transition ${
                noteData.isPinned
                  ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/10'
                  : 'text-gray-400 hover:text-amber-500 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
              }`}
              title={noteData.isPinned ? 'Unpin note' : 'Pin note'}
            >
              <Bookmark size={16} className={noteData.isPinned ? 'fill-amber-500' : ''} />
            </button>

            <button
              type="button"
              onClick={() => setNoteData((prev) => ({ ...prev, archived: !prev.archived }))}
              className={`p-2 rounded-lg transition ${
                noteData.archived
                  ? 'text-[#225BFF] bg-blue-50 dark:bg-blue-500/15'
                  : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
              }`}
              title={noteData.archived ? 'Unarchive note' : 'Archive note'}
            >
              <Archive size={16} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
              aria-label="Close editor"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Unified Rich Formatting + Media Toolbar (horizontally scrollable on mobile) */}
        <div className="px-3.5 sm:px-5 py-2 border-b border-gray-200/80 dark:border-white/[0.08] bg-gray-50/70 dark:bg-[#0B0B0D] space-y-2 shrink-0">
          <div className="flex items-center flex-nowrap gap-1 overflow-x-auto scrollbar-hide touch-pan-x pb-0.5">
            <div className="flex items-center flex-nowrap gap-0.5 pr-2 border-r border-gray-200 dark:border-white/[0.08] shrink-0">
              {formatButtons.map((btn) => {
                const IconComp = btn.icon;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    aria-label={btn.label}
                    aria-pressed={btn.active}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyRichFormatting(btn.id)}
                    className={`p-2 rounded-lg transition shrink-0 ${
                      btn.active
                        ? 'bg-[#225BFF]/15 text-[#225BFF] dark:bg-blue-500/20 dark:text-blue-400 ring-1 ring-[#225BFF]/25'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]'
                    }`}
                    title={btn.label}
                  >
                    <IconComp size={15} />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center flex-nowrap gap-1 px-1.5 border-r border-gray-200 dark:border-white/[0.08] shrink-0">
              <button
                type="button"
                aria-label="Upload Image"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => imageInputRef.current?.click()}
                className="p-2 rounded-lg shrink-0 text-gray-600 dark:text-gray-300 hover:text-[#225BFF] dark:hover:text-blue-400 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]"
                title="Upload Image (or paste / drag & drop)"
              >
                <ImagePlus size={16} />
              </button>
              <button
                type="button"
                aria-label="Insert Image from URL"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowImageUrlBar((v) => !v)}
                className={`p-2 rounded-lg shrink-0 transition ${
                  showImageUrlBar
                    ? 'bg-[#225BFF]/15 text-[#225BFF] dark:text-blue-400'
                    : 'text-gray-600 dark:text-gray-300 hover:text-[#225BFF] dark:hover:text-blue-400 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]'
                }`}
                title="Insert Image URL"
              >
                <LinkIcon size={15} />
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length > 0) handleImageFiles(files);
                }}
                className="hidden"
              />

              <ScreenshotCapture onCapture={handleScreenshot} />

              <VoiceButton
                onResult={(transcript) => {
                  if (mode === 'rich' && editorRef.current) {
                    const el = editorRef.current;
                    el.focus();
                    document.execCommand('insertText', false, (el.textContent ? ' ' : '') + transcript);
                    syncFromRichDom();
                    return;
                  }
                  setNoteData((prev) => ({
                    ...prev,
                    content: prev.content ? `${prev.content} ${transcript}` : transcript
                  }));
                }}
              />

              <LinkEmbed onLinkEmbed={handleLinkEmbed} />
            </div>

            <div className="shrink-0">
              <OCRCapture compact onTextExtracted={handleOCRResult} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 overflow-x-auto scrollbar-hide">
            <select
              value={noteData.folder}
              onChange={(e) => setNoteData((prev) => ({ ...prev, folder: e.target.value }))}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/[0.1] text-gray-800 dark:text-gray-200 shrink-0"
            >
              {folders.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <div className="inline-flex bg-gray-200/80 dark:bg-[#1A1A1D] rounded-lg p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => switchMode('rich')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  mode === 'rich' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'
                }`}
              >
                <Edit3 size={12} />
                <span>Rich</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('markdown')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  mode === 'markdown' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'
                }`}
              >
                <FileText size={12} />
                <span>Markdown</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  mode === 'preview' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'
                }`}
              >
                <Eye size={12} />
                <span>Preview</span>
              </button>
            </div>
          </div>

          {showImageUrlBar && (
            <form onSubmit={handleInsertImageUrl} className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Paste image URL (https://example.com/photo.jpg)"
                className="flex-1 min-w-[220px] px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#1A1A1D] text-gray-900 dark:text-white focus:outline-none focus:border-[#225BFF]"
                autoFocus
              />
              <button
                type="submit"
                disabled={!imageUrlInput.trim()}
                className="px-3 py-1.5 rounded-lg bg-[#225BFF] text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50"
              >
                Insert Image
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowImageUrlBar(false);
                  setImageUrlInput('');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white"
              >
                Cancel
              </button>
            </form>
          )}
        </div>

        {/* Main Body */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 space-y-4 transition ${
            isDragging ? 'bg-blue-50/50 dark:bg-blue-500/10 ring-2 ring-inset ring-[#225BFF]/40' : ''
          }`}
          onDragOver={(e) => {
            if (e.dataTransfer?.types?.includes('Files')) {
              e.preventDefault();
              setIsDragging(true);
            }
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={async (e) => {
            setIsDragging(false);
            if (e.dataTransfer?.files?.length) {
              e.preventDefault();
              await handleImageFiles(e.dataTransfer.files);
            }
          }}
        >
          {errorMsg && <p className="text-xs font-medium text-rose-500">{errorMsg}</p>}

          {mode === 'rich' && (
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="Note content"
              data-empty={isRichEmpty ? 'true' : 'false'}
              data-placeholder="Write with live formatting, paste or drop images directly, check off tasks..."
              onInput={syncFromRichDom}
              onPaste={handlePaste}
              onClick={handleEditorClick}
              onKeyDown={handleEditorKeyDown}
              onKeyUp={syncActiveFormats}
              onMouseUp={syncActiveFormats}
              className="life-rich-editor w-full min-h-[260px] p-1"
            />
          )}

          {mode === 'markdown' && (
            <textarea
              ref={textareaRef}
              value={noteData.content}
              onChange={(e) => setNoteData((prev) => ({ ...prev, content: e.target.value }))}
              onPaste={handlePaste}
              placeholder="Write in Markdown (**bold**, *italic*, # Heading, - [ ] Task, ![alt](url)), paste screenshots directly..."
              className="w-full min-h-[260px] bg-transparent text-[14px] leading-relaxed text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none resize-none font-mono"
            />
          )}

          {mode === 'preview' && (
            <div className="min-h-[260px] p-4 rounded-xl bg-gray-50/70 dark:bg-[#0B0B0D] border border-gray-200/70 dark:border-white/[0.06]">
              {renderMarkdownPreview(noteData.content)}
            </div>
          )}

          {/* Uploaded / Pasted Images Strip with Click-to-Preview Lightbox */}
          {noteData.images.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-gray-100 dark:border-white/[0.06]">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Attached Images ({noteData.images.length}) — click any image to preview full size
                </h4>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {noteData.images.map((img) => (
                  <div
                    key={img.id}
                    className="relative group rounded-xl overflow-hidden border border-gray-200 dark:border-white/[0.08] bg-gray-100 dark:bg-[#1A1A1D]"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="block w-full h-36 cursor-zoom-in focus:outline-none"
                      title="Preview image full size"
                    >
                      <img src={img.url} alt={img.name || 'Attachment'} className="w-full h-full object-cover" />
                    </button>
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={() => setLightboxImage(img)}
                        className="p-1.5 rounded-full bg-black/75 text-white hover:bg-black"
                        title="Preview full size"
                      >
                        <ZoomIn size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img.id)}
                        className="p-1.5 rounded-full bg-black/75 text-white hover:bg-rose-600"
                        title="Remove image"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Embedded Links */}
          {noteData.links.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-gray-100 dark:border-white/[0.06]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Embedded Links ({noteData.links.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {noteData.links.map((link, idx) => (
                  <LinkPreview
                    key={`${link.url}-${idx}`}
                    linkData={link}
                    onRemove={() =>
                      setNoteData((prev) => ({
                        ...prev,
                        links: prev.links.filter((_, i) => i !== idx)
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2">
              {noteData.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-white/[0.08] text-xs font-medium text-gray-700 dark:text-gray-200"
                >
                  #{tag}
                  <button type="button" onClick={() => handleRemoveTag(tag)} className="text-gray-400 hover:text-rose-500">
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add tag + Enter"
                className="px-2.5 py-1 text-xs bg-transparent border border-dashed border-gray-300 dark:border-white/15 rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:border-[#225BFF] w-36"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-gray-200/80 dark:border-white/[0.08] bg-gray-50/70 dark:bg-[#0B0B0D] flex items-center justify-between gap-3">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Ctrl+B bold · Ctrl+I italic · Paste or drop images · Ctrl+S save
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="btn-primary">
              Save Note
            </button>
          </div>
        </div>
      </motion.div>

      {/* Full-Size Image Preview Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxImage(null);
          }}
        >
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm font-medium truncate">
              {lightboxImage.name || 'Image preview'}
            </span>
            <div className="flex items-center gap-2">
              {activeLightboxIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setLightboxImage(noteData.images[activeLightboxIdx - 1])}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={18} />
                </button>
              )}
              {activeLightboxIdx >= 0 && activeLightboxIdx < noteData.images.length - 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxImage(noteData.images[activeLightboxIdx + 1])}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Next image"
                >
                  <ChevronRight size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
                aria-label="Close image preview"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <img
            src={lightboxImage.url}
            alt={lightboxImage.name || 'Full size preview'}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
          />
        </div>
      )}
    </motion.div>
  );
};

export default NoteEditor;
