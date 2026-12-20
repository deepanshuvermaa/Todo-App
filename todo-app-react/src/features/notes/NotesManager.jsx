import React, { useState, useMemo } from 'react';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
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
    <div className="notes-manager max-w-[1440px] mx-auto flex flex-col md:flex-row min-h-[calc(100vh-9rem)] md:h-[calc(100vh-7.5rem)] life-panel md:overflow-hidden">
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
      <div className="flex-1 flex flex-col min-w-0 md:min-h-0">
        <div
          className="border-b border-black/[0.08] dark:border-white/[0.08] p-3 sm:p-4 space-y-2.5 sm:space-y-3"
          style={{ backgroundColor: 'var(--color-background-surface)' }}
        >
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2.5 sm:gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className="md:hidden pt-0.5 shrink-0">
                <IconButton
                  label="Open folders"
                  icon={<Menu size={16} />}
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSidebar(true)}
                />
              </div>
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Heading level={3} weight="bold">{viewTitle}</Heading>
                  {selectedTag && (
                    <Text type="supporting" color="accent">#{selectedTag}</Text>
                  )}
                </div>
                <div className="overflow-x-auto max-w-full scrollbar-hide touch-pan-x">
                  <TabList value={activeView} onChange={(val) => setActiveView(val)} size="sm">
                    <Tab value="all" label={`Documents (${activeNotes.length})`} />
                    <Tab value="pinned" label={`Pinned (${pinnedNotes.length})`} />
                    <Tab value="archive" label={`Archive (${archivedNotes.length})`} />
                    <Tab value="trash" label={`Trash (${trashedNotes.length})`} />
                  </TabList>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
              <SegmentedControl
                label="Layout mode"
                value={viewMode}
                size="sm"
                onChange={(val) => setViewMode(val)}
              >
                <SegmentedControlItem value="grid" label="Grid" icon={<LayoutGrid size={16} />} />
                <SegmentedControlItem value="list" label="List" icon={<List size={16} />} />
              </SegmentedControl>

              <div className="flex-1 sm:flex-none sm:w-40 min-w-[120px]">
                <Selector
                  label="Sort notes"
                  isLabelHidden
                  value={sortBy}
                  onChange={(val) => setSortBy(val || 'updated')}
                  size="sm"
                  options={[
                    { value: 'updated', label: 'Last Modified' },
                    { value: 'created', label: 'Date Created' },
                    { value: 'title', label: 'Title' }
                  ]}
                />
              </div>

              <Button
                label="New Note"
                icon={<Plus size={16} />}
                variant="primary"
                size="sm"
                onClick={handleCreateNote}
              />
            </div>
          </div>

          <TextInput
            label="Search notes"
            isLabelHidden
            placeholder="Search notes, code blocks, tags..."
            value={searchQuery}
            onChange={(val) => setSearchQuery(val)}
            startIcon={Search}
            size="sm"
            hasClear
          />

          <div className="hidden sm:flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
            <Button label="Blank Document" icon={<FileText size={16} />} variant="secondary" size="sm" onClick={handleCreateNote} />
            <Button
              label="Meeting Notes"
              icon={<Calendar size={16} />}
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedNote({
                  title: 'Meeting Notes',
                  folder: 'Work',
                  content: '## Agenda\n- [ ] Key decisions\n- [ ] Action items\n\n## Summary\n',
                  tags: ['meeting']
                });
                setShowEditor(true);
              }}
            />
            <Button
              label="Code Architecture"
              icon={<Code2 size={16} />}
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedNote({
                  title: 'System Design',
                  folder: 'Ideas',
                  content: '## Overview\n\n```ts\n// Core flow\n```\n',
                  tags: ['architecture']
                });
                setShowEditor(true);
              }}
            />
            <Button
              label="All Folders"
              icon={<FolderOpen size={16} />}
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedFolder('all');
                setActiveView('all');
              }}
            />
          </div>
        </div>

        {/* Notes Feed */}
        <div className="flex-1 md:overflow-y-auto p-3 sm:p-4">
          {filteredNotes.length === 0 ? (
            <EmptyState
              title={activeView === 'trash' ? 'Trash is empty' : 'No notes found'}
              description={activeView === 'trash' ? 'Deleted notes appear here.' : 'Click New Note to start writing.'}
              icon={<FileText size={24} />}
              actions={
                activeView !== 'trash' ? (
                  <Button label="New Note" icon={<Plus size={16} />} variant="primary" size="sm" onClick={handleCreateNote} />
                ) : null
              }
            />
          ) : activeView === 'trash' ? (
            <div className="space-y-3">
              {filteredNotes.map((note) => (
                <Card key={note.id} elevation="low" padding={4}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <Heading level={5} weight="semibold">
                        {note.title || 'Untitled Note'}
                      </Heading>
                      <Text type="supporting" color="secondary" maxLines={1}>
                        {getNoteSearchText(note)}
                      </Text>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button label="Restore" icon={<RotateCcw size={16} />} variant="primary" size="sm" onClick={() => restoreFromTrash(note.id)} />
                      <Button label="Delete Forever" icon={<Trash2 size={16} />} variant="destructive" size="sm" onClick={() => permanentlyDelete(note.id)} />
                    </div>
                  </div>
                </Card>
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
