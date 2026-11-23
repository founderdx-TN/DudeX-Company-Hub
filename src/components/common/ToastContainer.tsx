import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-md w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        let bg = 'bg-white border-dudex-border';
        let icon = <Info className="w-5 h-5 text-dudex-secondary" />;

        if (toast.type === 'success') {
          bg = 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]';
          icon = <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />;
        } else if (toast.type === 'error') {
          bg = 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]';
          icon = <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />;
        } else if (toast.type === 'warning') {
          bg = 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]';
          icon = <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />;
        } else {
          bg = 'bg-white border-dudex-border text-dudex-text';
          icon = <Info className="w-5 h-5 text-dudex-secondary shrink-0" />;
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between p-3.5 rounded-lg border shadow-elevated transition-all transform translate-y-0 text-sm ${bg}`}
          >
            <div className="flex items-center gap-2.5">
              {icon}
              <span className="font-medium text-xs sm:text-sm">{toast.message}</span>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded hover:bg-black/5 text-gray-500 hover:text-gray-800 transition-colors ml-2"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
