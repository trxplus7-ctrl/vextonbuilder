import type { User } from 'firebase/auth';
import { HelpCircle, LogIn, LogOut, MessageSquareCode, FolderKanban, Sparkles } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { ActiveTab, LanguageCode } from '../types/project.ts';

interface HeaderBarProps {
  t: Translations;
  language: LanguageCode;
  onToggleLanguage: (lang: LanguageCode) => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenHelp: () => void;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  projectsCount: number;
  hasActiveProject: boolean;
}

export function HeaderBar({
  t,
  language,
  onToggleLanguage,
  activeTab,
  onSelectTab,
  onOpenHelp,
  user,
  onSignIn,
  onSignOut,
  projectsCount,
  hasActiveProject,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#070913]/90 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => onSelectTab('new')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl px-1"
          aria-label="VEXTON BUILDER"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-teal-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 6L12 19L20 6"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 6L12 11L15 6"
                stroke="#67E8F9"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-white">
            {t.brandTitle}
          </span>
        </button>

        {/* Desktop Tabs Zone */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 bg-[#0E1324] border border-slate-800/90 rounded-xl p-1"
        >
          <button
            type="button"
            onClick={() => onSelectTab('new')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'new'
                ? 'bg-gradient-to-r from-indigo-500/20 to-teal-400/20 text-cyan-300 border border-cyan-400/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{t.tabs.new}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('chat')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'chat'
                ? 'bg-gradient-to-r from-indigo-500/20 to-teal-400/20 text-cyan-300 border border-cyan-400/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <MessageSquareCode className="w-4 h-4" aria-hidden="true" />
            <span>{t.tabs.chat}</span>
            {hasActiveProject && (
              <span className="text-xs text-cyan-400 tabular-nums">·</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('projects')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'projects'
                ? 'bg-gradient-to-r from-indigo-500/20 to-teal-400/20 text-cyan-300 border border-cyan-400/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FolderKanban className="w-4 h-4" aria-hidden="true" />
            <span>{t.tabs.projects}</span>
            <span className="text-xs text-slate-400 tabular-nums">({projectsCount})</span>
          </button>
        </nav>

        {/* Actions Zone: Language, Help, Auth */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="flex items-center bg-[#0E1324] border border-slate-800 rounded-xl p-0.5"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('ru')}
              aria-pressed={language === 'ru'}
              className={`min-h-[36px] px-2 sm:px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                language === 'ru'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              aria-pressed={language === 'en'}
              className={`min-h-[36px] px-2 sm:px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                language === 'en'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHelp}
            aria-label={t.header.help}
            title={t.header.help}
            className="min-h-[44px] min-w-[44px] sm:px-3 rounded-xl bg-[#0E1324] border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-cyan-400/40 transition-colors flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">{t.header.help}</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={t.header.signOut}
              title={user.email || t.header.signOut}
              className="min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-[#0E1324] border border-slate-800 text-slate-200 hover:text-white hover:border-slate-700 transition-colors flex items-center gap-1.5 sm:gap-2 text-xs font-medium whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-teal-400 text-white flex items-center justify-center text-[11px] font-bold">
                {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden sm:inline max-w-[110px] truncate">
                {user.displayName?.split(' ')[0] || t.header.cloudActive}
              </span>
              <LogOut className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              aria-label={t.header.signIn}
              title={t.header.signIn}
              className="min-h-[44px] min-w-[44px] sm:px-3 rounded-xl bg-gradient-to-r from-indigo-600/90 to-teal-500/90 hover:from-indigo-500 hover:to-teal-400 text-white transition-all flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.header.signIn}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
