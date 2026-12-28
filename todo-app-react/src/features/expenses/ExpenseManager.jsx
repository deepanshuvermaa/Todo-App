import React, { useState, useMemo, useRef } from 'react';
import useAppStore from '@/store/useAppStore';
import Screen, { ScreenAction, ScreenChips, ScreenSearch } from '@/components/Screen';
import ExpenseForm from './ExpenseForm';
import ExpenseList from './ExpenseList';
import BudgetManager from './BudgetManager';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateStr } from '@/utils/dateUtils';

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
    <Screen
      title="Money"
      meta="Log spending as it happens. The month stays in view."
      actions={
        <>
          <ScreenAction
            label="Scan receipt"
            onClick={() => {
              setEditingExpense(null);
              setShowAddForm(true);
              setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
            }}
          />
          <ScreenAction
            label="Log expense"
            primary
            onClick={() => {
              setShowAddForm(!showAddForm);
              setTimeout(() => {
                if (formRef.current && !showAddForm) {
                  formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }, 50);
            }}
          />
        </>
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      <section className="life-block">
        <p className="life-quiet">Spend for {periodLabel}</p>
        <p className="lw-money">₹{stats.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
        <p className="life-quiet">
          {stats.count} {stats.count === 1 ? 'entry' : 'entries'}
          {stats.count > 0 ? ` · daily ₹${stats.dailyAverage.toFixed(0)}` : ''}
        </p>
        {selectedCategory !== 'all' && (
          <button type="button" className="life-text-btn" onClick={() => setSelectedCategory('all')}>
            Clear {selectedCategory}
          </button>
        )}
      </section>

      <div className="life-toolbar">
        <ScreenChips
          items={[
            { id: 'month', label: 'Month' },
            { id: 'range', label: 'Range' }
          ]}
          value={filterMode}
          onChange={setFilterMode}
          label="Date filter"
        />
        {filterMode === 'month' ? (
          <input
            type="month"
            value={selectedMonth === 'all' ? '' : selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || 'all')}
            className="life-select"
          />
        ) : (
          <>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="life-select"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="life-select"
            />
          </>
        )}
        <ScreenSearch
          label="Search merchant"
          placeholder="Search"
          value={searchQuery}
          onChange={setSearchQuery}
        />
      </div>

      {stats.rankedCategories.length > 0 && (
        <div className="life-chips">
          {stats.rankedCategories.map(([cat, amt]) => (
            <button
              key={cat}
              type="button"
              className={`life-chip${selectedCategory === cat ? ' is-active' : ''}`}
              onClick={() => setSelectedCategory(selectedCategory === cat ? 'all' : cat)}
            >
              {cat} ₹{amt.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </button>
          ))}
        </div>
      )}

      <BudgetManager expenses={filteredExpenses} />

      <AnimatePresence>
        {(showAddForm || editingExpense) && (
          <motion.div
            ref={formRef}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="mb-3"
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

      <ExpenseList
        expenses={filteredExpenses}
        onEdit={setEditingExpense}
        onDelete={handleDeleteExpense}
      />
    </Screen>
  );
};

export default ExpenseManager;
