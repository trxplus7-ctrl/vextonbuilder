import { ArrowRight, CheckCircle2, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { BuildStage, WebAppProject } from '../types/project.ts';

interface NewTaskViewProps {
  t: Translations;
  prompt: string;
  onPromptChange: (value: string) => void;
  onCreateWebApp: () => void;
  buildStage: BuildStage;
  errorMessage: string | null;
  activeProject: WebAppProject | null;
  onOpenActiveEditor: () => void;
}

const STAGE_ORDER: Array<Exclude<BuildStage, 'idle'>> = [
  'analyzing',
  'generating',
  'assembling',
  'previewing',
];

export function NewTaskView({
  t,
  prompt,
  onPromptChange,
  onCreateWebApp,
  buildStage,
  errorMessage,
  activeProject,
  onOpenActiveEditor,
}: NewTaskViewProps) {
  const isBuilding = buildStage !== 'idle';
  const currentStageIndex = STAGE_ORDER.indexOf(
    buildStage === 'idle' ? 'analyzing' : buildStage
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Brand Subtitle & Headline */}
      <section className="space-y-2.5 text-center sm:text-left">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.18em] text-cyan-400">
          {t.brandSubtitle}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
          {t.home.heroTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
          {t.home.heroLead}
        </p>
      </section>

      {/* Active project quick return banner */}
      {activeProject && !isBuilding && (
        <div className="rounded-2xl bg-[#0E1324] border border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-slate-300 flex items-center gap-2 min-w-0">
            <span className="text-slate-400 shrink-0">{t.home.activeProjectBanner}</span>
            <span className="font-semibold text-white truncate">{activeProject.name}</span>
          </div>
          <button
            type="button"
            onClick={onOpenActiveEditor}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>{t.home.openActiveProject}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Prompt Composer */}
      <section className="rounded-3xl bg-[#0E1324] border border-slate-800/90 p-5 sm:p-7 space-y-5 shadow-2xl shadow-indigo-950/30">
        <div className="space-y-2">
          <label
            htmlFor="webapp-prompt-input"
            className="block text-sm font-medium text-slate-200"
          >
            {t.home.promptLabel}
          </label>
          <textarea
            id="webapp-prompt-input"
            rows={5}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            disabled={isBuilding}
            placeholder={t.home.promptPlaceholder}
            className="w-full rounded-2xl bg-[#070913] border border-slate-800 focus:border-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30 p-4 text-base text-white placeholder:text-slate-500 resize-y min-h-[140px] leading-relaxed transition-colors disabled:opacity-60"
          />
        </div>

        {/* Example Prompt Buttons */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-slate-400">{t.home.examplesHeading}</p>
          <div className="flex flex-wrap gap-2">
            {t.home.examples.map((example) => (
              <button
                key={example}
                type="button"
                disabled={isBuilding}
                onClick={() => onPromptChange(example)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#131A31] hover:bg-[#192342] border border-slate-800 hover:border-cyan-400/40 text-xs sm:text-sm text-slate-200 hover:text-cyan-200 transition-colors text-left disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-950/40 border border-rose-500/40 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Build Progress or Primary CTA */}
        {isBuilding ? (
          <div
            aria-live="polite"
            className="rounded-2xl bg-[#070913] border border-cyan-500/30 p-5 space-y-4"
          >
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" aria-hidden="true" />
              <span className="font-display text-base font-semibold text-white">
                {t.home.creatingLabel}
              </span>
            </div>
            <ul className="space-y-2">
              {STAGE_ORDER.map((stage, idx) => {
                const isDone = idx < currentStageIndex;
                const isActive = idx === currentStageIndex;
                return (
                  <li
                    key={stage}
                    className={`flex items-center gap-2.5 text-sm ${
                      isActive
                        ? 'text-cyan-300 font-medium'
                        : isDone
                        ? 'text-teal-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : isActive ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-700 shrink-0" aria-hidden="true" />
                    )}
                    <span>{t.home.stages[stage]}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <button
            type="button"
            onClick={onCreateWebApp}
            className="w-full min-h-[54px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-400 hover:brightness-110 active:scale-[0.99] text-white font-display text-base font-bold tracking-wide shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2.5"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>{t.home.createButton}</span>
          </button>
        )}
      </section>
    </div>
  );
}
