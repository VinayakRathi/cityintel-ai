import React from 'react';

const PriorityBadge = ({ score }) => {
  const getPriorityLevel = (score) => {
    if (score >= 8) return { label: 'Critical', color: 'red', icon: '🔴' };
    if (score >= 6) return { label: 'High', color: 'orange', icon: '🟠' };
    if (score >= 4) return { label: 'Medium', color: 'yellow', icon: '🟡' };
    return { label: 'Low', color: 'green', icon: '🟢' };
  };

  const priority = getPriorityLevel(score);

  const colorClasses = {
    red: 'bg-red-100 text-red-700 border-red-300',
    orange: 'bg-orange-100 text-orange-700 border-orange-300',
    yellow: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    green: 'bg-green-100 text-green-700 border-green-300'
  };

  return (
    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${colorClasses[priority.color]}`}>
      <span className="text-lg">{priority.icon}</span>
      <div>
        <div className="text-xs font-medium opacity-75">Priority</div>
        <div className="text-sm font-bold">{priority.label} ({score})</div>
      </div>
    </div>
  );
};

export default PriorityBadge;
