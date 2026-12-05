import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import ScreenshotCapture from '@/shared/components/ScreenshotCapture';
import OCRCapture from '@/shared/components/OCRCapture';
import LinkEmbed, { LinkPreview } from '@/shared/components/LinkEmbed';
import {
  Bold, Italic, Heading, List, ListOrdered, CheckSquare,
  Code2, ImagePlus, Bookmark, X, Eye, Edit3, Archive, Share2, Check, FileCode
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

function resizeImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const NoteEditor = ({ note, folders = ['Personal', 'Work', 'Ideas', 'Archive'], onSave, onClose }) => {
  const [noteData, setNoteData] = useState({
    title: '',
    content: '',
    folder: 'Personal',
    tags: [],
    isPinned: false,
    archived: false,
    links: [],
    images: []
  });

  const [tagInput, setTagInput] = useState('');
  const [mode, setMode] = useState('edit'); // edit | preview
  const [copiedShare, setCopiedShare] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const contentRef = useRef(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    if (note) {
      setNoteData({
        title: note.title || '',
        content: blocksToMarkdown(note),
        folder: note.folder || 'Personal',
        tags: Array.isArray(note.tags) ? note.tags : [],
        isPinned: !!note.isPinned,
        archived: !!note.archived,
        links: Array.isArray(note.links) ? note.links : [],
        images: Array.isArray(note.images) ? note.images : []
      });
    }
  }, [note]);

  const handleSave = () => {
    const finalTitle = noteData.title.trim() || noteData.content.split('\n')[0]?.replace(/^#+\s*/, '').slice(0, 50) || 'Untitled Note';
    if (!finalTitle && !noteData.content.trim() && noteData.images.length === 0 && noteData.links.length === 0) {
      setErrorMsg('Please enter a title or some content');
      return;
    }

    onSave({
      ...noteData,
      title: finalTitle,
      updatedAt: new Date().toISOString(),
      createdAt: note?.createdAt || new Date().toISOString()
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

  const insertFormatting = (format) => {
    const textarea = contentRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    let newText = '';
    let newCursorPos = start;

    switch (format) {
      case 'bold':
        newText = `**${selectedText || 'bold text'}**`;
        newCursorPos = selectedText ? end + 4 : start + 2;
        break;
      case 'italic':
        newText = `*${selectedText || 'italic text'}*`;
        newCursorPos = selectedText ? end + 2 : start + 1;
        break;
      case 'heading':
        newText = `\n# ${selectedText || 'Heading'}`;
        newCursorPos = start + 3;
        break;
      case 'bullet':
        newText = `\n- ${selectedText || 'List item'}`;
        newCursorPos = start + 3;
        break;
      case 'number':
        newText = `\n1. ${selectedText || 'List item'}`;
        newCursorPos = start + 4;
        break;
      case 'checkbox':
        newText = `\n- [ ] ${selectedText || 'Action item'}`;
        newCursorPos = start + 7;
        break;
      case 'inlineCode':
        newText = `\`${selectedText || 'code'}\``;
        newCursorPos = selectedText ? end + 2 : start + 1;
        break;
      case 'codeBlock':
        newText = `\n\`\`\`js\n${selectedText || '// Write code here'}\n\`\`\`\n`;
        newCursorPos = start + 7;
        break;
      default:
        return;
    }

    const newContent = text.substring(0, start) + newText + text.substring(end);
    setNoteData((prev) => ({ ...prev, content: newContent }));

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleImageFiles = async (files) => {
    for (const file of Array.from(files || [])) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await resizeImageToDataUrl(file);
      setNoteData((prev) => ({
        ...prev,
        images: [...prev.images, { id: Date.now() + Math.random(), url: dataUrl, name: file.name || 'Image' }]
      }));
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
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
    }
  };

  const handleScreenshot = async (url, blob) => {
    const dataUrl = blob ? await resizeImageToDataUrl(blob) : url;
    setNoteData((prev) => ({
      ...prev,
      images: [...prev.images, { id: Date.now(), url: dataUrl, name: 'Screenshot' }]
    }));
  };

  const handleOCRResult = (extractedText) => {
    if (!extractedText) return;
    setNoteData((prev) => ({
      ...prev,
      content: prev.content ? `${prev.content}\n\n${extractedText}` : extractedText
    }));
  };

  const handleLinkEmbed = (linkData) => {
    setNoteData((prev) => ({
      ...prev,
      links: [...prev.links, linkData]
    }));
  };

  const handleCopyMarkdown = () => {
    const md = `# ${noteData.title || 'Untitled Note'}\n\n${noteData.content}`;
    navigator.clipboard.writeText(md);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const applyTemplate = (templateKey) => {
    const tpl = TEMPLATES[templateKey];
    if (!tpl) return;
    setNoteData((prev) => ({
      ...prev,
      title: prev.title || tpl.title,
      content: prev.content ? `${prev.content}\n\n${tpl.content}` : tpl.content
    }));
  };

  const renderMarkdownPreview = (text) => {
    if (!text.trim()) return <p className="text-sm text-gray-400 italic">Nothing written yet.</p>;
    const segments = text.split(/(```[\s\S]*?```)/g);
    return (
      <div className="space-y-3 text-sm leading-relaxed text-gray-800 dark:text-gray-200">
        {segments.map((seg, idx) => {
          if (seg.startsWith('```') && seg.endsWith('```')) {
            const codeBody = seg.replace(/^```[^\n]*\n?/, '').replace(/```$/, '');
            return (
              <pre
                key={idx}
                className="p-3.5 rounded-xl bg-gray-900 text-gray-100 font-mono text-xs overflow-x-auto border border-gray-800"
              >
                <code>{codeBody}</code>
              </pre>
            );
          }

          return seg.split('\n').map((line, lIdx) => {
            if (line.startsWith('### ')) {
              return <h3 key={`${idx}-${lIdx}`} className="text-base font-semibold text-gray-900 dark:text-white pt-1">{line.slice(4)}</h3>;
            }
            if (line.startsWith('## ')) {
              return <h2 key={`${idx}-${lIdx}`} className="text-lg font-bold text-gray-900 dark:text-white pt-2">{line.slice(3)}</h2>;
            }
            if (line.startsWith('# ')) {
              return <h1 key={`${idx}-${lIdx}`} className="text-2xl font-bold text-gray-900 dark:text-white pt-2">{line.slice(2)}</h1>;
            }
            if (/^- \[(x| )\] /i.test(line)) {
              const checked = /^- \[x\] /i.test(line);
              return (
                <div key={`${idx}-${lIdx}`} className="flex items-center gap-2">
                  <input type="checkbox" checked={checked} readOnly className="w-4 h-4 rounded" />
                  <span className={checked ? 'line-through text-gray-400' : ''}>{line.slice(6)}</span>
                </div>
              );
            }
            if (line.startsWith('- ') || line.startsWith('• ')) {
              return <li key={`${idx}-${lIdx}`} className="ml-4 list-disc">{line.slice(2)}</li>;
            }
            // Inline links `[title](url)` and inline code
            const parts = line.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`)/g);
            return (
              <p key={`${idx}-${lIdx}`} className="min-h-[1.25rem]">
                {parts.map((p, pIdx) => {
                  const linkMatch = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
                  if (linkMatch) {
                    return (
                      <a
                        key={pIdx}
                        href={linkMatch[2]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 dark:text-indigo-400 underline font-medium"
                      >
                        {linkMatch[1]}
                      </a>
                    );
                  }
                  if (p.startsWith('`') && p.endsWith('`')) {
                    return (
                      <code key={pIdx} className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/[0.08] font-mono text-xs text-indigo-600 dark:text-indigo-300">
                        {p.slice(1, -1)}
                      </code>
                    );
                  }
                  return p;
                })}
              </p>
            );
          });
        })}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        className="bg-white dark:bg-[#12151E] border border-gray-200 dark:border-white/[0.1] rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-200/80 dark:border-white/[0.08]">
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
              className="hidden sm:block px-2.5 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-[#181C27] text-gray-700 dark:text-gray-200 border border-gray-200/70 dark:border-white/[0.08]"
            >
              <option value="">Templates...</option>
              <option value="meeting">Meeting Notes</option>
              <option value="project">Project Plan</option>
              <option value="technical">Technical Spec</option>
            </select>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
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
                  ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15'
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
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Unified Toolbar */}
        <div className="px-5 py-2.5 border-b border-gray-200/80 dark:border-white/[0.08] bg-gray-50/70 dark:bg-[#0D1017] flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-0.5 pr-2 border-r border-gray-200 dark:border-white/[0.08]">
            <button type="button" onClick={() => insertFormatting('bold')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Bold"><Bold size={15} /></button>
            <button type="button" onClick={() => insertFormatting('italic')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Italic"><Italic size={15} /></button>
            <button type="button" onClick={() => insertFormatting('heading')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Heading"><Heading size={15} /></button>
            <button type="button" onClick={() => insertFormatting('bullet')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Bullet List"><List size={15} /></button>
            <button type="button" onClick={() => insertFormatting('number')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Numbered List"><ListOrdered size={15} /></button>
            <button type="button" onClick={() => insertFormatting('checkbox')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Checklist"><CheckSquare size={15} /></button>
            <button type="button" onClick={() => insertFormatting('inlineCode')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Inline Code"><Code2 size={15} /></button>
            <button type="button" onClick={() => insertFormatting('codeBlock')} className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]" title="Code Block"><FileCode size={15} /></button>
          </div>

          <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]"
              title="Upload Image"
            >
              <ImagePlus size={16} />
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                if (e.target.files?.length) handleImageFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            <ScreenshotCapture onCapture={handleScreenshot} />

            <VoiceButton
              onResult={(transcript) =>
                setNoteData((prev) => ({
                  ...prev,
                  content: prev.content ? `${prev.content} ${transcript}` : transcript
                }))
              }
            />

            <LinkEmbed onLinkEmbed={handleLinkEmbed} />
          </div>

          <OCRCapture compact onTextExtracted={handleOCRResult} />

          <div className="ml-auto flex items-center gap-2">
            <select
              value={noteData.folder}
              onChange={(e) => setNoteData((prev) => ({ ...prev, folder: e.target.value }))}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#181C27] border border-gray-200 dark:border-white/[0.1] text-gray-800 dark:text-gray-200"
            >
              {folders.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <div className="inline-flex bg-gray-200/80 dark:bg-[#181C27] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  mode === 'edit' ? 'bg-white dark:bg-[#12151E] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'
                }`}
              >
                <Edit3 size={12} />
                <span>Write</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  mode === 'preview' ? 'bg-white dark:bg-[#12151E] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'
                }`}
              >
                <Eye size={12} />
                <span>Preview</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && <p className="text-xs font-medium text-rose-500">{errorMsg}</p>}

          {mode === 'edit' ? (
            <textarea
              ref={contentRef}
              value={noteData.content}
              onChange={(e) => setNoteData((prev) => ({ ...prev, content: e.target.value }))}
              onPaste={handlePaste}
              placeholder="Write in Markdown, paste screenshots directly, embed links, or extract text from photos..."
              className="w-full min-h-[260px] bg-transparent text-[15px] leading-relaxed text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none resize-none font-sans"
            />
          ) : (
            <div className="min-h-[260px] p-4 rounded-xl bg-gray-50/70 dark:bg-[#0D1017] border border-gray-200/70 dark:border-white/[0.06]">
              {renderMarkdownPreview(noteData.content)}
            </div>
          )}

          {/* Uploaded / Pasted Images */}
          {noteData.images.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-white/[0.06]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Attached Images ({noteData.images.length})
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {noteData.images.map((img) => (
                  <div key={img.id} className="relative group rounded-xl overflow-hidden border border-gray-200 dark:border-white/[0.08] bg-gray-100 dark:bg-[#181C27]">
                    <img src={img.url} alt={img.name || 'Attachment'} className="w-full h-36 object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setNoteData((prev) => ({
                          ...prev,
                          images: prev.images.filter((i) => i.id !== img.id)
                        }))
                      }
                      className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition"
                      title="Remove image"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Embedded Links */}
          {noteData.links.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-white/[0.06]">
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
                className="px-2.5 py-1 text-xs bg-transparent border border-dashed border-gray-300 dark:border-white/15 rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:border-indigo-500 w-36"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-gray-200/80 dark:border-white/[0.08] bg-gray-50/70 dark:bg-[#0D1017] flex items-center justify-between">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Supports Markdown, code blocks, pasted images & clickable links
          </span>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="btn-primary">
              Save Note
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default NoteEditor;
