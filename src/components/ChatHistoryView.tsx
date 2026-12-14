import { ArrowRight, FileCode2, MessageSquareCode } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { WebAppProject } from '../types/project.ts';

interface ChatHistoryViewProps {
  t: Translations;
  project: WebAppProject | null;
  modifyInstruction: string;
  onModifyInstructionChange: (value: string) => void;
  onApplyModification: () => void;
  isUpdating: boolean;
  onGoToNew: () => void;
  onOpenPreview: () => void;
}

export function ChatHistoryView({
  t,
  project,
  modifyInstruction,
  onModifyInstructionChange,
  onApplyModification,
  isUpdating,
  onGoToNew,
  onOpenPreview,
}: ChatHistoryViewProps) {
  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-3xl bg-[#0E1324] border border-slate-800 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-cyan-300 flex items-center justify-center mx-auto">
            <MessageSquareCode className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">{t.chat.emptyTitle}</h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto">{t.chat.emptyBody}</p>
          <button
            type="button"
            onClick={onGoToNew}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-400 text-white text-sm font-semibold hover:brightness-110 transition-all inline-flex items-center gap-2"
          >
            <span>{t.chat.goToNew}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">{t.chat.title}</h1>
          <p className="text-sm text-slate-400">
            {project.name} · {t.chat.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPreview}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <span>{t.chat.openPreview}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Conversation Timeline */}
      <div className="space-y-3">
        {project.messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-2xl p-4 border ${
              msg.role === 'user'
                ? 'bg-[#131A31] border-indigo-500/30 ml-0 sm:ml-10'
                : 'bg-[#0E1324] border-slate-800 mr-0 sm:mr-10'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
              <span className="font-semibold text-slate-200">
                {msg.role === 'user' ? 'User' : 'VEXTON AI'}
              </span>
              <span className="tabular-nums">
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
              {msg.content}
            </p>
            {msg.changedPaths && msg.changedPaths.length > 0 && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 text-xs text-cyan-300 flex items-center gap-1.5 flex-wrap">
                <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t.chat.filesUpdated}: {msg.changedPaths.join(', ')}
                </span>
              </div>
            )}
            {msg.deletedPaths && msg.deletedPaths.length > 0 && (
              <div className="mt-1 text-xs text-rose-300">
                {t.chat.filesDeleted}: {msg.deletedPaths.join(', ')}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick follow-up composer */}
      <div className="rounded-2xl bg-[#0E1324] border border-slate-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={modifyInstruction}
            onChange={(e) => onModifyInstructionChange(e.target.value)}
            disabled={isUpdating}
            placeholder={t.editor.modifyPlaceholder}
            aria-label={t.editor.modifyPlaceholder}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onApplyModification();
              }
            }}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#070913] border border-slate-800 focus:border-cyan-400 focus-visible:outline-none text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="button"
            disabled={isUpdating}
            onClick={onApplyModification}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-400 text-white text-sm font-bold whitespace-nowrap disabled:opacity-50"
          >
            {isUpdating ? t.editor.updatingButton : t.editor.updateButton}
          </button>
        </div>
      </div>
    </div>
  );
}
