import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArchiveRestore, ShieldAlert, X } from 'lucide-react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  safetyNote?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
  requireDoubleCheck?: boolean;
  doubleCheckText?: string;
  showReasonInput?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
  onConfirm: (reason?: string) => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  safetyNote,
  confirmLabel = 'Yes, Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  requireDoubleCheck = false,
  doubleCheckText = 'Yes, I double-checked this action and want to proceed.',
  showReasonInput = false,
  reasonLabel = 'Reason (optional — saved for emergency audit & recovery)',
  reasonPlaceholder = 'e.g., Duplicate entry or outdated document',
  busy = false,
  onConfirm,
  onCancel,
}) => {
  const [checked, setChecked] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) {
      setChecked(false);
      setReason('');
    }
  }, [open]);

  if (!open) return null;

  const toneStyles = {
    danger: {
      iconWrap: 'bg-rose-100 text-rose-700',
      button: 'bg-rose-600 hover:bg-rose-700 text-white',
      icon: <ShieldAlert className="w-5 h-5" />,
    },
    warning: {
      iconWrap: 'bg-amber-100 text-amber-800',
      button: 'bg-amber-600 hover:bg-amber-700 text-white',
      icon: <AlertTriangle className="w-5 h-5" />,
    },
    primary: {
      iconWrap: 'bg-blue-100 text-[#1c355e]',
      button: 'bg-[#1c355e] hover:bg-[#14294d] text-white',
      icon: <ArchiveRestore className="w-5 h-5" />,
    },
  }[tone];

  const disabled = busy || (requireDoubleCheck && !checked);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${toneStyles.iconWrap}`}
            >
              {toneStyles.icon}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">{title}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close confirmation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-3.5">
          {safetyNote && (
            <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
              <strong className="text-[#1c355e]">Safe Archive Protection:</strong> {safetyNote}
            </div>
          )}

          {showReasonInput && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {reasonLabel}
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={reasonPlaceholder}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-indigo/30"
              />
            </div>
          )}

          {requireDoubleCheck && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50/60 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
              />
              <span className="text-xs font-semibold text-rose-900 leading-snug">
                {doubleCheckText}
              </span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onConfirm(reason.trim() || undefined)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition disabled:opacity-45 disabled:cursor-not-allowed ${toneStyles.button}`}
            >
              {busy ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
