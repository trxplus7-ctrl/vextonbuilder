import type { LanguageCode } from '../types/project.ts';

export interface Translations {
  brandTitle: string;
  brandSubtitle: string;
  tabs: {
    new: string;
    chat: string;
    projects: string;
  };
  header: {
    help: string;
    signIn: string;
    signOut: string;
    cloudActive: string;
    localMode: string;
  };
  home: {
    heroTitle: string;
    heroLead: string;
    promptLabel: string;
    promptPlaceholder: string;
    examplesHeading: string;
    examples: string[];
    createButton: string;
    creatingLabel: string;
    stages: {
      analyzing: string;
      generating: string;
      assembling: string;
      previewing: string;
    };
    activeProjectBanner: string;
    openActiveProject: string;
  };
  editor: {
    back: string;
    save: string;
    saved: string;
    saving: string;
    download: string;
    refreshPreview: string;
    fullscreen: string;
    exitFullscreen: string;
    renameTooltip: string;
    viewTabs: {
      preview: string;
      files: string;
      versions: string;
    };
    modifyPlaceholder: string;
    modifyExamples: string[];
    updateButton: string;
    updatingButton: string;
    finishButton: string;
    finishedBadge: string;
    errorBannerTitle: string;
    fixWithAi: string;
    fileTreeTitle: string;
    newFile: string;
    newFilePrompt: string;
    deleteFile: string;
    restoreVersion: string;
    noVersions: string;
    downloadMenu: {
      html: string;
      css: string;
      js: string;
      zip: string;
      zipSubtitle: string;
    };
  };
  chat: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    goToNew: string;
    openPreview: string;
    filesUpdated: string;
    filesDeleted: string;
  };
  projects: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    createFirst: string;
    open: string;
    rename: string;
    duplicate: string;
    delete: string;
    confirmDelete: string;
    cancel: string;
    confirm: string;
    filesCount: string;
    versionsCount: string;
    updatedLabel: string;
    statusDraft: string;
    statusCompleted: string;
    cloudSyncNote: string;
    syncLocalNow: string;
  };
  help: {
    title: string;
    close: string;
    steps: Array<{ title: string; body: string }>;
    securityTitle: string;
    securityBody: string;
  };
  errors: {
    emptyPrompt: string;
    emptyInstruction: string;
    requestFailed: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  ru: {
    brandTitle: 'VEXTON BUILDER',
    brandSubtitle: 'AI WEBAPP CREATOR',
    tabs: {
      new: 'Новая задача',
      chat: 'Чат / Изменения',
      projects: 'Сохранённые проекты',
    },
    header: {
      help: 'Справка',
      signIn: 'Войти',
      signOut: 'Выйти',
      cloudActive: 'Облако',
      localMode: 'Локально',
    },
    home: {
      heroTitle: 'Опишите идею — получите готовый WebApp',
      heroLead: 'Опишите функциональность обычным текстом. AI спроектирует структуру файлов, напишет HTML, CSS и JavaScript и сразу запустит интерактивный предпросмотр.',
      promptLabel: 'Описание приложения',
      promptPlaceholder: 'Опишите свой WebApp...',
      examplesHeading: 'Быстрые примеры',
      examples: [
        'Создай красивый калькулятор.',
        'Создай приложение для заметок.',
        'Создай музыкальный плеер.',
        'Создай футбольный менеджер.',
        'Создай интернет-магазин.',
      ],
      createButton: 'СОЗДАТЬ WEBAPP',
      creatingLabel: 'Создаётся ваш WebApp...',
      stages: {
        analyzing: 'Анализ вашего запроса и архитектуры...',
        generating: 'Генерация HTML, CSS, JavaScript и модулей...',
        assembling: 'Сборка структуры файлов проекта...',
        previewing: 'Запуск интерактивного предпросмотра...',
      },
      activeProjectBanner: 'Открыт активный проект:',
      openActiveProject: 'Вернуться в редактор',
    },
    editor: {
      back: 'Назад',
      save: 'Сохранить',
      saved: 'Сохранено',
      saving: 'Сохранение...',
      download: 'Скачать',
      refreshPreview: 'Обновить',
      fullscreen: 'На весь экран',
      exitFullscreen: 'Свернуть',
      renameTooltip: 'Переименовать проект',
      viewTabs: {
        preview: 'Preview',
        files: 'Файлы и код',
        versions: 'Версии',
      },
      modifyPlaceholder: 'Что хотите изменить?',
      modifyExamples: [
        'Измени цвет приложения.',
        'Добавь регистрацию.',
        'Добавь новые кнопки.',
        'Исправь ошибку.',
        'Измени дизайн.',
        'Добавь новую функцию.',
      ],
      updateButton: 'ОБНОВИТЬ ПРОГРАММУ',
      updatingButton: 'Обновление кода...',
      finishButton: 'ЗАВЕРШИТЬ WEBAPP',
      finishedBadge: 'Готово к экспорту',
      errorBannerTitle: 'Ошибка в предпросмотре',
      fixWithAi: 'Исправить с AI',
      fileTreeTitle: 'Файлы проекта',
      newFile: 'Новый файл',
      newFilePrompt: 'Путь к файлу (например: scripts/helpers.js)',
      deleteFile: 'Удалить файл',
      restoreVersion: 'Восстановить',
      noVersions: 'Предыдущие версии появятся после первого изменения проекта.',
      downloadMenu: {
        html: 'Скачать HTML',
        css: 'Скачать CSS',
        js: 'Скачать JavaScript',
        zip: 'Полный ZIP-архив',
        zipSubtitle: 'Все файлы и структура папок',
      },
    },
    chat: {
      title: 'Чат и история изменений',
      subtitle: 'Контекст всех запросов к AI сохраняется для точных доработок существующего приложения.',
      emptyTitle: 'Нет активного проекта',
      emptyBody: 'Создайте новое приложение на главной вкладке или откройте сохранённый проект.',
      goToNew: 'Создать приложение',
      openPreview: 'Открыть Preview',
      filesUpdated: 'Обновлено файлов',
      filesDeleted: 'Удалено файлов',
    },
    projects: {
      title: 'Сохранённые проекты',
      subtitle: 'Открывайте, переименовывайте, дублируйте и продолжайте разработку ваших WebApp.',
      searchPlaceholder: 'Поиск проектов...',
      emptyTitle: 'Пока нет сохранённых проектов',
      emptyBody: 'Создайте свой первый WebApp с помощью AI, и он автоматически появится здесь.',
      createFirst: 'Создать первый WebApp',
      open: 'Открыть',
      rename: 'Переименовать',
      duplicate: 'Копия',
      delete: 'Удалить',
      confirmDelete: 'Удалить проект?',
      cancel: 'Отмена',
      confirm: 'Удалить',
      filesCount: 'файлов',
      versionsCount: 'версий',
      updatedLabel: 'Обновлён',
      statusDraft: 'В работе',
      statusCompleted: 'Завершён',
      cloudSyncNote: 'Войдите через Google, чтобы синхронизировать проекты между устройствами и защитить личное хранилище.',
      syncLocalNow: 'Перенести локальные проекты в облако',
    },
    help: {
      title: 'Справка — VEXTON BUILDER',
      close: 'Закрыть',
      steps: [
        {
          title: '1. Опишите WebApp',
          body: 'Напишите задачу своими словами или выберите готовый пример. AI создаст многофайловую структуру (HTML, CSS, JavaScript).',
        },
        {
          title: '2. Тестируйте в Preview',
          body: 'Все кнопки, формы и скрипты запускаются в изолированной среде предпросмотра прямо в окне редактора.',
        },
        {
          title: '3. Дорабатывайте по шагам',
          body: 'Используйте поле «Что хотите изменить?» внизу. AI обновляет существующие файлы и сохраняет предыдущие версии для отката.',
        },
        {
          title: '4. Сохраняйте и скачивайте',
          body: 'Экспортируйте отдельные HTML/CSS/JS файлы или полный ZIP-архив проекта без секретных ключей.',
        },
      ],
      securityTitle: 'Безопасность и изоляция',
      securityBody: 'API-ключ AI используется только на сервере. Код предпросмотра запускается в изолированном sandbox-контейнере, а проекты привязаны к вашему аккаунту.',
    },
    errors: {
      emptyPrompt: 'Пожалуйста, опишите приложение перед запуском генерации.',
      emptyInstruction: 'Введите описание изменений для обновления программы.',
      requestFailed: 'Не удалось выполнить запрос к AI.',
    },
  },
  en: {
    brandTitle: 'VEXTON BUILDER',
    brandSubtitle: 'AI WEBAPP CREATOR',
    tabs: {
      new: 'New Task',
      chat: 'Chat / Changes',
      projects: 'Saved Projects',
    },
    header: {
      help: 'Help',
      signIn: 'Sign in',
      signOut: 'Sign out',
      cloudActive: 'Cloud',
      localMode: 'Local',
    },
    home: {
      heroTitle: 'Describe your idea — launch a working WebApp',
      heroLead: 'Explain what you need in plain language. AI plans the project files, writes HTML, CSS, and JavaScript, and launches an interactive preview.',
      promptLabel: 'App description',
      promptPlaceholder: 'Describe your WebApp...',
      examplesHeading: 'Quick examples',
      examples: [
        'Create a sleek scientific calculator.',
        'Create a notes app with folders.',
        'Create an interactive music player.',
        'Create a football team manager.',
        'Create a modern online store.',
      ],
      createButton: 'CREATE WEBAPP',
      creatingLabel: 'Building your WebApp...',
      stages: {
        analyzing: 'Analyzing your prompt and architecture...',
        generating: 'Generating HTML, CSS, JavaScript, and modules...',
        assembling: 'Assembling project file structure...',
        previewing: 'Launching interactive preview...',
      },
      activeProjectBanner: 'Active project ready:',
      openActiveProject: 'Return to editor',
    },
    editor: {
      back: 'Back',
      save: 'Save',
      saved: 'Saved',
      saving: 'Saving...',
      download: 'Download',
      refreshPreview: 'Refresh',
      fullscreen: 'Fullscreen',
      exitFullscreen: 'Exit fullscreen',
      renameTooltip: 'Rename project',
      viewTabs: {
        preview: 'Preview',
        files: 'Files & Code',
        versions: 'Versions',
      },
      modifyPlaceholder: 'What would you like to change?',
      modifyExamples: [
        'Change the app color palette.',
        'Add user sign-up flow.',
        'Add new action buttons.',
        'Fix runtime error.',
        'Redesign the layout.',
        'Add a new feature.',
      ],
      updateButton: 'UPDATE PROGRAM',
      updatingButton: 'Updating code...',
      finishButton: 'FINISH WEBAPP',
      finishedBadge: 'Ready to export',
      errorBannerTitle: 'Preview runtime error',
      fixWithAi: 'Fix with AI',
      fileTreeTitle: 'Project files',
      newFile: 'New file',
      newFilePrompt: 'File path (e.g. scripts/helpers.js)',
      deleteFile: 'Delete file',
      restoreVersion: 'Restore',
      noVersions: 'Previous working versions appear here after your first update.',
      downloadMenu: {
        html: 'Download HTML',
        css: 'Download CSS',
        js: 'Download JavaScript',
        zip: 'Full ZIP Archive',
        zipSubtitle: 'All source files and folder tree',
      },
    },
    chat: {
      title: 'Chat & Modification History',
      subtitle: 'All AI turns stay in context so updates preserve your existing files and features.',
      emptyTitle: 'No active project',
      emptyBody: 'Start a new WebApp on the main tab or open one of your saved projects.',
      goToNew: 'Create WebApp',
      openPreview: 'Open Preview',
      filesUpdated: 'Files updated',
      filesDeleted: 'Files deleted',
    },
    projects: {
      title: 'Saved Projects',
      subtitle: 'Open, rename, duplicate, and continue iterating on your WebApps.',
      searchPlaceholder: 'Search projects...',
      emptyTitle: 'No saved projects yet',
      emptyBody: 'Generate your first WebApp with AI and it will appear here automatically.',
      createFirst: 'Create first WebApp',
      open: 'Open',
      rename: 'Rename',
      duplicate: 'Duplicate',
      delete: 'Delete',
      confirmDelete: 'Delete project?',
      cancel: 'Cancel',
      confirm: 'Delete',
      filesCount: 'files',
      versionsCount: 'versions',
      updatedLabel: 'Updated',
      statusDraft: 'In progress',
      statusCompleted: 'Completed',
      cloudSyncNote: 'Sign in with Google to sync projects across devices in your private cloud workspace.',
      syncLocalNow: 'Sync local projects to cloud',
    },
    help: {
      title: 'Help — VEXTON BUILDER',
      close: 'Close',
      steps: [
        {
          title: '1. Describe your WebApp',
          body: 'Write what you want in plain text or pick an example. AI builds a multi-file project (HTML, CSS, JavaScript).',
        },
        {
          title: '2. Test in Preview',
          body: 'Buttons, forms, and scripts execute inside an isolated sandbox preview directly inside the editor.',
        },
        {
          title: '3. Iterate incrementally',
          body: 'Use the bottom modification bar to request changes. AI edits existing files while preserving working versions.',
        },
        {
          title: '4. Save and export',
          body: 'Download individual HTML/CSS/JS files or export a complete multi-folder ZIP archive.',
        },
      ],
      securityTitle: 'Security & Isolation',
      securityBody: 'AI keys stay strictly on the server. Preview runs in a sandboxed iframe, and cloud projects are isolated per signed-in user.',
    },
    errors: {
      emptyPrompt: 'Please describe your WebApp before generating.',
      emptyInstruction: 'Enter what you want to change first.',
      requestFailed: 'AI request failed.',
    },
  },
};
