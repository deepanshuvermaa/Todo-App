import React from 'react';
import { Folder, Inbox, Bookmark, Archive, Trash2 } from 'lucide-react';

const NoteSidebar = ({
  folders,
  tags,
  selectedFolder,
  selectedTag,
  activeView,
  onSelectView,
  onFolderSelect,
  onTagSelect,
  notesCount,
  pinnedCount = 0,
  archivedCount = 0,
  trashCount = 0
}) => {
  const itemClass = (active) =>
    `w-full text-left px-2 py-1.5 rounded-lg text-sm ${active ? 'font-semibold' : 'text-gray-600 dark:text-gray-300'}`;

  return (
    <div className="w-56 p-3 overflow-y-auto h-full flex flex-col bg-[var(--lw-bg)] md:bg-transparent">
      <p className="life-quiet px-2 mb-2">{notesCount} {notesCount === 1 ? 'note' : 'notes'}</p>

      <div className="mb-3">
        <button
          onClick={() => {
            onSelectView('all');
            onFolderSelect('all');
          }}
          className={itemClass(activeView === 'all' && selectedFolder === 'all')}
        >
          <span className="inline-flex items-center gap-2">
            <Inbox size={15} />
            All notes
          </span>
        </button>
        {folders.map((folder) => (
          <button
            key={folder}
            onClick={() => {
              onSelectView('all');
              onFolderSelect(folder);
            }}
            className={itemClass(activeView === 'all' && selectedFolder === folder)}
          >
            <span className="inline-flex items-center gap-2">
              <Folder size={15} />
              <span className="truncate">{folder}</span>
            </span>
          </button>
        ))}
      </div>

      {tags.length > 0 && (
        <div className="life-chips mb-3 px-1">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagSelect(selectedTag === tag ? null : tag)}
              className={`life-chip${selectedTag === tag ? ' is-active' : ''}`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className="mt-auto">
        <button onClick={() => onSelectView('pinned')} className={itemClass(activeView === 'pinned')}>
          <span className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2"><Bookmark size={15} />Pinned</span>
            {pinnedCount > 0 && <span className="text-xs">{pinnedCount}</span>}
          </span>
        </button>
        <button onClick={() => onSelectView('archive')} className={itemClass(activeView === 'archive')}>
          <span className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2"><Archive size={15} />Archive</span>
            {archivedCount > 0 && <span className="text-xs">{archivedCount}</span>}
          </span>
        </button>
        <button onClick={() => onSelectView('trash')} className={itemClass(activeView === 'trash')}>
          <span className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2"><Trash2 size={15} />Trash</span>
            {trashCount > 0 && <span className="text-xs">{trashCount}</span>}
          </span>
        </button>
      </div>
    </div>
  );
};

export default NoteSidebar;
