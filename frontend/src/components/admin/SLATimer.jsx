import React, { useState, useEffect } from 'react';

const SLATimer = ({ createdAt, severity, status }) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [isOverdue, setIsOverdue] = useState(false);

  useEffect(() => {
    if (status === 'resolved') {
      setTimeLeft('Completed');
      return;
    }

    const calculateTimeLeft = () => {
      const created = new Date(createdAt);
      const slaHours = severity >= 4 ? 24 : 72;
      const deadline = new Date(created.getTime() + slaHours * 60 * 60 * 1000);
      const now = new Date();
      const diff = deadline - now;

      if (diff <= 0) {
        setIsOverdue(true);
        const overdue = Math.abs(diff);
        const hours = Math.floor(overdue / (1000 * 60 * 60));
        const minutes = Math.floor((overdue % (1000 * 60 * 60)) / (1000 * 60));
        setTimeLeft(`Overdue by ${hours}h ${minutes}m`);
      } else {
        setIsOverdue(false);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setTimeLeft(`${hours}h ${minutes}m remaining`);
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [createdAt, severity, status]);

  if (status === 'resolved') {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm font-medium text-green-700">Resolved</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
      isOverdue 
        ? 'bg-red-50 border border-red-200' 
        : 'bg-blue-50 border border-blue-200'
    }`}>
      <svg className={`w-5 h-5 ${isOverdue ? 'text-red-600' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <div>
        <div className={`text-xs font-medium ${isOverdue ? 'text-red-600' : 'text-blue-600'}`}>
          SLA {isOverdue ? 'OVERDUE' : 'Timer'}
        </div>
        <div className={`text-sm font-bold ${isOverdue ? 'text-red-700' : 'text-blue-700'}`}>
          {timeLeft}
        </div>
      </div>
    </div>
  );
};

export default SLATimer;
