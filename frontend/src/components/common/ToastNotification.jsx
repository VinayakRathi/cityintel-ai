import React, { useEffect, useState } from 'react';

const ToastNotification = ({ message, type = 'success', duration = 5000, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Slide in animation
    setTimeout(() => setIsVisible(true), 10);

    // Auto dismiss
    const timer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return {
          bg: 'bg-gradient-to-r from-green-500/90 to-emerald-500/90',
          border: 'border-green-400',
          icon: '✅',
          iconBg: 'bg-green-600'
        };
      case 'info':
        return {
          bg: 'bg-gradient-to-r from-cyan-500/90 to-blue-500/90',
          border: 'border-cyan-400',
          icon: 'ℹ️',
          iconBg: 'bg-cyan-600'
        };
      case 'warning':
        return {
          bg: 'bg-gradient-to-r from-yellow-500/90 to-orange-500/90',
          border: 'border-yellow-400',
          icon: '⚠️',
          iconBg: 'bg-yellow-600'
        };
      case 'error':
        return {
          bg: 'bg-gradient-to-r from-red-500/90 to-rose-500/90',
          border: 'border-red-400',
          icon: '❌',
          iconBg: 'bg-red-600'
        };
      case 'assigned':
        return {
          bg: 'bg-gradient-to-r from-indigo-500/90 to-purple-500/90',
          border: 'border-indigo-400',
          icon: '👷',
          iconBg: 'bg-indigo-600'
        };
      case 'resolved':
        return {
          bg: 'bg-gradient-to-r from-green-500/90 to-teal-500/90',
          border: 'border-green-400',
          icon: '✅',
          iconBg: 'bg-green-600'
        };
      default:
        return {
          bg: 'bg-gradient-to-r from-gray-700/90 to-gray-800/90',
          border: 'border-gray-500',
          icon: '📢',
          iconBg: 'bg-gray-600'
        };
    }
  };

  const styles = getTypeStyles();

  return (
    <div
      className={`
        ${styles.bg} ${styles.border}
        backdrop-blur-xl border-2 rounded-xl shadow-2xl
        min-w-[320px] max-w-md
        transform transition-all duration-300 ease-out
        ${isVisible && !isExiting ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}
      `}
    >
      <div className="flex items-start gap-3 p-4">
        {/* Icon */}
        <div className={`${styles.iconBg} rounded-lg p-2 flex-shrink-0`}>
          <span className="text-2xl">{styles.icon}</span>
        </div>

        {/* Message */}
        <div className="flex-1 min-w-0 pt-1">
          <p className="text-white font-semibold text-sm leading-relaxed">
            {message}
          </p>
        </div>

        {/* Close Button */}
        <button
          onClick={handleClose}
          className="text-white/80 hover:text-white transition flex-shrink-0 p-1 hover:bg-white/10 rounded-lg"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1 bg-white/20 overflow-hidden">
        <div
          className="h-full bg-white/60 transition-all ease-linear"
          style={{
            animation: `shrink ${duration}ms linear`,
            transformOrigin: 'left'
          }}
        />
      </div>

      <style jsx>{`
        @keyframes shrink {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </div>
  );
};

export default ToastNotification;
