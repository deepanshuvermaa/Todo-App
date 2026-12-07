import React, { useState, useMemo, useRef } from 'react';
import useAppStore from '@/store/useAppStore';
import ExpenseForm from './ExpenseForm';
import ExpenseList from './ExpenseList';
import BudgetManager from './BudgetManager';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateStr } from '@/utils/dateUtils';
import { Plus, Camera, Search, X } from 'lucide-react';

const ALLOCATION_COLORS = {
  'Food & Dining': '#EA580C',
  Food: '#EA580C',
  Transportation: '#0EA5E9',
  Transport: '#0EA5E9',
  Shopping: '#F59E0B',
  Entertainment: '#E11D48',
  'Bills & Utilities': '#6366F1',
  Bills: '#6366F1',
  Healthcare: '#10B981',
  Health: '#10B981',
  Education: '#8B5CF6',
  Travel: '#14B8A6',
  'Personal Care': '#EC4899',
  Other: '#71717A'
};

const ExpenseManager = () => {
  const { expenses, addExpense, updateExpense, deleteExpense } = useAppStore();
  const [selectedMonth, setSelectedMonth] = useState(() => getLocalDateStr().slice(0, 7));
  const [confirmState, setConfirmState] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [filterMode, setFilterMode] = useState('month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const formRef = useRef(null);

  const categories = [
    'Food & Dining',
    'Transportation',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Education',
    'Travel',
    'Personal Care',
    'Other'
  ];

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      if (filterMode === 'month') {
        if (selectedMonth !== 'all' && !(expense.date || '').startsWith(selectedMonth)) return false;
      } else {
        if (dateFrom && expense.date < dateFrom) return false;
        if (dateTo && expense.date > dateTo) return false;
      }
      if (selectedCategory !== 'all' && expense.category !== selectedCategory) return false;
      if (searchQuery && !(expense.description || '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [expenses, selectedMonth, selectedCategory, searchQuery, filterMode, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const total = filteredExpenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
    const byCategory = filteredExpenses.reduce((acc, exp) => {
      const cat = exp.category || 'Other';
      acc[cat] = (acc[cat] || 0) + (Number(exp.amount) || 0);
      return acc;
    }, {});

    let daysInPeriod = 30;
    if (selectedMonth && selectedMonth !== 'all') {
      const [year, month] = selectedMonth.split('-').map(Number);
      if (year && month) daysInPeriod = new Date(year, month, 0).getDate();
    }
    const dailyAverage = daysInPeriod > 0 ? total / daysInPeriod : 0;
    const rankedCategories = Object.entries(byCategory).sort(([, a], [, b]) => b - a);

    return {
      total,
      count: filteredExpenses.length,
      byCategory,
      rankedCategories,
      dailyAverage,
      largestExpense: filteredExpenses.reduce((max, exp) => Math.max(max, Number(exp.amount) || 0), 0)
    };
  }, [filteredExpenses, selectedMonth]);

  const handleAddExpense = async (expenseData) => {
    await addExpense(expenseData);
    setShowAddForm(false);
  };

  const handleBatchAddExpenses = async (items) => {
    for (const item of items) {
      await addExpense(item);
    }
    setShowAddForm(false);
  };

  const handleEditExpense = async (id, updates) => {
    await updateExpense(id, updates);
    setEditingExpense(null);
  };

  const handleDeleteExpense = (id) => {
    setConfirmState({
      message: 'Delete this expense?',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => deleteExpense(id)
    });
  };

  const periodLabel = useMemo(() => {
    if (filterMode === 'range') return 'selected range';
    if (selectedMonth === 'all') return 'all time';
    const [y, m] = selectedMonth.split('-').map(Number);
    if (!y || !m) return selectedMonth;
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [filterMode, selectedMonth]);

  return (
    <div className="expense-manager max-w-[1440px] mx-auto space-y-6 pb-10">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Financial Ledger
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Receipt OCR, spending velocity, and category allocation
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => {
              setEditingExpense(null);
              setShowAddForm(true);
              setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
            }}
            className="btn-secondary inline-flex items-center gap-1.5"
          >
            <Camera size={14} className="text-[#EA580C]" />
            <span>Scan Receipt</span>
          </button>

          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setTimeout(() => {
                if (formRef.current && !showAddForm) {
                  formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }, 50);
            }}
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>Log Expense</span>
          </button>
        </div>
      </div>

      {/* Bespoke Split Financial Atelier (Zero 4-box grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Editorial Spend Hero + Interactive Stacked Allocation Bar */}
        <div className="lg:col-span-7 life-panel p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                Spend for {periodLabel}
              </div>
              <div className="mt-1 flex items-baseline gap-3 flex-wrap">
                <span className="text-4xl sm:text-5xl font-semibold font-mono tracking-tight text-zinc-900 dark:text-white">
                  ₹{stats.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
                <span className="font-editorial italic text-xl text-zinc-500 dark:text-zinc-400">
                  across {stats.count} {stats.count === 1 ? 'entry' : 'entries'}
                </span>
              </div>
            </div>

            <div className="text-right font-mono text-xs space-y-1 text-zinc-500 dark:text-zinc-400">
              <div>
                Daily burn:{' '}
                <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                  ₹{stats.dailyAverage.toFixed(0)}
                </span>
              </div>
              <div>
                Peak:{' '}
                <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                  ₹{stats.largestExpense.toFixed(0)}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Proportional Allocation Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Proportional Allocation</span>
              {selectedCategory !== 'all' && (
                <button
                  onClick={() => setSelectedCategory('all')}
                  className="inline-flex items-center gap-1 text-[#EA580C] font-semibold hover:underline"
                >
                  <span>Filtered: {selectedCategory}</span>
                  <X size={11} />
                </button>
              )}
            </div>
            <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden flex gap-0.5 p-0.5">
              {stats.total > 0 ? (
                stats.rankedCategories.map(([cat, amt]) => {
                  const pct = (amt / stats.total) * 100;
                  return (
                    <button
                      key={cat}
                      type="button"
                      title={`${cat}: ₹${amt.toFixed(0)} (${Math.round(pct)}%)`}
                      onClick={() => setSelectedCategory(selectedCategory === cat ? 'all' : cat)}
                      className="h-full rounded-full transition-opacity hover:opacity-80"
                      style={{
                        width: `${Math.max(pct, 2)}%`,
                        backgroundColor: ALLOCATION_COLORS[cat] || '#71717A'
                      }}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full rounded-full bg-zinc-200/70 dark:bg-white/[0.04]" />
              )}
            </div>
          </div>

          {/* Slim Inline Controls */}
          <div className="pt-3 border-t border-zinc-200/70 dark:border-white/[0.07] flex flex-wrap items-center gap-2.5">
            <div className="bg-zinc-100 dark:bg-[#18181D] rounded-lg p-0.5 inline-flex">
              <button
                onClick={() => setFilterMode('month')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  filterMode === 'month'
                    ? 'bg-white dark:bg-[#121216] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setFilterMode('range')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  filterMode === 'range'
                    ? 'bg-white dark:bg-[#121216] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Range
              </button>
            </div>

            {filterMode === 'month' ? (
              <input
                type="month"
                value={selectedMonth === 'all' ? '' : selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value || 'all')}
                className="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161B] text-zinc-900 dark:text-zinc-100"
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-2 py-1 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161B] text-zinc-900 dark:text-zinc-100"
                />
                <span className="text-xs text-zinc-400">to</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-2 py-1 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161B] text-zinc-900 dark:text-zinc-100"
                />
              </div>
            )}

            <div className="relative flex-1 min-w-[160px]">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Search merchant or item..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161B] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
              />
            </div>
          </div>
        </div>

        {/* Right: Category Breakdown Ledger */}
        <div className="lg:col-span-5 life-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Category Breakdown
            </h2>
            {selectedCategory !== 'all' && (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                Reset
              </button>
            )}
          </div>

          {stats.rankedCategories.length > 0 ? (
            <div className="space-y-3 flex-1">
              {stats.rankedCategories.slice(0, 5).map(([cat, amt]) => {
                const pct = stats.total > 0 ? Math.round((amt / stats.total) * 100) : 0;
                const active = selectedCategory === cat;
                const color = ALLOCATION_COLORS[cat] || '#71717A';
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(active ? 'all' : cat)}
                    className={`w-full text-left group space-y-1.5 p-2 -mx-2 rounded-xl transition ${
                      active ? 'bg-zinc-100 dark:bg-white/[0.06]' : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        {cat}
                      </span>
                      <span className="font-mono text-zinc-600 dark:text-zinc-300">
                        ₹{amt.toLocaleString('en-IN', { maximumFractionDigits: 0 })} · {pct}%
                      </span>
                    </div>
                    <div className="h-1 bg-zinc-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
              <p className="font-editorial italic text-lg text-zinc-500 dark:text-zinc-400">
                No spend logged for this period yet
              </p>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                Scan a receipt or say &quot;Spent 340 on McDonald&apos;s&quot; on Home.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Budget Runway */}
      <BudgetManager expenses={filteredExpenses} />

      {/* Add/Edit Form */}
      <AnimatePresence>
        {(showAddForm || editingExpense) && (
          <motion.div
            ref={formRef}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="mb-6"
          >
            <ExpenseForm
              expense={editingExpense}
              categories={categories}
              onSubmit={
                editingExpense
                  ? (data) => handleEditExpense(editingExpense.id, data)
                  : handleAddExpense
              }
              onBatchSubmit={handleBatchAddExpenses}
              onCancel={() => {
                setShowAddForm(false);
                setEditingExpense(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chronological Transaction Ledger */}
      <ExpenseList
        expenses={filteredExpenses}
        onEdit={setEditingExpense}
        onDelete={handleDeleteExpense}
      />
    </div>
  );
};

export default ExpenseManager;
