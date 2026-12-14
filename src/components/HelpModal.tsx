import { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';

interface HelpModalProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
}

export function HelpModal({ t, isOpen, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={onClose}
    >
      <div
        className="max-w-lg w-full rounded-3xl bg-[#0E1324] border border-slate-800 p-6 space-y-5 shadow-2xl max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="help-modal-title" className="font-display text-xl font-bold text-white">
            {t.help.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.help.close}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          {t.help.steps.map((step) => (
            <div
              key={step.title}
              className="rounded-2xl bg-[#070913] border border-slate-800/80 p-4 space-y-1"
            >
              <h3 className="text-sm font-semibold text-cyan-300">{step.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-indigo-950/30 border border-indigo-500/30 p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">{t.help.securityTitle}</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t.help.securityBody}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 text-white text-sm font-semibold hover:brightness-110 transition-all"
        >
          {t.help.close}
        </button>
      </div>
    </div>
  );
}
