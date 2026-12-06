import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import NoteEditor from './NoteEditor';
import NoteCard from './NoteCard';
import NoteSidebar from './NoteSidebar';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, LayoutGrid, List, Search, Plus, RotateCcw, Trash2, FileText, FolderOpen, Code2, Calendar } from 'lucide-react';

const NotesManager = () => {
  const {
    notes,
    trash,
    addNote,
    updateNote,
    deleteNote,
    restoreFromTrash,
    permanentlyDelete
  } = useAppStore();

  const [selectedNote, setSelectedNote] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [selectedTag, setSelectedTag] = useState(null);
  const [activeView, setActiveView] = useState('all'); // all | pinned | archive | trash
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('updated');
  const [showEditor, setShowEditor] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const activeNotes = useMemo(() => notes.filter((n) => !n.archived), [notes]);
  const archivedNotes = useMemo(() => notes.filter((n) => n.archived), [notes]);
  const pinnedNotes = useMemo(() => activeNotes.filter((n) => n.isPinned), [activeNotes]);
  const trashedNotes = useMemo(() => trash.filter((item) => item.deletedFrom === 'notes'), [trash]);

  const allTags = useMemo(() => {
    const tags = new Set();
    notes.forEach((note) => {
      if (Array.isArray(note.tags)) {
        note.tags.forEach((tag) => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }, [notes]);

  const allFolders = useMemo(() => {
    const folders = new Set(['Personal', 'Work', 'Ideas', 'OCR Extracts', 'Voice Notes']);
    notes.forEach((note) => {
      if (note.folder) folders.add(note.folder);
    });
    return Array.from(folders).sort();
  }, [notes]);

  const getNoteSearchText = (note) => {
    if (typeof note.content === 'string') return note.content;
    if (Array.isArray(note.blocks)) return note.blocks.map((b) => b.content || '').join(' ');
    return '';
  };

  const filteredNotes = useMemo(() => {
    let source = activeNotes;
    if (activeView === 'pinned') source = pinnedNotes;
    else if (activeView === 'archive') source = archivedNotes;
    else if (activeView === 'trash') source = trashedNotes;

    let filtered = [...source];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (note) =>
          (note.title || '').toLowerCase().includes(q) ||
          getNoteSearchText(note).toLowerCase().includes(q)
      );
    }

    if (activeView === 'all' && selectedFolder !== 'all') {
      filtered = filtered.filter((note) => note.folder === selectedFolder);
    }

    if (selectedTag && activeView !== 'trash') {
      filtered = filtered.filter((note) => note.tags && note.tags.includes(selectedTag));
    }

    filtered.sort((a, b) => {
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
      if (sortBy === 'created') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
    });

    return filtered;
  }, [activeNotes, pinnedNotes, archivedNotes, trashedNotes, activeView, searchQuery, selectedFolder, selectedTag, sortBy]);

  const handleCreateNote = () => {
    setSelectedNote(null);
    setShowEditor(true);
  };

  const handleEditNote = (note) => {
    if (activeView === 'trash') return;
    setSelectedNote(note);
    setShowEditor(true);
  };

  const handleSaveNote = async (noteData) => {
    if (selectedNote?.id) {
      await updateNote(selectedNote.id, {
        ...noteData,
        updatedAt: new Date().toISOString()
      });
    } else {
      await addNote(noteData);
    }
    setShowEditor(false);
    setSelectedNote(null);
  };

  const handleDeleteNote = (id) => {
    setConfirmState({
      message: 'Move note to trash?',
      detail: 'You can restore it anytime from the Trash view in the notes sidebar.',
      confirmLabel: 'Move to Trash',
      danger: true,
      onConfirm: async () => {
        await deleteNote(id);
        if (selectedNote?.id === id) {
          setSelectedNote(null);
          setShowEditor(false);
        }
      }
    });
  };

  const viewTitle =
    activeView === 'pinned'
      ? 'Pinned Notes'
      : activeView === 'archive'
      ? 'Archived Notes'
      : activeView === 'trash'
      ? 'Trash'
      : selectedFolder === 'all'
      ? 'All Notes'
      : selectedFolder;

  return (
    <div className="notes-manager max-w-[1440px] mx-auto flex flex-col md:flex-row h-[calc(100vh-7.5rem)] life-panel overflow-hidden">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      <div
        className={`fixed md:relative left-0 md:left-auto top-0 md:top-auto h-full z-50 md:z-auto transform transition-transform duration-200 ${
          showSidebar ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <button
          onClick={() => setShowSidebar(false)}
          className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.08] md:hidden"
        >
          <X size={18} />
        </button>

        <NoteSidebar
          folders={allFolders}
          tags={allTags}
          selectedFolder={selectedFolder}
          selectedTag={selectedTag}
          activeView={activeView}
          onSelectView={(v) => {
            setActiveView(v);
            setShowSidebar(false);
          }}
          onFolderSelect={(folder) => {
            setSelectedFolder(folder);
            setActiveView('all');
            setShowSidebar(false);
          }}
          onTagSelect={(tag) => {
            setSelectedTag(tag);
            setShowSidebar(false);
          }}
          notesCount={filteredNotes.length}
          pinnedCount={pinnedNotes.length}
          archivedCount={archivedNotes.length}
          trashCount={trashedNotes.length}
          onCreateNote={() => {
            handleCreateNote();
            setShowSidebar(false);
          }}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-white dark:bg-[#121215] border-b border-gray-200/80 dark:border-white/[0.08] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSidebar(true)}
                className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06]"
                aria-label="Open folders"
              >
                <Menu size={18} />
              </button>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  {viewTitle}
                  {selectedTag && <span className="text-indigo-500 text-sm font-medium">#{selectedTag}</span>}
                </h2>
                <div className="flex items-center gap-4 mt-1.5 -mb-1 text-xs font-medium">
                  {[
                    { id: 'all', label: 'Documents', count: activeNotes.length },
                    { id: 'pinned', label: 'Pinned', count: pinnedNotes.length },
                    { id: 'archive', label: 'Archive', count: archivedNotes.length },
                    { id: 'trash', label: 'Trash', count: trashedNotes.length }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveView(tab.id)}
                      className={`pb-1.5 border-b-2 transition inline-flex items-center gap-1.5 ${
                        activeView === tab.id
                          ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white font-semibold'
                          : 'border-transparent text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.count > 0 && <span className="font-mono text-[10px] opacity-70">{tab.count}</span>}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex bg-gray-100 dark:bg-[#1A1A1D] rounded-xl p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition ${viewMode === 'grid' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'}`}
                  title="Grid view"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition ${viewMode === 'list' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs' : 'text-gray-500'}`}
                  title="List view"
                >
                  <List size={15} />
                </button>
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 bg-gray-100 dark:bg-[#1A1A1D] border border-gray-200/70 dark:border-white/[0.08] rounded-xl text-xs font-medium text-gray-700 dark:text-gray-200"
              >
                <option value="updated">Last Modified</option>
                <option value="created">Date Created</option>
                <option value="title">Title</option>
              </select>

              <button
                onClick={handleCreateNote}
                className="btn-primary inline-flex items-center gap-1.5"
              >
                <Plus size={15} />
                <span>New Note</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search notes, code blocks, tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200/80 dark:border-white/[0.08] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Craft-Inspired Horizontal Action & Template Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
            {[
              {
                label: 'Blank Document',
                Icon: FileText,
                onClick: handleCreateNote
              },
              {
                label: 'Meeting Notes',
                Icon: Calendar,
                onClick: () => {
                  setSelectedNote({
                    title: 'Meeting Notes',
                    folder: 'Work',
                    content: '## Agenda\n- [ ] Key decisions\n- [ ] Action items\n\n## Summary\n',
                    tags: ['meeting']
                  });
                  setShowEditor(true);
                }
              },
              {
                label: 'Code Architecture',
                Icon: Code2,
                onClick: () => {
                  setSelectedNote({
                    title: 'System Design',
                    folder: 'Ideas',
                    content: '## Overview\n\n```ts\n// Core flow\n```\n',
                    tags: ['architecture']
                  });
                  setShowEditor(true);
                }
              },
              {
                label: 'All Folders',
                Icon: FolderOpen,
                onClick: () => {
                  setSelectedFolder('all');
                  setActiveView('all');
                }
              }
            ].map(({ label, Icon, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200/80 dark:border-white/[0.1] text-xs font-medium text-gray-700 dark:text-zinc-200 hover:border-indigo-400 shrink-0 transition"
              >
                <Icon size={13} className="text-indigo-500" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Notes Feed */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#F6F7F9] dark:bg-[#08080A]">
          {filteredNotes.length === 0 ? (
            <div className="text-center py-16 space-y-2">
              <FileText size={32} className="mx-auto text-gray-400" />
              <p className="text-base font-medium text-gray-700 dark:text-gray-300">
                {activeView === 'trash' ? 'Trash is empty' : 'No notes found'}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {activeView === 'trash' ? 'Deleted notes appear here.' : 'Click New Note to start writing.'}
              </p>
            </div>
          ) : activeView === 'trash' ? (
            <div className="space-y-3">
              {filteredNotes.map((note) => (
                <div key={note.id} className="life-panel p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-base text-gray-900 dark:text-white truncate">
                      {note.title || 'Untitled Note'}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">{getNoteSearchText(note)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => restoreFromTrash(note.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                    >
                      <RotateCcw size={13} />
                      <span>Restore</span>
                    </button>
                    <button
                      onClick={() => permanentlyDelete(note.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      <Trash2 size={13} />
                      <span>Delete Forever</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                  : 'space-y-3'
              }
            >
              <AnimatePresence>
                {filteredNotes.map((note) => (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                  >
                    <NoteCard
                      note={note}
                      viewMode={viewMode}
                      onEdit={() => handleEditNote(note)}
                      onDelete={() => handleDeleteNote(note.id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Unified Editor Modal */}
      <AnimatePresence>
        {showEditor && (
          <NoteEditor
            note={selectedNote}
            folders={allFolders}
            onSave={handleSaveNote}
            onClose={() => {
              setShowEditor(false);
              setSelectedNote(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotesManager;
