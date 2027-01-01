import { resolveApiUrl } from './apiBase';

export interface StudyAiHealth {
  ok: boolean;
  model: string;
  keysConfigured: boolean;
  keyCount: number;
  healthyKeyCount?: number;
  coolingDownCount?: number;
  rotationActive: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LectureChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(resolveApiUrl(url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `تعذر إتمام الطلب (${res.status}).`);
  }
  return data;
}

export async function checkStudyAiHealth(): Promise<StudyAiHealth> {
  try {
    const res = await fetch(resolveApiUrl('/api/study/health'));
    if (!res.ok) {
      return {
        ok: false,
        model: 'gemini-2.5-flash',
        keysConfigured: false,
        keyCount: 0,
        rotationActive: false,
      };
    }
    return (await res.json()) as StudyAiHealth;
  } catch {
    return {
      ok: false,
      model: 'gemini-2.5-flash',
      keysConfigured: false,
      keyCount: 0,
      rotationActive: false,
    };
  }
}

export function transcribeAudioChunk(payload: {
  mimeType: string;
  dataBase64: string;
  chunkIndex: number;
  totalChunks: number;
  fileName: string;
}): Promise<{ transcript: string; keySlotUsed: number; poolSize: number }> {
  return postJson('/api/study/transcribe-chunk', payload);
}

export function summarizeLecture(payload: {
  transcript: string;
  title?: string;
}): Promise<{ summary: string; keySlotUsed: number; poolSize: number }> {
  return postJson('/api/study/summarize', payload);
}

export function generateLectureQuiz(payload: {
  transcript: string;
  questionCount?: number;
}): Promise<{ questions: QuizQuestion[]; keySlotUsed: number; poolSize: number }> {
  return postJson('/api/study/quiz', payload);
}

export function sendLectureChat(payload: {
  transcript: string;
  messages: LectureChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; keySlotUsed: number; poolSize: number }> {
  return postJson('/api/study/chat', payload);
}
