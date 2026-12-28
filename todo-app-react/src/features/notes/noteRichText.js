/**
 * Bidirectional Rich HTML <-> Markdown utilities and sanitization
 * for the LIFE NoteEditor & NoteCard.
 */

const ALLOWED_TAGS = new Set([
  'P', 'DIV', 'SPAN', 'BR',
  'H1', 'H2', 'H3',
  'STRONG', 'B', 'EM', 'I', 'U', 'S', 'DEL',
  'UL', 'OL', 'LI',
  'BLOCKQUOTE', 'PRE', 'CODE',
  'A', 'IMG', 'FIGURE', 'FIGCAPTION', 'INPUT'
]);

const ALLOWED_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'class',
  'type', 'checked', 'data-type', 'data-checked',
  'data-image-id', 'contenteditable', 'target', 'rel'
]);

export function isSafeMediaUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^(https?:\/\/|blob:|data:image\/)/i.test(trimmed)) return true;
  return false;
}

export function isSafeLinkUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeRichHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  if (typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }

  const doc = new DOMParser().parseFromString(`<div>${rawHtml}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const walk = (node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === 8) {
        child.remove();
        continue;
      }
      if (child.nodeType !== 1) continue;

      const tag = child.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
        child.remove();
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        const frag = doc.createDocumentFragment();
        while (child.firstChild) frag.appendChild(child.firstChild);
        child.replaceWith(frag);
        continue;
      }

      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        if (!ALLOWED_ATTRS.has(name) || name.startsWith('on')) {
          child.removeAttribute(attr.name);
          continue;
        }
        if (name === 'href' && !isSafeLinkUrl(attr.value)) {
          child.removeAttribute(attr.name);
        }
        if (name === 'src' && !isSafeMediaUrl(attr.value)) {
          child.removeAttribute(attr.name);
        }
      }

      if (tag === 'INPUT' && child.getAttribute('type') !== 'checkbox') {
        child.setAttribute('type', 'checkbox');
      }
      if (tag === 'A') {
        child.setAttribute('target', '_blank');
        child.setAttribute('rel', 'noopener noreferrer');
      }

      walk(child);
    }
  };

  walk(root);
  return root.innerHTML;
}

export function resolveImageReference(urlOrRef, images = []) {
  if (!urlOrRef || typeof urlOrRef !== 'string') return null;
  if (urlOrRef.startsWith('image://')) {
    const id = urlOrRef.slice('image://'.length);
    const match = (images || []).find((img) => String(img.id) === id);
    return match ? match.url : null;
  }
  return isSafeMediaUrl(urlOrRef) ? urlOrRef : null;
}

function inlineMarkdownToHtml(line, images = []) {
  // Protect code spans first so markers inside backticks aren't converted
  const codeTokens = [];
  let working = String(line ?? '').replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Protect inline images ![alt](url)
  const imgTokens = [];
  working = working.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, rawUrl) => {
    const resolved = resolveImageReference(rawUrl.trim(), images);
    if (!resolved) return escapeHtml(alt || rawUrl);
    const imgMatch = rawUrl.trim().startsWith('image://')
      ? (images || []).find((im) => String(im.id) === rawUrl.trim().slice('image://'.length))
      : null;
    const idAttr = imgMatch ? ` data-image-id="${escapeHtml(String(imgMatch.id))}"` : '';
    const idx = imgTokens.length;
    imgTokens.push(
      `<figure class="life-inline-img-wrap"${idAttr} contenteditable="false"><img src="${escapeHtml(resolved)}" alt="${escapeHtml(alt || 'Note image')}" /></figure>`
    );
    return `\u0000IMG${idx}\u0000`;
  });

  // Protect links [label](url)
  const linkTokens = [];
  working = working.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawHref) => {
    if (!isSafeLinkUrl(rawHref.trim())) return escapeHtml(label);
    const idx = linkTokens.length;
    linkTokens.push(
      `<a href="${escapeHtml(rawHref.trim())}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`
    );
    return `\u0000LINK${idx}\u0000`;
  });

  working = escapeHtml(working);

  // Bold + italic, bold, italic, underline, strikethrough
  working = working.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  working = working.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  working = working.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  working = working.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  working = working.replace(/(^|[\s(])_([^_]+)_([\s).,!?:;]|$)/g, '$1<em>$2</em>$3');
  working = working.replace(/~~([^~]+)~~/g, '<s>$1</s>');

  // NUL delimiters keep markdown tokens out of the note text.
  // eslint-disable-next-line no-control-regex
  working = working.replace(/\u0000LINK(\d+)\u0000/g, (_, idx) => linkTokens[Number(idx)] || '');
  // eslint-disable-next-line no-control-regex
  working = working.replace(/\u0000IMG(\d+)\u0000/g, (_, idx) => imgTokens[Number(idx)] || '');
  // eslint-disable-next-line no-control-regex
  working = working.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || '');

  return working;
}

