import React, { useState } from 'react';
import useAppStore from '@/store/useAppStore';

const BudgetManager = ({ expenses }) => {
  const { budget, setBudget } = useAppStore();
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [budgetData, setBudgetData] = useState({
    monthly: budget?.monthly || 0,
    categories: budget?.categories || {}
  });

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyExpenses = expenses.filter((exp) => exp.date.startsWith(currentMonth));
  const totalSpent = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const remaining = budgetData.monthly - totalSpent;
  const percentageUsed = budgetData.monthly > 0 ? (totalSpent / budgetData.monthly) * 100 : 0;
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();

  const statusLabel = percentageUsed >= 100
    ? 'Exceeded'
    : percentageUsed >= 90
      ? 'Warning'
      : percentageUsed >= 75
        ? 'Caution'
        : 'On track';

  const handleSaveBudget = () => {
    setBudget(budgetData);
    setShowBudgetForm(false);
  };

  const categorySpending = monthlyExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {});

  return (
    <section className="life-block">
      <div className="life-block-head">
        <h2>Monthly budget</h2>
        <button
          type="button"
          onClick={() => setShowBudgetForm(!showBudgetForm)}
          className="life-text-btn"
        >
          {budgetData.monthly > 0 ? 'Edit budget' : 'Set budget'}
        </button>
      </div>

      {budgetData.monthly > 0 ? (
        <div>
          <div className="life-plain-row">
            <span>Spent ₹{totalSpent.toFixed(2)}</span>
            <em>Budget ₹{budgetData.monthly.toFixed(2)}</em>
          </div>
          <div className="life-meter" aria-hidden="true">
            <i style={{ width: `${Math.min(percentageUsed, 100)}%` }} />
          </div>
          <div className="life-plain-row">
            <span>{statusLabel}</span>
            <em>{percentageUsed.toFixed(1)}% used</em>
          </div>
          <p className="life-quiet">
            {remaining >= 0 ? 'Remaining' : 'Over budget'} ₹{Math.abs(remaining).toFixed(2)}
            {remaining > 0 ? ` · daily ₹${(remaining / daysInMonth).toFixed(2)}` : ''}
          </p>
          {percentageUsed >= 90 && (
            <p className="life-quiet">
              You've used {percentageUsed.toFixed(0)}% of this month's budget.
            </p>
          )}
        </div>
      ) : (
        <p className="life-quiet">No budget set. Set a monthly budget to track spending.</p>
      )}

      {showBudgetForm && (
        <div className="life-form">
          <label>
            Monthly budget
            <input
              type="number"
              value={budgetData.monthly}
              onChange={(e) => setBudgetData({
                ...budgetData,
                monthly: parseFloat(e.target.value) || 0
              })}
              className="life-field"
              placeholder="Enter monthly budget"
              min="0"
              step="100"
            />
          </label>
          <div className="life-chips">
            {[1000, 2000, 3000, 5000].map((amount) => (
              <button
                key={amount}
                type="button"
                className={`life-chip${budgetData.monthly === amount ? ' is-active' : ''}`}
                onClick={() => setBudgetData({ ...budgetData, monthly: amount })}
              >
                ₹{amount}
              </button>
            ))}
          </div>
          <div className="life-form-actions">
            <button type="button" className="lw-btn lw-btn-primary" onClick={handleSaveBudget}>
              Save
            </button>
            <button type="button" className="life-text-btn" onClick={() => setShowBudgetForm(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {Object.keys(budgetData.categories || {}).length > 0 && (
        <div className="life-section">
          <h2>Category budgets</h2>
          {Object.entries(budgetData.categories).map(([category, categoryBudget]) => {
            const spent = categorySpending[category] || 0;
            const categoryPercentage = categoryBudget > 0 ? (spent / categoryBudget) * 100 : 0;

            return (
              <div key={category}>
                <div className="life-plain-row">
                  <span>{category}</span>
                  <em>₹{spent.toFixed(0)} / ₹{categoryBudget}</em>
                </div>
                <div className="life-meter" aria-hidden="true">
                  <i style={{ width: `${Math.min(categoryPercentage, 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default BudgetManager;
