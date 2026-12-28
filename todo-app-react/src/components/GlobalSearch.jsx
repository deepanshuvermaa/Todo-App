import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckSquare, FileText, DollarSign, Flame, BookOpen, Compass, Search, PenTool } from 'lucide-react';
import useAppStore from '@/store/useAppStore';
import { searchCanvases } from '@/features/canvas';

const JUMPS = [
  { view: 'tasks', label: 'Tasks' },
  { view: 'notes', label: 'Notes' },
  { view: 'canvas', label: 'Canvas' },
  { view: 'expenses', label: 'Money' },
  { view: 'habits', label: 'Habits' },
  { view: 'journal', label: 'Journal' }
];

const GlobalSearch = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchSeqRef = useRef(0);
  const inputRef = useRef(null);
  const previousFocusRef = useRef(null);

  const { tasks, notes, expenses, habits, journalEntries, bucketList, setCurrentView } = useAppStore();

  const extractNoteText = (content) => {
    if (!content) return '';
    if (typeof content === 'string') return content;
    try {
      const blocks = Array.isArray(content) ? content : JSON.parse(content);
      return Array.isArray(blocks) ? blocks.map((b) => b.content || '').join(' ') : '';
    } catch {
      return '';
    }
  };

  const textOf = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(' ');
    if (typeof value === 'object') return Object.values(value).map(textOf).filter(Boolean).join(' ');
    return String(value);
  };

  const search = useCallback(async (q) => {
    const seq = ++searchSeqRef.current;
    if (!q.trim()) {
      setResults([]);
      return;
    }
    const lower = q.toLowerCase();
    const found = [];
    try {

    (tasks || []).forEach((t) => {
      if ((t.text || '').toLowerCase().includes(lower)) {
        found.push({ type: 'task', Icon: CheckSquare, label: t.text, sub: `${t.date}${t.isOverdue ? ' · Overdue' : ''}`, view: 'tasks', item: t });
      }
    });

    (notes || []).forEach((n) => {
      if ((n.title || '').toLowerCase().includes(lower) || extractNoteText(n.content).toLowerCase().includes(lower)) {
        found.push({ type: 'note', Icon: FileText, label: n.title || 'Untitled note', sub: n.folder || n.category || 'Notes', view: 'notes', item: n });
      }
    });

    try {
      const canvases = await searchCanvases(q, 8);
      canvases.forEach((c) => {
        found.push({
          type: 'canvas',
          Icon: PenTool,
          label: c.title || 'Untitled canvas',
          sub: c.snippet ? `Canvas · ${c.snippet}` : 'Canvas',
          view: 'canvas',
          path: c.path,
          item: c
        });
      });
    } catch { /* ignore */ }

    if (seq !== searchSeqRef.current) return;

    (expenses || []).forEach((e) => {
      if ((e.description || '').toLowerCase().includes(lower)) {
        found.push({ type: 'expense', Icon: DollarSign, label: e.description, sub: `${e.category} · ₹${e.amount}`, view: 'expenses', item: e });
      }
    });

    (habits || []).forEach((h) => {
      if ((h.name || '').toLowerCase().includes(lower)) {
        found.push({ type: 'habit', Icon: Flame, label: h.name, sub: h.description || 'Habit', view: 'habits', item: h });
      }
    });

    (journalEntries || []).forEach((j) => {
      const journalText = `${textOf(j.entry)} ${textOf(j.content)} ${textOf(j.gratitude)}`.toLowerCase();
      if (journalText.includes(lower)) {
        found.push({ type: 'journal', Icon: BookOpen, label: `Journal · ${j.date}`, sub: textOf(j.content || j.entry).slice(0, 60), view: 'journal', item: j });
      }
    });

    (bucketList || []).forEach((b) => {
      if ((b.title || '').toLowerCase().includes(lower)) {
        found.push({ type: 'bucket', Icon: Compass, label: b.title, sub: `${b.category || ''} · ${b.status}`, view: 'bucket', item: b });
      }
    });
    } catch { /* ignore */ }

    if (seq !== searchSeqRef.current) return;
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
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    setQuery('');
    setResults([]);
    setSelectedIndex(0);
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(id);
      const previous = previousFocusRef.current;
      if (previous && typeof previous.focus === 'function') previous.focus();
    };
  }, [isOpen]);

  const handleSelect = (result) => {
    if (onNavigate) onNavigate(result.path || result.view);
    else setCurrentView(result.view);
    onClose();
  };

  const jumpTo = (view) => {
    if (onNavigate) onNavigate(view);
    else setCurrentView(view);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="life-search-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="life-search-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Search workspace"
      >
        <div className="life-search-head">
          <Search size={16} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search the workspace"
            aria-label="Search workspace"
            autoComplete="off"
          />
          <button type="button" className="life-text-btn" onClick={onClose}>
            Esc
          </button>
        </div>

        {results.length > 0 ? (
          <ul className="life-search-results">
            {results.map((result, idx) => {
              const ResultIcon = result.Icon || Search;
              return (
                <li key={`${result.type}-${result.item.id || idx}`}>
                  <button
                    type="button"
                    className={`life-search-row${idx === selectedIndex ? ' is-active' : ''}`}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => handleSelect(result)}
                  >
                    <ResultIcon size={15} aria-hidden="true" />
                    <span className="life-search-copy">
                      <strong>{result.label}</strong>
                      {result.sub ? <em>{result.sub}</em> : null}
                    </span>
                    <span className="life-search-type">{result.type}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : query.trim() ? (
          <p className="life-quiet life-search-empty">Nothing matches “{query}”. Try a shorter word, or jump to a screen.</p>
        ) : (
          <div className="life-search-jumps">
            <p className="life-quiet">Jump to</p>
            <div className="life-note-row">
              {JUMPS.map((item) => (
                <button key={item.view} type="button" className="life-text-btn" onClick={() => jumpTo(item.view)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GlobalSearch;
