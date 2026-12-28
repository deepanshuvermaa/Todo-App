import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import useAppStore from '@/store/useAppStore';
import Screen from '@/components/Screen';

// Helpers
const toSundayDate = (date = new Date()) => {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split('T')[0];
};

const addWeeks = (dateStr, n) => {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n * 7);
  return d.toISOString().split('T')[0];
};

const addDays = (dateStr, n) => {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return {
    dayNum: d.getDate(),
    monthShort: d.toLocaleDateString('en-US', { month: 'short' })
  };
};

const formatDisplay = (dateStr) => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const TODAY_SUNDAY = toSundayDate();
const makeId = () => Math.random().toString(36).slice(2, 9);

const emptySession = () => ({
  monthlyGoal: '',
  magicHabits: '',
  completedAt: null,
  wins: ['', '', ''],
  lessons: ['', '', ''],
  stars: ['', '', ''],
  work: '',
  personal: '',
  wealth: '',
  relationships: '',
  monday: [{ id: makeId(), text: '', done: false }],
  tuesday: [{ id: makeId(), text: '', done: false }],
  wednesday: [{ id: makeId(), text: '', done: false }],
  thursday: [{ id: makeId(), text: '', done: false }],
  fyf: '',
  updatedAt: new Date().toISOString()
});

const buildStreakData = (rituals) => {
  const now = new Date();
  const history = [];
  for (let i = 25; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - d.getDay() - i * 7);
    const key = d.toISOString().split('T')[0];
    if (key > TODAY_SUNDAY) continue;
    history.push({ date: key, completed: !!rituals[key]?.completedAt });
  }

  let streak = 0;
  const past = history.filter((h) => h.date < TODAY_SUNDAY);
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i].completed) streak++;
    else break;
  }
  const missed = past.filter((h) => !h.completed).length;
  const total = past.filter((h) => h.completed).length;
  const rate = past.length > 0 ? Math.round((total / past.length) * 100) : 0;
  return { streak, missed, total, rate, history };
};

