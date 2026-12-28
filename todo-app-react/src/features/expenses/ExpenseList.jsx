import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';

const ExpenseList = ({ expenses, onEdit, onDelete }) => {
  const groupedExpenses = expenses.reduce((groups, expense) => {
    const date = expense.date;
    if (!groups[date]) groups[date] = [];
    groups[date].push(expense);
    return groups;
  }, {});

  const sortedDates = Object.keys(groupedExpenses).sort((a, b) => b.localeCompare(a));

  if (expenses.length === 0) {
    return <p className="life-quiet">No expenses in this view. Add one, or widen the dates.</p>;
  }

  return (
    <div>
      {sortedDates.map((date) => {
        const dayExpenses = groupedExpenses[date];
        const dayTotal = dayExpenses.reduce((sum, exp) => sum + exp.amount, 0);

        return (
          <section key={date} className="life-block">
            <div className="life-block-head">
              <h2>
                {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short'
                })}
              </h2>
              <span className="life-quiet">₹{dayTotal.toFixed(0)}</span>
            </div>
            {dayExpenses.map((expense) => (
              <div key={expense.id} className="life-plain-row">
                <div className="min-w-0">
                  <div>{expense.description}</div>
                  <div className="meta">
                    {expense.category}
                    {expense.paymentMethod ? ` · ${expense.paymentMethod}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <strong>₹{Number(expense.amount).toFixed(0)}</strong>
                  <button type="button" className="life-text-btn" onClick={() => onEdit(expense)} aria-label="Edit expense">
                    <Pencil size={14} />
                  </button>
                  <button type="button" className="life-text-btn" onClick={() => onDelete(expense.id)} aria-label="Delete expense">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
};

export default ExpenseList;
