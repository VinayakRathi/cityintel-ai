import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

const LiveSLATimer = ({ ticketId, slaDeadline, priority, status, onEscalate }) => {
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [isOverdue, setIsOverdue] = useState(false);
  const [hasEscalated, setHasEscalated] = useState(false);

  useEffect(() => {
    // Don't run timer if ticket is already resolved or escalated
    if (status === 'resolved' || status === 'escalated') {
      setHasEscalated(true);
      return;
    }

    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const deadline = new Date(slaDeadline).getTime();
      const diff = deadline - now;

      if (diff <= 0) {
        setIsOverdue(true);
        setTimeRemaining(Math.abs(diff));
        
        // Auto-escalate if not already escalated
        if (!hasEscalated && status !== 'escalated') {
          handleAutoEscalation();
        }
      } else {
        setIsOverdue(false);
        setTimeRemaining(diff);
      }
    };

    // Calculate immediately
    calculateTimeRemaining();

    // Update every second
    const interval = setInterval(calculateTimeRemaining, 1000);

    // Cleanup on unmount
    return () => clearInterval(interval);
  }, [slaDeadline, status, hasEscalated]);

  const handleAutoEscalation = async () => {
    if (hasEscalated) return;
    
    setHasEscalated(true);
    
    try {
      console.log('🚨 Auto-escalating ticket due to SLA breach');
      const response = await axios.patch(`${API_URL}/grievances/${ticketId}/auto-escalate`);
      
      if (response.data.success) {
        console.log('✅ Ticket auto-escalated successfully');
        // Notify parent component to refresh ticket data
        if (onEscalate) {
          onEscalate();
        }
      }
    } catch (error) {
      console.error('Error auto-escalating ticket:', error);
      setHasEscalated(false); // Allow retry
    }
  };

  const formatTime = (milliseconds) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
      hours: String(hours).padStart(2, '0'),
      minutes: String(minutes).padStart(2, '0'),
      seconds: String(seconds).padStart(2, '0')
    };
  };

  const getColorClass = () => {
    if (isOverdue || status === 'escalated') {
      return 'text-red-600 bg-red-50 border-red-300';
    }

    const deadline = new Date(slaDeadline).getTime();
    const now = new Date().getTime();
    
    // Calculate total SLA time based on priority
    let slaHours;
    if (priority <= 3) {
      slaHours = 48; // Low priority
    } else if (priority <= 5) {
      slaHours = 24; // Medium priority
    } else if (priority <= 7) {
      slaHours = 12; // High priority
    } else {
      slaHours = 6; // Critical priority
    }
    
    const totalTime = slaHours * 60 * 60 * 1000; // Convert to milliseconds
    const remaining = deadline - now;
    const percentage = (remaining / totalTime) * 100;

    if (percentage > 50) {
      return 'text-green-600 bg-green-50 border-green-300';
    } else if (percentage > 25) {
      return 'text-orange-600 bg-orange-50 border-orange-300';
    } else {
      return 'text-red-600 bg-red-50 border-red-300';
    }
  };

  if (!timeRemaining && !isOverdue) {
    return (
      <div className="text-sm text-gray-500">
        Calculating SLA...
      </div>
    );
  }

  const time = formatTime(timeRemaining);

  if (status === 'resolved') {
    return (
      <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 border-2 border-green-300 rounded-lg">
        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="font-semibold text-green-700">Resolved</span>
      </div>
    );
  }

  if (status === 'escalated' || isOverdue) {
    return (
      <div className="space-y-2">
        <div className={`inline-flex items-center gap-3 px-4 py-3 border-2 rounded-lg ${getColorClass()}`}>
          <svg className="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <div className="font-bold text-lg">SLA OVERDUE</div>
            <div className="text-sm">
              Overdue by {time.hours}h {time.minutes}m {time.seconds}s
            </div>
          </div>
        </div>
        {status === 'escalated' && (
          <div className="text-xs text-red-600 font-medium">
            ⚠️ Ticket has been auto-escalated
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-gray-600 font-medium">SLA Countdown</div>
      <div className={`inline-flex items-center gap-2 px-6 py-3 border-2 rounded-lg ${getColorClass()}`}>
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div className="flex items-center gap-1 font-mono text-2xl font-bold">
          <span>{time.hours}</span>
          <span className="animate-pulse">:</span>
          <span>{time.minutes}</span>
          <span className="animate-pulse">:</span>
          <span>{time.seconds}</span>
        </div>
      </div>
      <div className="text-xs text-gray-500">
        Deadline: {new Date(slaDeadline).toLocaleString()}
      </div>
    </div>
  );
};

export default LiveSLATimer;