const Modal = ({ open, title, icon, onClose, onSave, children }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="life-dialog"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.96, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.96, y: 16 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="life-dialog-panel"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="life-block-head">
            <div className="flex items-center gap-2.5">
              {icon}
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="life-text-btn"
              aria-label="Close"
            >
              Close
            </button>
          </div>
          <div>{children}</div>
          <div className="life-form-actions">
            <button
              type="button"
              onClick={onClose}
              className="lw-btn lw-btn-secondary lw-btn-small"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              className="lw-btn lw-btn-primary lw-btn-small"
            >
              Save
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const BulletEditor = ({ items, onChange, placeholder, dotColor }) => {
  const add = () => onChange([...items, '']);
  const update = (i, val) => {
    const a = [...items];
    a[i] = val;
    onChange(a);
  };
  const remove = (i) => onChange(items.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2.5">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`} />
          <input
            autoFocus={i === items.length - 1 && item === ''}
            className="life-field"
            placeholder={placeholder}
            value={item}
            onChange={(e) => update(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
              if (e.key === 'Backspace' && item === '' && items.length > 1) {
                e.preventDefault();
                remove(i);
              }
            }}
          />
          {items.length > 1 && (
            <button
              type="button"
              onClick={() => remove(i)}
              className="life-text-btn"
            >
              Remove
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="life-text-btn"
      >
        Add another
      </button>
    </div>
  );
};

const TaskEditor = ({ tasks, onChange }) => {
  const add = () => onChange([...tasks, { id: makeId(), text: '', done: false }]);
  const update = (id, patch) => onChange(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const remove = (id) => {
    if (tasks.length > 1) onChange(tasks.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-2.5">
      {tasks.map((task, i) => (
        <div key={task.id} className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => update(task.id, { done: !task.done })}
            className={`life-check${task.done ? ' is-on' : ''}`}
            aria-pressed={task.done}
          >
            {task.done && <Check className="w-3 h-3" strokeWidth={3} />}
          </button>
          <input
            autoFocus={i === tasks.length - 1 && task.text === ''}
            className={`life-field${task.done ? ' line-through' : ''}`}
            placeholder={`Task ${i + 1}...`}
            value={task.text}
            onChange={(e) => update(task.id, { text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
              if (e.key === 'Backspace' && task.text === '' && tasks.length > 1) {
                e.preventDefault();
                remove(task.id);
              }
            }}
          />
          <button
            type="button"
            onClick={() => remove(task.id)}
            className="life-text-btn"
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="life-text-btn"
      >
        Add task
      </button>
    </div>
  );
};

const SundayRitual = () => {
  const { sundayRituals, saveSundayRitual } = useAppStore();
  const [currentSunday, setCurrentSunday] = useState(TODAY_SUNDAY);
  const [modal, setModal] = useState(null);

  const session = useMemo(
    () => ({ ...emptySession(), ...(sundayRituals[currentSunday] || {}) }),
    [sundayRituals, currentSunday]
  );

  const { streak, missed, total, rate, history } = useMemo(
    () => buildStreakData(sundayRituals),
    [sundayRituals]
  );

  const isCurrentWeek = currentSunday === TODAY_SUNDAY;
  const isFuture = currentSunday > TODAY_SUNDAY;

  const save = useCallback(
    async (patch) => {
      await saveSundayRitual(currentSunday, { ...session, ...patch, updatedAt: new Date().toISOString() });
    },
    [saveSundayRitual, currentSunday, session]
  );

  const markComplete = async () => {
    await save({ completedAt: session.completedAt ? null : new Date().toISOString() });
  };

  const handleMetaBlur = (field, value) => save({ [field]: value });

  const toggleDayTask = async (dayKey, taskId) => {
    if (isFuture) return;
    const updated = session[dayKey].map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
    await save({ [dayKey]: updated });
  };

  const openModal = (type) => {
    const draftMap = {
      wins: session.wins,
      lessons: session.lessons,
      stars: session.stars,
      work: session.work,
      personal: session.personal,
      wealth: session.wealth,
      relationships: session.relationships,
      monday: session.monday,
      tuesday: session.tuesday,
      wednesday: session.wednesday,
      thursday: session.thursday,
      fyf: session.fyf
    };
    setModal({ type, draft: draftMap[type] });
  };

  const closeModal = () => setModal(null);

  const saveModal = async () => {
    if (!modal) return;
    await save({ [modal.type]: modal.draft });
    closeModal();
  };

  const updateDraft = (val) => setModal((m) => ({ ...m, draft: val }));

  const hasText = (s) => s && s.trim().length > 0;

  const modalConfig = {
    wins: { icon: null, title: 'Wins', hint: 'Your biggest wins this past week. Press Enter for another.' },
    lessons: { icon: null, title: 'Lessons', hint: 'What did you learn? What needs adjustment?' },
    stars: { icon: null, title: 'Looking forward to', hint: 'What are you genuinely looking forward to?' },
    work: { icon: null, title: 'Work', hint: 'Your key professional priorities for this week.' },
    personal: { icon: null, title: 'Personal', hint: 'Health, habits, and personal growth priorities.' },
    wealth: { icon: null, title: 'Money', hint: 'Financial targets, savings, or budget discipline.' },
    relationships: { icon: null, title: 'People', hint: 'Intentional time for family, friends, and collaborators.' },
    monday: { icon: null, title: 'Monday', hint: 'Define the concrete tasks for Monday.' },
    tuesday: { icon: null, title: 'Tuesday', hint: 'Define the concrete tasks for Tuesday.' },
    wednesday: { icon: null, title: 'Wednesday', hint: 'Define the concrete tasks for Wednesday.' },
    thursday: { icon: null, title: 'Thursday', hint: 'Define the concrete tasks for Thursday.' },
    fyf: { icon: null, title: 'End of week', hint: 'Measurable deliverables to close out the week.' }
  };

  const isBulletType = (t) => ['wins', 'lessons', 'stars'].includes(t);
  const isTaskType = (t) => ['monday', 'tuesday', 'wednesday', 'thursday'].includes(t);
  const isTextType = (t) => ['work', 'personal', 'wealth', 'relationships', 'fyf'].includes(t);

  const weekNav = (dir) => {
    const next = addWeeks(currentSunday, dir);
    if (next > TODAY_SUNDAY) return;
    setCurrentSunday(next);
  };

  const executionDays = [
    { key: 'monday', short: 'Mon', offset: 1 },
    { key: 'tuesday', short: 'Tue', offset: 2 },
    { key: 'wednesday', short: 'Wed', offset: 3 },
    { key: 'thursday', short: 'Thu', offset: 4 }
  ];

  return (
    <Screen
      title="Week in review"
      meta={`Week of ${formatDisplay(currentSunday)} · ${streak}w streak · ${total} done · ${rate}%`}
      actions={
        <div className="life-toolbar">
            <button type="button" className="life-text-btn" onClick={() => weekNav(-1)} title="Previous week">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="life-quiet">{formatDisplay(currentSunday)}</span>
            <button
              type="button"
              className="life-text-btn"
              onClick={() => weekNav(1)}
              disabled={isCurrentWeek}
              title="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {session.completedAt ? (
              <button type="button" className="life-text-btn" onClick={() => isCurrentWeek && markComplete()}>
                Reviewed
              </button>
            ) : (
              isCurrentWeek && (
                <button type="button" className="lw-btn lw-btn-primary lw-btn-small" onClick={markComplete}>
                  Mark reviewed
                </button>
              )
            )}
        </div>
      }
    >

      <section className="life-section">
        <h2>Month</h2>
        <input
          className="life-field"
          defaultValue={session.monthlyGoal}
          key={currentSunday + '-mg'}
          onBlur={(e) => handleMetaBlur('monthlyGoal', e.target.value)}
          disabled={isFuture}
          placeholder="Monthly goal"
        />
        <input
          className="life-field"
          defaultValue={session.magicHabits}
          key={currentSunday + '-mh'}
          onBlur={(e) => handleMetaBlur('magicHabits', e.target.value)}
          disabled={isFuture}
          placeholder="Habits for this month"
        />
      </section>

      <section className="life-section">
        <div className="life-block-head">
          <h2>Review</h2>
          <span className="life-quiet">Write the week down before planning the next one</span>
        </div>
        {[
          { key: 'wins', label: 'Wins', empty: 'Nothing written yet.' },
          { key: 'lessons', label: 'Lessons', empty: 'Nothing written yet.' },
          { key: 'stars', label: 'Looking forward to', empty: 'Nothing written yet.' }
        ].map(({ key, label, empty }) => {
          const items = (session[key] || []).filter((item) => item.trim());
          return (
            <button
              key={key}
              type="button"
              className="life-plain-block"
              onClick={() => !isFuture && openModal(key)}
            >
              <div className="life-plain-row">
                <strong>{label}</strong>
                <span className="meta">{isFuture ? 'Locked' : `${items.length} · Edit`}</span>
              </div>
              {items.length > 0 ? (
                items.map((item, index) => (
                  <p key={index} className="life-quiet">{item}</p>
                ))
              ) : (
                <p className="life-quiet">{empty}</p>
              )}
            </button>
          );
        })}
      </section>

      <section className="life-section">
        <div className="life-block-head">
          <h2>This week</h2>
          <span className="life-quiet">Check a task, or open a day to edit</span>
        </div>
        {executionDays.map(({ key, short, offset }) => {
          const tasks = (session[key] || []).filter((t) => t.text.trim());
          const doneCount = tasks.filter((t) => t.done).length;
          const { dayNum } = addDays(currentSunday, offset);

          return (
            <div key={key} className="life-week-day">
              <button
                type="button"
                className="life-week-spine"
                onClick={() => !isFuture && openModal(key)}
              >
                <span>{short}</span>
                <strong>{dayNum}</strong>
                {tasks.length > 0 && <span>{doneCount}/{tasks.length}</span>}
              </button>
              <div>
                {tasks.length > 0 ? (
                  tasks.map((t) => (
                    <div key={t.id} className="life-plain-row">
                      <button
                        type="button"
                        className={`life-check${t.done ? ' is-on' : ''}`}
                        aria-pressed={t.done}
                        onClick={() => toggleDayTask(key, t.id)}
                      >
                        {t.done ? <Check className="w-3 h-3" strokeWidth={3} /> : null}
                      </button>
                      <button
                        type="button"
                        className="life-plain-row"
                        onClick={() => !isFuture && openModal(key)}
                      >
                        <span className={t.done ? 'line-through' : ''}>{t.text}</span>
                      </button>
                    </div>
                  ))
                ) : (
                  <button
                    type="button"
                    className="life-text-btn"
                    onClick={() => !isFuture && openModal(key)}
                  >
                    Plan {key}
                  </button>
                )}
              </div>
              {!isFuture && (
                <button type="button" className="life-text-btn" onClick={() => openModal(key)}>
                  Edit
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          className="life-plain-block"
          onClick={() => !isFuture && openModal('fyf')}
        >
          <div className="life-plain-row">
            <strong>End of week</strong>
            <span className="meta">{isFuture ? 'Locked' : 'Edit'}</span>
          </div>
          <p className="life-quiet">{hasText(session.fyf) ? session.fyf : 'No targets yet.'}</p>
        </button>
      </section>

      <section className="life-section">
        <h2>Focus</h2>
        {[
          { key: 'work', label: 'Work', empty: 'No work focus yet.' },
          { key: 'personal', label: 'Personal', empty: 'No personal focus yet.' },
          { key: 'wealth', label: 'Money', empty: 'No money focus yet.' },
          { key: 'relationships', label: 'People', empty: 'No people focus yet.' }
        ].map(({ key, label, empty }) => (
          <button
            key={key}
            type="button"
            className="life-plain-block"
            onClick={() => !isFuture && openModal(key)}
          >
            <div className="life-plain-row">
              <strong>{label}</strong>
              <span className="meta">{isFuture ? 'Locked' : 'Edit'}</span>
            </div>
            <p className="life-quiet">{hasText(session[key]) ? session[key] : empty}</p>
          </button>
        ))}
      </section>

      <section className="life-section">
        <div className="life-block-head">
          <h2>History</h2>
          <span className="life-quiet">{total} reviewed · {missed} missed</span>
        </div>
        <div className="life-chips">
          {history.map((h) => {
            const isSelected = h.date === currentSunday;
            return (
              <button
                key={h.date}
                type="button"
                className={`life-chip${isSelected ? ' is-active' : ''}${h.completed ? ' is-done' : ''}`}
                onClick={() => setCurrentSunday(h.date)}
                title={`${formatDisplay(h.date)}${h.completed ? ' — Reviewed' : ' — Missed'}`}
              >
                {new Date(h.date + 'T12:00:00').getDate()}
              </button>
            );
          })}
        </div>
      </section>

      {/* Edit Modal */}
      {modal && (
        <Modal
          open={!!modal}
          icon={modalConfig[modal.type]?.icon}
          title={modalConfig[modal.type]?.title}
          onClose={closeModal}
          onSave={saveModal}
        >
          <p className="life-quiet">
            {modalConfig[modal.type]?.hint}
          </p>

          {isBulletType(modal.type) && (
            <BulletEditor
              items={modal.draft}
              onChange={updateDraft}
              placeholder={
                modal.type === 'wins'
                  ? 'Add a win...'
                  : modal.type === 'lessons'
                  ? 'Add a lesson...'
                  : 'Add something you are excited for...'
              }
              dotColor="bg-current"
            />
          )}

          {isTaskType(modal.type) && (
            <TaskEditor tasks={modal.draft} onChange={updateDraft} />
          )}

          {isTextType(modal.type) && (
            <textarea
              autoFocus
              className="life-write"
              placeholder="Write clearly and concisely..."
              value={modal.draft}
              onChange={(e) => updateDraft(e.target.value)}
            />
          )}
        </Modal>
      )}
    </Screen>
  );
};

export default SundayRitual;
