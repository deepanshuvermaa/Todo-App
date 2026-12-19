import React from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Pencil, Trash2, Link2, Image, Code2, ExternalLink } from 'lucide-react';
import { stripMarkdownForCard } from './noteRichText';

function extractLines(note) {
  let raw = '';
  if (typeof note.content === 'string' && note.content.trim()) {
    raw = note.content;
  } else if (Array.isArray(note.blocks)) {
    raw = note.blocks.map((b) => (typeof b.content === 'string' ? b.content : '')).filter(Boolean).join('\n');
  }
  return raw
    .replace(/```[\s\S]*?```/g, '[Code snippet]')
    .split('\n')
    .map((l) => stripMarkdownForCard(l.trim()))
    .filter(Boolean)
    .slice(0, 4);
}

const NoteCard = ({ note, viewMode, onEdit, onDelete }) => {
  const lines = extractLines(note);
  const firstImage = Array.isArray(note.images) && note.images.length > 0 ? note.images[0].url : null;
  const links = Array.isArray(note.links) ? note.links : [];
  const hasCode = typeof note.content === 'string' && note.content.includes('```');

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor(Math.abs(now - date) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        whileHover={{ y: -1 }}
        onClick={onEdit}
        className="life-panel px-4 py-3.5 hover:border-indigo-400/70 transition cursor-pointer flex items-center justify-between gap-4"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {note.isPinned && <Bookmark size={14} className="text-amber-500 fill-amber-500 shrink-0" />}
            <h3 className="font-semibold text-[15px] text-gray-900 dark:text-white truncate">
              {note.title || 'Untitled Note'}
            </h3>
            {note.folder && (
              <span className="px-2 py-0.5 bg-gray-100 dark:bg-white/[0.06] text-gray-500 dark:text-gray-400 text-[11px] rounded-md font-medium">
                {note.folder}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
            {lines.join(' · ') || 'Empty document'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs text-gray-400">
          {firstImage && <Image size={13} />}
          {links.length > 0 && <Link2 size={13} />}
          {hasCode && <Code2 size={13} />}
          <span>{formatDate(note.updatedAt)}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </motion.div>
    );
  }

  // Craft-Inspired Rich Paper Document Card (Image 1 Left)
  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={onEdit}
      className="bg-white dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl p-3 hover:border-gray-300 dark:hover:border-white/[0.16] transition cursor-pointer flex flex-col shadow-xs group"
    >
      {/* Miniature Document Sheet Preview */}
      <div className="bg-[#FAFAF7] dark:bg-[#18181B] border border-gray-200/70 dark:border-white/[0.06] rounded-xl p-3.5 h-44 overflow-hidden flex flex-col">
        {firstImage ? (
          <div className="h-20 -mx-1 -mt-1 mb-2.5 rounded-lg overflow-hidden bg-gray-100 dark:bg-[#0E0E10]">
            <img src={firstImage} alt="" className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1.5 truncate">
            {note.folder || 'Note'}
          </div>
        )}

        <div className="space-y-1.5 flex-1 overflow-hidden">
          {lines.length > 0 ? (
            lines.map((line, i) => {
              const isCheck = line.startsWith('- [ ]') || line.startsWith('- [x]');
              const clean = line.replace(/^#+\s*/, '').replace(/^- \[[ x]\]\s*/, '');
              return (
                <div key={i} className="flex items-start gap-1.5 text-[11px] leading-snug text-gray-600 dark:text-gray-300">
                  {isCheck && (
                    <span
                      className={`mt-0.5 w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                        line.startsWith('- [x]')
                          ? 'bg-emerald-500 border-emerald-500'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    />
                  )}
                  <span className={i === 0 ? 'font-semibold text-gray-800 dark:text-gray-100 line-clamp-1' : 'line-clamp-1'}>
                    {clean}
                  </span>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-gray-400 italic">Click to write inside this document...</p>
          )}
        </div>

        {/* Embedded Indicators */}
        {(links.length > 0 || hasCode) && (
          <div className="pt-2 mt-auto flex items-center gap-2 border-t border-gray-200/60 dark:border-white/[0.06]">
            {links.length > 0 && (
              <a
                href={links[0].url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline truncate"
              >
                <ExternalLink size={10} />
                <span className="truncate max-w-[110px]">{links[0].title || links[0].domain}</span>
              </a>
            )}
            {hasCode && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-gray-500 dark:text-gray-400">
                <Code2 size={10} /> Code
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="pt-3 px-1 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {note.isPinned && <Bookmark size={12} className="text-amber-500 fill-amber-500 shrink-0" />}
            <h3 className="font-semibold text-sm text-gray-900 dark:text-white truncate">
              {note.title || 'Untitled Note'}
            </h3>
          </div>
          <p className="text-[11px] text-gray-400 mt-0.5">{formatDate(note.updatedAt)}</p>
        </div>

        <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06]"
            title="Edit"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
            title="Move to trash"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default NoteCard;
