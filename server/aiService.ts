import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { ChatMessage, LanguageCode, ProjectFile } from '../src/types/project.ts';
import { applyFileOperations, inferFileLanguage, normalizeFilePath } from '../src/utils/projectFiles.ts';

const ALLOWED_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
]);

export function getConfiguredModel(requestedModel?: string): string {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (requestedModel && ALLOWED_MODELS.has(requestedModel)) {
    return requestedModel;
  }
  if (envModel && envModel.length > 0) {
    return envModel;
  }
  return 'gemini-4-hydrogen';
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`DEADLINE_EXCEEDED: ${label} timed out after ${ms}ms`);
      (err as Error & { statusCode?: number }).statusCode = 503;
      reject(err);
    }, ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callWithModelFallback<T>(
  primaryModel: string,
  runner: (modelName: string) => Promise<T>
): Promise<T> {
  const modelsToTry =
    primaryModel === 'gemini-3.5-flash-lite'
      ? [primaryModel]
      : [primaryModel, 'gemini-3.5-flash-lite'];

  let lastError: unknown;
  for (let i = 0; i < modelsToTry.length; i++) {
    const candidateModel = modelsToTry[i];
    const hasNextFallback = i < modelsToTry.length - 1;
    const timeoutMs = hasNextFallback ? 12000 : 45000;
    try {
      return await withTimeout(runner(candidateModel), timeoutMs, candidateModel);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const statusCode = (err as { statusCode?: number; status?: number })?.statusCode
        ?? (err as { status?: number })?.status;
      const isTransient =
        statusCode === 503 ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('DEADLINE_EXCEEDED') ||
        msg.includes('ECONNRESET');
      if (!isTransient || !hasNextFallback) {
        throw err;
      }
    }
  }
  throw lastError;
}

function extractGeminiHttpError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusCode = (err as { statusCode?: number; status?: number })?.statusCode
    ?? (err as { status?: number })?.status;

  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      message: 'AI service key is not configured on the server.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || statusCode === 403) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || statusCode === 429) {
    return {
      status: 429,
      message: 'AI rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  if (statusCode === 503 || raw.includes('UNAVAILABLE') || raw.includes('503')) {
    return {
      status: 503,
      message: 'The AI model is experiencing temporary high demand. Please try again in a few seconds.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unexpected error communicating with Gemini AI.',
  };
}

export interface GeneratedWebAppResult {
  projectName: string;
  summary: string;
  entryFile: string;
  files: ProjectFile[];
}

export async function generateWebApp(params: {
  prompt: string;
  language: LanguageCode;
  projectName?: string;
  model?: string;
}): Promise<GeneratedWebAppResult> {
  const ai = getGeminiClient();
  const model = getConfiguredModel(params.model);
  const langLabel = params.language === 'ru' ? 'Russian' : 'English';

  const systemInstruction = `You are VEXTON BUILDER's senior full-stack web architect.
Given a user's natural-language description, generate a complete, self-contained, production-quality multi-file WebApp that runs cleanly in a browser sandbox.

Rules:
1. ALWAYS produce multiple well-organized files (do NOT dump everything into a single HTML file):
   - "index.html" (links to "./styles/main.css" and "./scripts/app.js", semantic HTML5, responsive viewport meta tag).
   - "styles/main.css" (polished modern responsive CSS, mobile-friendly touch targets >= 44px, dark/light intentional theme matching the requested app, smooth transitions).
   - "scripts/app.js" (clean interactive vanilla JS with full working functionality—every button, form, state persistence via safe try/catch localStorage wrapper so it never throws in sandboxed iframes, calculations, audio/canvas/animations where applicable).
   - Add additional modular JS/CSS/JSON/SVG/README files when helpful (e.g. "scripts/data.js", "scripts/ui.js", "README.md").
   - If the user asks for backend concepts, include clean client-side simulation/storage for live preview PLUS an optional documented "server/server.example.js" with NO real API keys.
2. NEVER wrap storage calls without try/catch (sandboxed iframes may restrict window.localStorage; provide an in-memory fallback when localStorage throws!).
3. NEVER use external unverified image URLs or placeholder alerts (window.alert is forbidden). Use inline SVGs, CSS gradients, or Canvas graphics.
4. Format all HTML, CSS, and JavaScript cleanly with readable multi-line 2-space indentation (do NOT minify onto a single line).
5. Respond in JSON strictly matching the schema. Write "summary" and "projectName" in ${langLabel} (unless the prompt clearly specifies another brand name).`;

  const userContent = params.projectName
    ? `Project name preference: "${params.projectName}".\nUser request:\n${params.prompt}`
    : `User request:\n${params.prompt}`;

  try {
    const response = await callWithModelFallback(model, (activeModel) =>
      ai.models.generateContent({
        model: activeModel,
        contents: userContent,
        config: {
          systemInstruction,
          ...(activeModel.startsWith('gemini-4-')
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projectName: {
                type: Type.STRING,
                description: 'Concise, catchy project title (2-4 words).',
              },
              summary: {
                type: Type.STRING,
                description: 'Brief summary of the generated WebApp and its features.',
              },
              entryFile: {
                type: Type.STRING,
                description: 'Entry HTML file path, usually "index.html".',
              },
              files: {
                type: Type.ARRAY,
                description: 'All source files for the project.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    path: {
                      type: Type.STRING,
                      description: 'Relative POSIX file path, e.g. "index.html", "styles/main.css", "scripts/app.js".',
                    },
                    content: {
                      type: Type.STRING,
                      description: 'Complete file source code.',
                    },
                  },
                  required: ['path', 'content'],
                },
              },
            },
            required: ['projectName', 'summary', 'entryFile', 'files'],
          },
        },
      })
    );

    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText) as {
      projectName?: string;
      summary?: string;
      entryFile?: string;
      files?: Array<{ path: string; content: string }>;
    };

    if (!parsed.files || parsed.files.length === 0) {
      throw new Error('AI returned an empty file set.');
    }

    const normalizedFiles: ProjectFile[] = parsed.files.map((f) => {
      const safePath = normalizeFilePath(f.path);
      return {
        path: safePath,
        content: f.content,
        language: inferFileLanguage(safePath),
      };
    });

    const entryFile = parsed.entryFile ? normalizeFilePath(parsed.entryFile) : 'index.html';
    return {
      projectName: (parsed.projectName || params.projectName || 'Vexton App').slice(0, 100),
      summary: parsed.summary || 'WebApp generated successfully.',
      entryFile,
      files: normalizedFiles,
    };
  } catch (err) {
    const mapped = extractGeminiHttpError(err);
    const wrapped = new Error(mapped.message);
    (wrapped as Error & { statusCode?: number }).statusCode = mapped.status;
    throw wrapped;
  }
}

