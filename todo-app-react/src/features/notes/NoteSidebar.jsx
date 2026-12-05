import React from 'react';
import { Folder, Inbox, Bookmark, Archive, Trash2, Plus } from 'lucide-react';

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
  trashCount = 0,
  onCreateNote
}) => {
  return (
    <div className="w-64 bg-white dark:bg-[#10131C] border-r border-gray-200/80 dark:border-white/[0.08] p-4 overflow-y-auto h-full flex flex-col">
      {/* Create Note Button */}
      <button
        onClick={onCreateNote}
        className="w-full mb-5 btn-primary flex items-center justify-center gap-2"
      >
        <Plus size={16} />
        <span>New Note</span>
      </button>

      {/* Notes Count */}
      <div className="mb-5 p-3.5 life-panel-muted">
        <div className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
          {notesCount}
        </div>
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {activeView === 'trash' ? 'Notes in Trash' : activeView === 'archive' ? 'Archived Notes' : 'Active Notes'}
        </div>
      </div>

      {/* Folders Section */}
      <div className="mb-6">
        <h3 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 mb-2">
          Folders
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => {
              onSelectView('all');
              onFolderSelect('all');
            }}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2.5 ${
              activeView === 'all' && selectedFolder === 'all'
                ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <Inbox size={15} />
            <span>All Notes</span>
          </button>

          {folders.map((folder) => (
            <button
              key={folder}
              onClick={() => {
                onSelectView('all');
                onFolderSelect(folder);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2.5 ${
                activeView === 'all' && selectedFolder === folder
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.05]'
              }`}
            >
              <Folder size={15} />
              <span className="truncate">{folder}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tags Section */}
      {tags.length > 0 && (
        <div className="mb-6">
          <h3 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 mb-2">
            Tags
          </h3>
          <div className="flex flex-wrap gap-1.5 px-1">
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => onTagSelect(selectedTag === tag ? null : tag)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition ${
                  selectedTag === tag
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 dark:bg-white/[0.07] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/[0.12]'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Working Quick Actions */}
      <div className="mt-auto pt-4 border-t border-gray-100 dark:border-white/[0.06]">
        <h3 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 mb-2">
          Views
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => onSelectView('pinned')}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition flex items-center justify-between ${
              activeView === 'pinned'
                ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Bookmark size={15} />
              <span>Pinned Notes</span>
            </span>
            {pinnedCount > 0 && <span className="text-xs font-mono text-gray-400">{pinnedCount}</span>}
          </button>

          <button
            onClick={() => onSelectView('archive')}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition flex items-center justify-between ${
              activeView === 'archive'
                ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Archive size={15} />
              <span>Archive</span>
            </span>
            {archivedCount > 0 && <span className="text-xs font-mono text-gray-400">{archivedCount}</span>}
          </button>

          <button
            onClick={() => onSelectView('trash')}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition flex items-center justify-between ${
              activeView === 'trash'
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Trash2 size={15} />
              <span>Trash</span>
            </span>
            {trashCount > 0 && <span className="text-xs font-mono text-gray-400">{trashCount}</span>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoteSidebar;
