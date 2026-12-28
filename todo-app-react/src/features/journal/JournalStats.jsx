import React from 'react';

const JournalStats = ({ stats }) => {
  const cells = [
    { label: 'Entries', value: stats.totalEntries },
    { label: 'Streak', value: `${stats.currentStreak}d` },
    { label: 'Avg words', value: stats.avgWords },
    { label: 'Tone', value: stats.dominantMood || 'Neutral' },
    { label: 'Gratitude', value: stats.gratitudeItems || 0 },
    { label: 'Words', value: stats.totalWords || 0 }
  ];

  return (
    <div className="life-meta">
      {cells.map(({ label, value }) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
};

export default JournalStats;