export interface ModifiedWebAppResult {
  summary: string;
  files: ProjectFile[];
  changedPaths: string[];
  deletedPaths: string[];
}

export async function modifyWebApp(params: {
  instruction: string;
  currentFiles: ProjectFile[];
  chatHistory: ChatMessage[];
  projectName: string;
  language: LanguageCode;
  model?: string;
}): Promise<ModifiedWebAppResult> {
  const ai = getGeminiClient();
  const model = getConfiguredModel(params.model);
  const langLabel = params.language === 'ru' ? 'Russian' : 'English';

  const systemInstruction = `You are VEXTON BUILDER's senior full-stack software engineer modifying an EXISTING multi-file WebApp.

CRITICAL RULES:
1. INCREMENTAL UPDATES ONLY: Modify the existing project rather than recreating everything from scratch. Preserve all existing features, layout structure, and files unless the user explicitly asks to replace or remove them.
2. You can:
   - Update existing files: you MUST output the COMPLETE, valid, runnable file content for every modified file (NEVER abbreviate with comments like "...existing code..." and NEVER omit existing CSS/HTML/JS rules needed by the app).
   - Create new files (add them to "updatedFiles").
   - Delete obsolete files if requested (list their paths in "deletedPaths"; never delete "index.html").
   - Fix runtime/syntax bugs reported by the user or preview error log.
3. Keep all file references, DOM IDs, and CSS class names consistent across HTML, CSS, and JS.
4. Keep safe try/catch around localStorage so the app works inside a sandboxed iframe.
5. Write "summary" in ${langLabel}, clearly explaining which files were updated, added, or removed.`;

  const historyContext = params.chatHistory
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content}`)
    .join('\n');

  const filesSnapshot = params.currentFiles
    .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
    .join('\n\n');

  const promptPayload = `Project: "${params.projectName}"

Previous Conversation Context:
${historyContext || '(Initial build)'}

Current Project Files:
${filesSnapshot}

User Modification Request:
${params.instruction}`;

  try {
    const response = await callWithModelFallback(model, (activeModel) =>
      ai.models.generateContent({
        model: activeModel,
        contents: promptPayload,
        config: {
          systemInstruction,
          ...(activeModel.startsWith('gemini-4-')
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Concise summary of the modifications made.',
              },
              updatedFiles: {
                type: Type.ARRAY,
                description: 'Only the files that were created or modified, with their complete updated content.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    path: { type: Type.STRING },
                    content: { type: Type.STRING },
                  },
                  required: ['path', 'content'],
                },
              },
              deletedPaths: {
                type: Type.ARRAY,
                description: 'Paths of files to remove from the project, if any.',
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'updatedFiles'],
          },
        },
      })
    );

    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText) as {
      summary?: string;
      updatedFiles?: Array<{ path: string; content: string }>;
      deletedPaths?: string[];
    };

    const incomingFiles: ProjectFile[] = (parsed.updatedFiles ?? []).map((f) => {
      const safePath = normalizeFilePath(f.path);
      return {
        path: safePath,
        content: f.content,
        language: inferFileLanguage(safePath),
      };
    });

    const merged = applyFileOperations(
      params.currentFiles,
      incomingFiles,
      parsed.deletedPaths ?? []
    );

    return {
      summary: parsed.summary || 'Project updated successfully.',
      files: merged.files,
      changedPaths: merged.changedPaths,
      deletedPaths: merged.deletedPaths,
    };
  } catch (err) {
    const mapped = extractGeminiHttpError(err);
    const wrapped = new Error(mapped.message);
    (wrapped as Error & { statusCode?: number }).statusCode = mapped.status;
    throw wrapped;
  }
}