export function markdownToRichHtml(markdown, images = []) {
  if (!markdown || !String(markdown).trim()) {
    return '';
  }

  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const htmlParts = [];
  let inCode = false;
  let codeLines = [];
  let listType = null; // 'ul' | 'ol'

  const flushList = () => {
    if (listType) {
      htmlParts.push(`</${listType}>`);
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      flushList();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        htmlParts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        inCode = false;
        codeLines = [];
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const todoMatch = line.match(/^[-*]\s\[(x|X| )\]\s?(.*)$/);
    if (todoMatch) {
      flushList();
      const checked = todoMatch[1].toLowerCase() === 'x';
      const inner = inlineMarkdownToHtml(todoMatch[2], images) || '<br />';
      htmlParts.push(
        `<div class="life-todo-row" data-type="todo" data-checked="${checked ? 'true' : 'false'}"><input type="checkbox"${checked ? ' checked' : ''} contenteditable="false" /><span class="life-todo-text">${inner}</span></div>`
      );
      continue;
    }

    const ulMatch = line.match(/^(?:[-*]|•)\s+(.*)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
        htmlParts.push('<ul>');
      }
      htmlParts.push(`<li>${inlineMarkdownToHtml(ulMatch[1], images) || '<br />'}</li>`);
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
        htmlParts.push('<ol>');
      }
      htmlParts.push(`<li>${inlineMarkdownToHtml(olMatch[1], images) || '<br />'}</li>`);
      continue;
    }

    flushList();

    if (line.startsWith('### ')) {
      htmlParts.push(`<h3>${inlineMarkdownToHtml(line.slice(4), images)}</h3>`);
    } else if (line.startsWith('## ')) {
      htmlParts.push(`<h2>${inlineMarkdownToHtml(line.slice(3), images)}</h2>`);
    } else if (line.startsWith('# ')) {
      htmlParts.push(`<h1>${inlineMarkdownToHtml(line.slice(2), images)}</h1>`);
    } else if (line.startsWith('> ')) {
      htmlParts.push(`<blockquote>${inlineMarkdownToHtml(line.slice(2), images)}</blockquote>`);
    } else if (/^!\[([^\]]*)\]\(([^)]+)\)$/.test(line.trim())) {
      htmlParts.push(inlineMarkdownToHtml(line.trim(), images));
    } else if (line.trim() === '') {
      htmlParts.push('<p><br /></p>');
    } else {
      htmlParts.push(`<p>${inlineMarkdownToHtml(line, images)}</p>`);
    }
  }

  flushList();
  if (inCode && codeLines.length > 0) {
    htmlParts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }

  return htmlParts.join('');
}

function wrapInlineMarker(inner, marker) {
  if (!inner) return '';
  // Split across newlines so formatting markers never wrap bare newlines or leave orphan * lines
  return inner
    .split('\n')
    .map((segment) => {
      const m = segment.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !m[2]) return segment;
      return `${m[1]}${marker}${m[2]}${marker}${m[3]}`;
    })
    .join('\n');
}

function serializeInlineNode(node) {
  if (!node) return '';
  if (node.nodeType === 3) {
    return node.nodeValue || '';
  }
  if (node.nodeType !== 1) return '';

  const tag = node.tagName.toUpperCase();
  if (tag === 'BR') return '\n';

  if (tag === 'IMG') {
    const wrap = node.closest('[data-image-id]');
    const imgId = wrap?.getAttribute('data-image-id') || node.getAttribute('data-image-id');
    const alt = node.getAttribute('alt') || 'Image';
    if (imgId) return `![${alt}](image://${imgId})`;
    const src = node.getAttribute('src') || '';
    return src ? `![${alt}](${src})` : '';
  }

  if (tag === 'FIGURE') {
    const img = node.querySelector('img');
    if (!img) return '';
    const imgId = node.getAttribute('data-image-id');
    const alt = img.getAttribute('alt') || 'Image';
    if (imgId) return `\n![${alt}](image://${imgId})\n`;
    const src = img.getAttribute('src') || '';
    return src ? `\n![${alt}](${src})\n` : '';
  }

  const inner = Array.from(node.childNodes).map(serializeInlineNode).join('');

  if (tag === 'STRONG' || tag === 'B') {
    return wrapInlineMarker(inner, '**');
  }
  if (tag === 'EM' || tag === 'I') {
    return wrapInlineMarker(inner, '*');
  }
  if (tag === 'S' || tag === 'DEL') {
    return wrapInlineMarker(inner, '~~');
  }
  if (tag === 'U') {
    return inner;
  }
  if (tag === 'CODE' && node.parentElement?.tagName.toUpperCase() !== 'PRE') {
    return inner ? `\`${inner}\`` : '';
  }
  if (tag === 'A') {
    const href = node.getAttribute('href') || '';
    return href ? `[${inner || href}](${href})` : inner;
  }
  if (tag === 'INPUT') {
    return '';
  }

  return inner;
}

