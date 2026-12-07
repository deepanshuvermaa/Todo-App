import React, { useState, useEffect, useMemo, useRef } from 'react';
import useAppStore from '@/store/useAppStore';
import ExpenseForm from './ExpenseForm';
import ExpenseList from './ExpenseList';
import ExpenseStats from './ExpenseStats';
import BudgetManager from './BudgetManager';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';

const ExpenseManager = () => {
  const { expenses, addExpense, updateExpense, deleteExpense } = useAppStore();
  const [filter, setFilter] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [confirmState, setConfirmState] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [filterMode, setFilterMode] = useState('month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const formRef = useRef(null);

  // Filter expenses based on criteria
  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      // Date filter
      if (filterMode === 'month') {
        if (selectedMonth !== 'all' && !expense.date.startsWith(selectedMonth)) return false;
      } else {
        if (dateFrom && expense.date < dateFrom) return false;
        if (dateTo && expense.date > dateTo) return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && expense.category !== selectedCategory) {
        return false;
      }

      // Search filter
      if (searchQuery && !expense.description.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      return true;
    });
  }, [expenses, selectedMonth, selectedCategory, searchQuery, filterMode, dateFrom, dateTo]);

  // Calculate statistics
  const stats = useMemo(() => {
    const monthExpenses = filteredExpenses;
    const total = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    const byCategory = monthExpenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
      return acc;
    }, {});

    // Use actual days in the selected month for accurate averages
    let daysInPeriod = 30;
    let weeksInPeriod = 4;
    if (selectedMonth && selectedMonth !== 'all') {
      const [year, month] = selectedMonth.split('-').map(Number);
      daysInPeriod = new Date(year, month, 0).getDate(); // last day of month = days in month
      weeksInPeriod = daysInPeriod / 7;
    }
    const dailyAverage = daysInPeriod > 0 ? total / daysInPeriod : 0;
    const weeklyAverage = weeksInPeriod > 0 ? total / weeksInPeriod : 0;

    return {
      total,
      count: monthExpenses.length,
      byCategory,
      dailyAverage,
      weeklyAverage,
      largestExpense: monthExpenses.reduce((max, exp) => exp.amount > max ? exp.amount : max, 0)
    };
  }, [filteredExpenses]);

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
      onConfirm: () => deleteExpense(id),
    });
  };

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

  return (
    <div className="expense-manager max-w-[1440px] mx-auto space-y-6">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Expenses & Budget
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Track monthly spending, category velocity, and recurring budgets
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => {
              setEditingExpense(null);
              setShowAddForm(true);
              setTimeout(() => {
                formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 50);
            }}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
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
            className="btn-primary inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <ExpenseStats stats={stats} />

      {/* Budget Manager */}
      <BudgetManager expenses={filteredExpenses} />

      {/* Filters Panel */}
      <div className="life-panel p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {/* Date Filter */}
          <div>
            <div className="bg-gray-100 dark:bg-[#1A1A1D] rounded-xl p-1 inline-flex mb-2 border border-gray-200/70 dark:border-white/[0.08]">
              <button
                onClick={() => setFilterMode('month')}
                className={filterMode === 'month' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs rounded-lg px-3 py-1 text-xs font-semibold' : 'px-3 py-1 text-xs font-medium text-gray-500 dark:text-gray-400'}
              >
                Month
              </button>
              <button
                onClick={() => setFilterMode('range')}
                className={filterMode === 'range' ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs rounded-lg px-3 py-1 text-xs font-semibold' : 'px-3 py-1 text-xs font-medium text-gray-500 dark:text-gray-400'}
              >
                Date Range
              </button>
            </div>
            {filterMode === 'month' ? (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value || 'all')}
                className="input-field"
              />
            ) : (
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  placeholder="From"
                  className="input-field flex-1"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  placeholder="To"
                  className="input-field flex-1"
                />
              </div>
            )}
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-field"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Search</label>
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Add/Edit Form */}
      <AnimatePresence>
        {(showAddForm || editingExpense) && (
          <motion.div
            ref={formRef}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            <ExpenseForm
              expense={editingExpense}
              categories={categories}
              onSubmit={editingExpense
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

      {/* Expense List */}
      <ExpenseList
        expenses={filteredExpenses}
        onEdit={setEditingExpense}
        onDelete={handleDeleteExpense}
      />

      {/* Summary */}
      <div className="mt-6 p-5 life-panel">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Total Expenses</span>
            <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-white mt-0.5">₹{stats.total.toFixed(2)}</p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Count</span>
            <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-white mt-0.5">{stats.count}</p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Daily Average</span>
            <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-white mt-0.5">₹{stats.dailyAverage.toFixed(2)}</p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Largest</span>
            <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-white mt-0.5">₹{stats.largestExpense.toFixed(2)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpenseManager;