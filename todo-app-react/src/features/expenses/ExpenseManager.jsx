import React, { useState, useMemo, useRef } from 'react';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { EmptyState } from '@astryxdesign/core/EmptyState';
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
    <div className="expense-manager space-y-6 pb-10">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <Heading level={1} weight="bold">Financial Ledger</Heading>
          <Text type="supporting" color="secondary">
            Receipt OCR, spending velocity, and category allocation
          </Text>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            label="Scan Receipt"
            icon={<Camera size={16} />}
            variant="secondary"
            size="md"
            onClick={() => {
              setEditingExpense(null);
              setShowAddForm(true);
              setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
            }}
          />

          <Button
            label="Log Expense"
            icon={<Plus size={16} />}
            variant="primary"
            size="md"
            onClick={() => {
              setShowAddForm(!showAddForm);
              setTimeout(() => {
                if (formRef.current && !showAddForm) {
                  formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }, 50);
            }}
          />
        </div>
      </div>

      {/* Bespoke Split Financial Atelier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 min-w-0">
          <Card elevation="low" padding={4} height="100%">
            <div className="flex flex-col justify-between gap-5 h-full">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <Text type="supporting" color="secondary" weight="semibold">
                    Spend for {periodLabel}
                  </Text>
                  <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl sm:text-5xl font-semibold font-mono tracking-tight">
                      ₹{stats.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </span>
                    <span className="font-editorial italic text-xl opacity-70">
                      across {stats.count} {stats.count === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                </div>

                <div className="text-right font-mono text-xs space-y-1 opacity-75">
                  <div>
                    Daily burn: <span className="font-semibold">₹{stats.dailyAverage.toFixed(0)}</span>
                  </div>
                  <div>
                    Peak: <span className="font-semibold">₹{stats.largestExpense.toFixed(0)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs opacity-70">
                  <span>Proportional Allocation</span>
                  {selectedCategory !== 'all' && (
                    <Button
                      label={`Clear: ${selectedCategory}`}
                      icon={<X size={16} />}
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedCategory('all')}
                    />
                  )}
                </div>
                <div className="h-3 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden flex gap-0.5 p-0.5">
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
                    <div className="h-full w-full rounded-full bg-black/[0.04] dark:bg-white/[0.04]" />
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] flex flex-wrap items-center gap-2.5">
                <SegmentedControl
                  label="Date filter mode"
                  value={filterMode}
                  size="sm"
                  onChange={(val) => setFilterMode(val)}
                >
                  <SegmentedControlItem value="month" label="Month" />
                  <SegmentedControlItem value="range" label="Range" />
                </SegmentedControl>

                {filterMode === 'month' ? (
                  <input
                    type="month"
                    value={selectedMonth === 'all' ? '' : selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value || 'all')}
                    className="px-2.5 py-1.5 text-xs rounded-xl border border-black/10 dark:border-white/[0.12] bg-transparent"
                  />
                ) : (
                  <div className="flex items-center flex-wrap gap-1.5 max-w-full">
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-xl border border-black/10 dark:border-white/[0.12] bg-transparent"
                    />
                    <span className="text-xs opacity-60">to</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-xl border border-black/10 dark:border-white/[0.12] bg-transparent"
                    />
                  </div>
                )}

                <div className="w-full sm:w-auto sm:flex-1 sm:min-w-[170px]">
                  <TextInput
                    label="Search merchant"
                    isLabelHidden
                    placeholder="Search merchant or item..."
                    value={searchQuery}
                    onChange={(val) => setSearchQuery(val)}
                    startIcon={Search}
                    size="sm"
                    hasClear
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Category Breakdown */}
        <div className="lg:col-span-5 min-w-0">
          <Card elevation="low" padding={4} height="100%">
            <div className="flex flex-col justify-between gap-4 h-full">
              <div className="flex items-center justify-between">
                <Heading level={5} color="secondary">Category Breakdown</Heading>
                {selectedCategory !== 'all' && (
                  <Button label="Reset" variant="ghost" size="sm" onClick={() => setSelectedCategory('all')} />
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
                        type="button"
                        onClick={() => setSelectedCategory(active ? 'all' : cat)}
                        className={`w-full text-left group space-y-1.5 p-2 -mx-2 rounded-xl transition ${
                          active ? 'bg-black/[0.05] dark:bg-white/[0.08]' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-medium">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                            {cat}
                          </span>
                          <span className="font-mono opacity-80">
                            ₹{amt.toLocaleString('en-IN', { maximumFractionDigits: 0 })} · {pct}%
                          </span>
                        </div>
                        <ProgressBar label={cat} value={pct} max={100} variant="accent" isLabelHidden />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No spend logged for this period"
                  description='Scan a receipt or say "Spent 340 on coffee" on Home.'
                  isCompact
                />
              )}
            </div>
          </Card>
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