export function richHtmlToMarkdown(html) {
  if (!html || typeof html !== 'string') return '';
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, '');
  }

  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const lines = [];

  const processBlock = (node) => {
    if (node.nodeType === 3) {
      const text = node.nodeValue || '';
      if (text.trim()) lines.push(text);
      return;
    }
    if (node.nodeType !== 1) return;

    const tag = node.tagName.toUpperCase();

    if (tag === 'FIGURE' || (tag === 'IMG')) {
      const mdImg = serializeInlineNode(node).trim();
      if (mdImg) lines.push(mdImg);
      return;
    }

    if (tag === 'DIV' && node.getAttribute('data-type') === 'todo') {
      const cb = node.querySelector('input[type="checkbox"]');
      const checked =
        node.getAttribute('data-checked') === 'true' ||
        Boolean(cb?.hasAttribute('checked') || cb?.checked);
      const textNode = node.querySelector('.life-todo-text') || node;
      const text = Array.from(textNode.childNodes)
        .filter((n) => !(n.nodeType === 1 && n.tagName === 'INPUT'))
        .map(serializeInlineNode)
        .join('')
        .replace(/\n+/g, ' ')
        .trim();
      lines.push(`- [${checked ? 'x' : ' '}] ${text}`);
      return;
    }

    if (tag === 'PRE') {
      const code = node.textContent || '';
      lines.push(`\`\`\`\n${code.replace(/\n$/, '')}\n\`\`\``);
      return;
    }
    if (tag === 'H1') {
      lines.push(`# ${serializeInlineNode(node).replace(/\n+/g, ' ').trim()}`);
      return;
    }
    if (tag === 'H2') {
      lines.push(`## ${serializeInlineNode(node).replace(/\n+/g, ' ').trim()}`);
      return;
    }
    if (tag === 'H3') {
      lines.push(`### ${serializeInlineNode(node).replace(/\n+/g, ' ').trim()}`);
      return;
    }
    if (tag === 'BLOCKQUOTE') {
      const bq = serializeInlineNode(node).trim().split('\n').map((l) => `> ${l}`).join('\n');
      lines.push(bq);
      return;
    }
    if (tag === 'UL') {
      Array.from(node.children).forEach((li) => {
        if (li.tagName.toUpperCase() === 'LI') {
          lines.push(`- ${serializeInlineNode(li).replace(/\n+/g, ' ').trim()}`);
        }
      });
      return;
    }
    if (tag === 'OL') {
      let num = 1;
      Array.from(node.children).forEach((li) => {
        if (li.tagName.toUpperCase() === 'LI') {
          lines.push(`${num++}. ${serializeInlineNode(li).replace(/\n+/g, ' ').trim()}`);
        }
      });
      return;
    }
    if (tag === 'P' || tag === 'DIV') {
      // Check if div wraps block children cleanly
      const hasBlockKids = Array.from(node.children).some((c) =>
        ['P', 'DIV', 'H1', 'H2', 'H3', 'UL', 'OL', 'PRE', 'BLOCKQUOTE', 'FIGURE'].includes(c.tagName.toUpperCase())
      );
      if (hasBlockKids) {
        Array.from(node.childNodes).forEach(processBlock);
        return;
      }
      const txt = serializeInlineNode(node).replace(/\n+$/g, '');
      lines.push(txt);
      return;
    }

    const fallback = serializeInlineNode(node).trim();
    if (fallback) lines.push(fallback);
  };

  Array.from(root.childNodes).forEach(processBlock);

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

export function stripMarkdownForCard(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, (_, alt) => (alt ? `[Image: ${alt}]` : '[Image]'))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
}
