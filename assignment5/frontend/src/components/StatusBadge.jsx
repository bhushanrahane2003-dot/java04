import React from 'react';
import { STATUS_COLORS } from '../utils/attendanceUtils.js';

export default function StatusBadge({ status }) {
  const style = STATUS_COLORS[status] || {
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status || 'Unknown'}
    </span>
  );
}
