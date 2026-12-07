import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function ToastAlert({ alert, onClose }) {
  if (!alert) return null;

  const isError = alert.type === 'error';

  return (
    <div
      role="alert"
      className={`mb-6 flex items-start justify-between gap-3 rounded-xl border px-4 py-3.5 shadow-sm transition-all ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-start gap-3">
        {isError ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        )}
        <div>
          <p className="text-sm font-semibold">
            {isError ? 'Action Failed' : 'Success'}
          </p>
          <p className="mt-0.5 text-sm opacity-90">{alert.message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className={`rounded-lg p-1 transition-colors ${
          isError ? 'hover:bg-rose-100 text-rose-600' : 'hover:bg-emerald-100 text-emerald-600'
        }`}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
