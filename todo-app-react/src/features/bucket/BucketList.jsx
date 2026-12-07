import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import BucketListForm from './BucketListForm';
import BucketListCard from './BucketListCard';
import VisionBoard from './VisionBoard';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus } from 'lucide-react';

const BucketList = () => {
  const { bucketList, addBucketItem, updateBucketItem, deleteBucketItem } = useAppStore();
  const [activeTab, setActiveTab] = useState('list'); // 'list' or 'vision'
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('priority'); // priority, deadline, progress
  const [confirmState, setConfirmState] = useState(null);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    let items = [...bucketList];

    // Category filter
    if (filterCategory !== 'all') {
      items = items.filter(item => item.category === filterCategory);
    }

    // Status filter
    if (filterStatus !== 'all') {
      items = items.filter(item => item.status === filterStatus);
    }

    // Search filter
    if (searchTerm) {
      items = items.filter(item => 
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.steps?.some(step => step.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Sort
    items.sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
        case 'deadline':
          if (!a.deadline && !b.deadline) return 0;
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;
          return new Date(a.deadline) - new Date(b.deadline);
        case 'progress':
          return (b.progress || 0) - (a.progress || 0);
        default:
          return 0;
      }
    });

    return items;
  }, [bucketList, filterCategory, filterStatus, searchTerm, sortBy]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = bucketList.length;
    const completed = bucketList.filter(item => item.status === 'completed').length;
    const inProgress = bucketList.filter(item => item.status === 'in-progress').length;
    const notStarted = bucketList.filter(item => item.status === 'not-started').length;

    const categoryCounts = {};
    bucketList.forEach(item => {
      categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
    });

    const avgProgress = bucketList.length > 0
      ? Math.round(bucketList.reduce((sum, item) => sum + (item.progress || 0), 0) / bucketList.length)
      : 0;

    const upcomingDeadlines = bucketList.filter(item => {
      if (!item.deadline || item.status === 'completed') return false;
      const daysUntil = Math.ceil((new Date(item.deadline) - new Date()) / (1000 * 60 * 60 * 24));
      return daysUntil <= 30 && daysUntil > 0;
    }).length;

    return {
      total,
      completed,
      inProgress,
      notStarted,
      categoryCounts,
      avgProgress,
      upcomingDeadlines,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  }, [bucketList]);

  const handleSaveItem = async (itemData) => {
    if (editingItem) {
      await updateBucketItem(editingItem.id, itemData);
      setEditingItem(null);
    } else {
      await addBucketItem(itemData);
    }
    setShowForm(false);
  };

  const handleDeleteItem = (id) => {
    setConfirmState({
      message: 'Delete this dream?',
      detail: 'This bucket list item and all its progress will be permanently deleted.',
      confirmLabel: 'Delete Dream',
      danger: true,
      onConfirm: () => deleteBucketItem(id),
    });
  };

  const handleUpdateProgress = async (id, progress) => {
    const item = bucketList.find(i => i.id === id);
    if (!item) return;

    const updates = { progress };
    
    // Auto-update status based on progress
    if (progress === 0) {
      updates.status = 'not-started';
    } else if (progress === 100) {
      updates.status = 'completed';
      updates.completedDate = new Date().toISOString();
    } else {
      updates.status = 'in-progress';
    }

    await updateBucketItem(id, updates);
  };

  const categories = [
    { value: 'travel', label: 'Travel' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'career', label: 'Career' },
    { value: 'education', label: 'Education' },
    { value: 'fitness', label: 'Fitness' },
    { value: 'creative', label: 'Creative' },
    { value: 'financial', label: 'Financial' },
    { value: 'personal', label: 'Personal' },
    { value: 'other', label: 'Other' }
  ];

  return (
    <div className="bucket-list max-w-[1440px] mx-auto space-y-6 pb-10">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Life Horizons
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Long-term milestones, travel chapters, and visual aspirations
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-white/[0.08] rounded-xl p-1 inline-flex shadow-xs">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition ${
                activeTab === 'list'
                  ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B] shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              Horizons
            </button>
            <button
              onClick={() => setActiveTab('vision')}
              className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition ${
                activeTab === 'vision'
                  ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B] shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              Vision Board
            </button>
          </div>

          {activeTab === 'list' && (
            <button
              onClick={() => {
                setEditingItem(null);
                setShowForm(true);
              }}
              className="btn-primary inline-flex items-center gap-1.5"
            >
              <Plus size={15} />
              <span>New Horizon</span>
            </button>
          )}
        </div>
      </div>

      {/* Bespoke Horizon Progress Strip + Pill Filters (Zero 4-Box Grid) */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          <div className="life-panel p-5 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="font-editorial italic text-2xl sm:text-3xl text-zinc-900 dark:text-white leading-snug">
                  {stats.total === 0
                    ? 'Chart the chapters you refuse to leave unwritten.'
                    : `${stats.completed} of ${stats.total} horizons realized`}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  <span>{stats.inProgress} in motion</span>
                  <span>·</span>
                  <span>{stats.avgProgress}% cumulative progress</span>
                  {stats.upcomingDeadlines > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#EA580C] font-semibold">
                        {stats.upcomingDeadlines} target within 30d
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-48 sm:w-56">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Search horizons..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-[#FAF9F5] dark:bg-[#16161B] text-zinc-900 dark:text-white focus:outline-none focus:border-zinc-400"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161B] text-zinc-800 dark:text-zinc-200"
                >
                  <option value="priority">Priority</option>
                  <option value="deadline">Target Date</option>
                  <option value="progress">Progress</option>
                </select>
              </div>
            </div>

            <div className="h-1.5 w-full bg-zinc-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#EA580C] rounded-full transition-all duration-500"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>

            {/* Category & Status Horizontal Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                <button
                  onClick={() => setFilterCategory('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 transition ${
                    filterCategory === 'all'
                      ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                      : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  All Chapters
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setFilterCategory(cat.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 transition ${
                      filterCategory === cat.value
                        ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                        : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#18181D] p-0.5 rounded-lg text-[11px] font-medium">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'in-progress', label: 'In Motion' },
                  { id: 'not-started', label: 'Planned' },
                  { id: 'completed', label: 'Realized' }
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setFilterStatus(s.id)}
                    className={`px-2 py-1 rounded-md transition ${
                      filterStatus === s.id
                        ? 'bg-white dark:bg-[#121216] text-zinc-900 dark:text-white shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'list' ? (
        <>
          {/* Add/Edit Form */}
          <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            <BucketListForm
              item={editingItem}
              onSave={handleSaveItem}
              onCancel={() => {
                setShowForm(false);
                setEditingItem(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bucket List Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filteredItems.length > 0 ? (
            filteredItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
              >
                <BucketListCard
                  item={item}
                  onEdit={() => {
                    setEditingItem(item);
                    setShowForm(true);
                  }}
                  onDelete={() => handleDeleteItem(item.id)}
                  onUpdateProgress={(progress) => handleUpdateProgress(item.id, progress)}
                />
              </motion.div>
            ))
          ) : (
            <div className="col-span-full text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <p className="text-lg text-gray-500">
                {searchTerm || filterCategory !== 'all' || filterStatus !== 'all'
                  ? 'No items found matching your filters'
                  : 'Your bucket list is empty'}
              </p>
              {!searchTerm && filterCategory === 'all' && filterStatus === 'all' && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 text-blue-600 hover:text-blue-700"
                >
                  Add your first dream →
                </button>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Motivational Quote */}
      {stats.completed > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 p-6 bg-blue-600 rounded-lg text-white text-center"
        >
          <p className="text-lg font-medium mb-2">
            You have completed {stats.completed} dream{stats.completed !== 1 ? 's' : ''}.
          </p>
          <p className="text-sm opacity-90">
            "The only impossible journey is the one you never begin." - Tony Robbins
          </p>
        </motion.div>
      )}
        </>
      ) : (
        <VisionBoard />
      )}
    </div>
  );
};

export default BucketList;