import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckSquare, FileText, DollarSign, Flame, BookOpen, Compass, Search, PenTool } from 'lucide-react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Button } from '@astryxdesign/core/Button';
import { List, ListItem } from '@astryxdesign/core/List';
import { Badge } from '@astryxdesign/core/Badge';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Text } from '@astryxdesign/core/Text';
import useAppStore from '@/store/useAppStore';
import { searchCanvases } from '@/features/canvas';

/**
 * GlobalSearch — Ctrl+K / Cmd+K omnibar built with Astryx Dialog, TextInput & List
 */
const GlobalSearch = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchSeqRef = useRef(0);

  const { tasks, notes, expenses, habits, journalEntries, bucketList, setCurrentView } = useAppStore();

  const extractNoteText = (content) => {
    if (!content) return '';
    if (typeof content === 'string') return content;
    try {
      const blocks = Array.isArray(content) ? content : JSON.parse(content);
      return Array.isArray(blocks) ? blocks.map(b => b.content || '').join(' ') : '';
    } catch { return ''; }
  };

  const search = useCallback(async (q) => {
    const seq = ++searchSeqRef.current;
    if (!q.trim()) { setResults([]); return; }
    const lower = q.toLowerCase();
    const found = [];

    tasks.forEach(t => {
      if ((t.text || '').toLowerCase().includes(lower)) {
        found.push({ type: 'task', Icon: CheckSquare, label: t.text, sub: `${t.date}${t.isOverdue ? ' · Overdue' : ''}`, view: 'tasks', item: t });
      }
    });

    notes.forEach(n => {
      if ((n.title || '').toLowerCase().includes(lower) || extractNoteText(n.content).toLowerCase().includes(lower)) {
        found.push({ type: 'note', Icon: FileText, label: n.title || 'Untitled Note', sub: n.folder || 'Notes', view: 'notes', item: n });
      }
    });

    try {
      const canvases = await searchCanvases(q, 8);
      canvases.forEach((c) => {
        found.push({
          type: 'canvas',
          Icon: PenTool,
          label: c.title || 'Untitled Canvas',
          sub: c.snippet ? `LIFEDraw · ${c.snippet}` : 'LIFEDraw whiteboard',
          view: 'canvas',
          path: c.path,
          item: c
        });
      });
    } catch {}

    if (seq !== searchSeqRef.current) return;

    expenses.forEach(e => {
      if ((e.description || '').toLowerCase().includes(lower)) {
        found.push({ type: 'expense', Icon: DollarSign, label: e.description, sub: `${e.category} · ₹${e.amount}`, view: 'expenses', item: e });
      }
    });

    habits.forEach(h => {
      if ((h.name || '').toLowerCase().includes(lower)) {
        found.push({ type: 'habit', Icon: Flame, label: h.name, sub: h.description || 'Habit', view: 'habits', item: h });
      }
    });

    journalEntries.forEach(j => {
      if ((j.entry || '').toLowerCase().includes(lower) || (j.gratitude || '').toLowerCase().includes(lower)) {
        found.push({ type: 'journal', Icon: BookOpen, label: `Journal — ${j.date}`, sub: (j.entry || '').slice(0, 60), view: 'journal', item: j });
      }
    });

    bucketList.forEach(b => {
      if ((b.title || '').toLowerCase().includes(lower)) {
        found.push({ type: 'bucket', Icon: Compass, label: b.title, sub: `${b.category || ''} · ${b.status}`, view: 'bucket', item: b });
      }
    });

    setResults(found.slice(0, 20));
    setSelectedIndex(0);
  }, [tasks, notes, expenses, habits, journalEntries, bucketList]);

  useEffect(() => {
    if (!query.trim()) {
      searchSeqRef.current += 1;
      setResults([]);
      return;
    }
    search(query);
  }, [query, search]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const handleSelect = (result) => {
    if (onNavigate) onNavigate(result.path || result.view);
    else setCurrentView(result.view);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width={620}
      maxHeight="78vh"
      purpose="info"
    >
      <DialogHeader
        title="Command Search"
        subtitle="Jump to any task, note, expense, habit, or view"
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />

      <div className="space-y-4 pt-2">
        <TextInput
          label="Search workspace"
          isLabelHidden
          value={query}
          onChange={(val) => setQuery(val)}
          onKeyDown={handleKeyDown}
          placeholder="Search tasks, notes, expenses, habits..."
          startIcon={Search}
          hasAutoFocus
          hasClear
        />

        {results.length > 0 ? (
          <div className="max-h-80 overflow-y-auto">
            <List density="compact" hasDividers>
              {results.map((result, idx) => {
                const ResultIcon = result.Icon || Search;
                return (
                  <ListItem
                    key={`${result.type}-${result.item.id || idx}`}
                    label={result.label}
                    description={result.sub}
                    isSelected={idx === selectedIndex}
                    startContent={<ResultIcon size={16} className="text-[#225BFF]" />}
                    endContent={<Badge label={result.type} variant="blue" />}
                    onClick={() => handleSelect(result)}
                  />
                );
              })}
            </List>
          </div>
        ) : query.trim() ? (
          <EmptyState
            title={`No results for "${query}"`}
            description="Try a different keyword or jump directly using quick actions."
            icon={<Search size={24} />}
            isCompact
          />
        ) : (
          <div className="space-y-2.5">
            <Text type="supporting" color="secondary" weight="medium">
              Quick jump
            </Text>
            <div className="flex flex-wrap gap-2">
              {['tasks', 'notes', 'canvas', 'expenses', 'habits', 'journal'].map((view) => (
                <Button
                  key={view}
                  label={view.charAt(0).toUpperCase() + view.slice(1)}
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (onNavigate) onNavigate(view);
                    else setCurrentView(view);
                    onClose();
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
};

export default GlobalSearch;
