import { FolderKanban, MessageSquareCode, Sparkles } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { ActiveTab } from '../types/project.ts';

interface MobileBottomNavProps {
  t: Translations;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  projectsCount: number;
}

export function MobileBottomNav({
  t,
  activeTab,
  onSelectTab,
  projectsCount,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#070913]/95 backdrop-blur-md border-t border-slate-800/90 pb-safe"
    >
      <div className="grid grid-cols-3 h-16 items-center">
        <button
          type="button"
          onClick={() => onSelectTab('new')}
          className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
            activeTab === 'new' ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-[110px]">
            {t.tabs.new}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('chat')}
          className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
            activeTab === 'chat' ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquareCode className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-[110px]">
            {t.tabs.chat}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('projects')}
          className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
            activeTab === 'projects' ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FolderKanban className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-[120px] tabular-nums">
            {t.tabs.projects} ({projectsCount})
          </span>
        </button>
      </div>
    </nav>
  );
}
