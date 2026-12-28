import React, { useState, useMemo } from 'react';
import Screen, { ScreenAction, ScreenChips, ScreenSearch } from '@/components/Screen';
import useAppStore from '@/store/useAppStore';
import BucketListForm from './BucketListForm';
import BucketListCard from './BucketListCard';
import VisionBoard from './VisionBoard';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';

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
        case 'priority': {
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
        }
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
    <Screen
      title="Bucket list"
      meta="Long-term milestones and plans"
      actions={
        activeTab === 'list' ? (
          <ScreenAction
            label="New item"
            primary
            onClick={() => {
              setEditingItem(null);
              setShowForm(true);
            }}
          />
        ) : null
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      <ScreenChips
        items={[
          { id: 'list', label: 'List' },
          { id: 'vision', label: 'Vision board' }
        ]}
        value={activeTab}
        onChange={setActiveTab}
        label="Bucket views"
      />

      {/* Bespoke Horizon Progress Strip + Pill Filters */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          <p className="life-quiet">
            {stats.total === 0
              ? 'No items yet'
              : `${stats.completed} of ${stats.total} done · ${stats.inProgress} in progress · ${stats.avgProgress}%`}
          </p>
          <div className="life-toolbar">
            <ScreenSearch
              label="Search"
              placeholder="Search"
              value={searchTerm}
              onChange={setSearchTerm}
            />
            <select
              className="life-select"
              aria-label="Category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
            <select
              className="life-select"
              aria-label="Status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">Any status</option>
              <option value="in-progress">In progress</option>
              <option value="not-started">Planned</option>
              <option value="completed">Done</option>
            </select>
            <select
              className="life-select"
              aria-label="Sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="priority">Priority</option>
              <option value="deadline">Target date</option>
              <option value="progress">Progress</option>
            </select>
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
      <div>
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
            <div className="col-span-full">
              <p className="life-quiet">
                {searchTerm || filterCategory !== 'all' || filterStatus !== 'all'
                  ? 'No items match these filters.'
                  : 'Nothing on the bucket list yet. Add a place, a skill, or a trip.'}
              </p>
              {!searchTerm && filterCategory === 'all' && filterStatus === 'all' && (
                <button type="button" className="life-text-btn" onClick={() => setShowForm(true)}>
                  Add an item
                </button>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Motivational Quote */}
      {stats.completed > 0 && (
        <p className="life-quiet">
          {stats.completed} completed.
        </p>
      )}
        </>
      ) : (
        <VisionBoard />
      )}
    </Screen>
  );
};

export default BucketList;