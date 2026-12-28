import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import NoteEditor from './NoteEditor';
import NoteCard from './NoteCard';
import ConfirmDialog from '@/components/ConfirmDialog';
import Screen, { ScreenAction, ScreenChips, ScreenSearch } from '@/components/Screen';
import { motion, AnimatePresence } from 'framer-motion';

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
  const [sortBy] = useState('updated');
  const [showEditor, setShowEditor] = useState(false);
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

  const usedFolders = useMemo(() => {
    const folders = new Set();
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
      detail: 'You can restore it from Trash.',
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
    <Screen
      title="Notes"
      meta={selectedTag ? `${viewTitle} · #${selectedTag}` : viewTitle}
      actions={
        <ScreenAction label="New note" primary onClick={handleCreateNote} />
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      <ScreenChips
        items={[
          { id: 'all', label: 'All' },
          { id: 'pinned', label: 'Pinned' },
          { id: 'archive', label: 'Archive' },
          { id: 'trash', label: 'Trash' }
        ]}
        value={activeView}
        onChange={(id) => {
          setActiveView(id);
          if (id !== 'all') setSelectedFolder('all');
        }}
        label="Note views"
      />

      {activeView === 'all' && usedFolders.length > 0 && (
        <div className="life-chips">
          <button
            type="button"
            className={`life-chip${selectedFolder === 'all' ? ' is-active' : ''}`}
            onClick={() => setSelectedFolder('all')}
          >
            All folders
          </button>
          {usedFolders.map((folder) => (
            <button
              key={folder}
              type="button"
              className={`life-chip${selectedFolder === folder ? ' is-active' : ''}`}
              onClick={() => setSelectedFolder(folder)}
            >
              {folder}
            </button>
          ))}
        </div>
      )}

      {allTags.length > 0 && (
        <div className="life-chips">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`life-chip${selectedTag === tag ? ' is-active' : ''}`}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className="life-toolbar">
        <ScreenSearch
          label="Search notes"
          placeholder="Search notes"
          value={searchQuery}
          onChange={setSearchQuery}
        />
      </div>

      <div>
          {filteredNotes.length === 0 ? (
            <div>
              <p className="life-quiet">
                {activeView === 'trash' ? 'Trash is empty.' : 'No notes yet. Write one, and it stays in this folder.'}
              </p>
              {activeView !== 'trash' && (
                <button type="button" className="life-text-btn" onClick={handleCreateNote}>
                  New note
                </button>
              )}
            </div>
          ) : activeView === 'trash' ? (
            <div className="space-y-3">
              {filteredNotes.map((note) => (
                <div key={note.id} className="life-plain-row">
                  <div className="min-w-0">
                    <strong>{note.title || 'Untitled Note'}</strong>
                    <p className="life-quiet">{getNoteSearchText(note)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" className="life-text-btn" onClick={() => restoreFromTrash(note.id)}>Restore</button>
                    <button type="button" className="life-text-btn" onClick={() => permanentlyDelete(note.id)}>Delete forever</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1">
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
                      viewMode="list"
                      onEdit={() => handleEditNote(note)}
                      onDelete={() => handleDeleteNote(note.id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
      </div>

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
    </Screen>
  );
};

export default NotesManager;
