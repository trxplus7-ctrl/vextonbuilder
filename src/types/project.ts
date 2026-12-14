export type LanguageCode = 'ru' | 'en';

export type ProjectStatus = 'draft' | 'completed';

export type FileLanguage =
  | 'html'
  | 'css'
  | 'javascript'
  | 'json'
  | 'markdown'
  | 'svg'
  | 'text';

export interface ProjectFile {
  path: string;
  content: string;
  language: FileLanguage;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  changedPaths?: string[];
  deletedPaths?: string[];
}

export interface ProjectVersion {
  id: string;
  label: string;
  entryFile: string;
  files: ProjectFile[];
  createdAt: string;
}

export interface WebAppProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  entryFile: string;
  status: ProjectStatus;
  files: ProjectFile[];
  messages: ChatMessage[];
  versions: ProjectVersion[];
  createdAt: string;
  updatedAt: string;
  source?: 'cloud' | 'local';
}

export type ActiveTab = 'new' | 'chat' | 'projects';

export type BuildStage =
  | 'idle'
  | 'analyzing'
  | 'generating'
  | 'assembling'
  | 'previewing';
