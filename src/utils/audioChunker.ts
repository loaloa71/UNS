export const THIRTY_MINUTES_SEC = 30 * 60;
const MAX_CHUNK_BYTES = 18 * 1024 * 1024; // Keeps base64 payload comfortably under server/model limits

export interface AudioChunkDescriptor {
  index: number;
  totalChunks: number;
  startSec: number;
  endSec: number;
  startByte: number;
  endByte: number;
  mimeType: string;
}

export interface AudioPlan {
  durationSec: number;
  totalBytes: number;
  mimeType: string;
  chunks: AudioChunkDescriptor[];
}

export function detectAudioDurationSec(file: File): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';

    const finish = (seconds: number) => {
      URL.revokeObjectURL(objectUrl);
      audio.removeAttribute('src');
      resolve(seconds);
    };

    const timer = window.setTimeout(() => {
      // Safe fallback based on typical ~64kbps voice lecture bitrate if metadata is unreadable
      const estimated = Math.max(60, Math.round(file.size / 8000));
      finish(estimated);
    }, 6000);

    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const d = audio.duration;
      if (Number.isFinite(d) && d > 0) {
        finish(Math.ceil(d));
      } else {
        finish(Math.max(60, Math.round(file.size / 8000)));
      }
    };

    audio.onerror = () => {
      window.clearTimeout(timer);
      finish(Math.max(60, Math.round(file.size / 8000)));
    };

    audio.src = objectUrl;
  });
}

function normalizeAudioMimeType(file: File): string {
  const type = (file.type || '').split(';')[0].trim().toLowerCase();
  if (type.startsWith('audio/') || type.startsWith('video/')) {
    return type;
  }
  const name = file.name.toLowerCase();
  if (name.endsWith('.wav')) return 'audio/wav';
  if (name.endsWith('.m4a') || name.endsWith('.mp4')) return 'audio/mp4';
  if (name.endsWith('.ogg') || name.endsWith('.opus')) return 'audio/ogg';
  if (name.endsWith('.webm')) return 'audio/webm';
  if (name.endsWith('.flac')) return 'audio/flac';
  if (name.endsWith('.aac')) return 'audio/aac';
  return 'audio/mp3';
}

/**
 * Plans memory-safe sequential 30-minute audio chunks (supports 6+ hour lectures).
 * Caps each slice at both 30 minutes and 18 MB so the browser never crashes from decoding.
 */
export async function buildAudioChunkPlan(file: File): Promise<AudioPlan> {
  const durationSec = await detectAudioDurationSec(file);
  const mimeType = normalizeAudioMimeType(file);
  const totalBytes = file.size;

  const chunksByTime = Math.max(1, Math.ceil(durationSec / THIRTY_MINUTES_SEC));
  const chunksBySize = Math.max(1, Math.ceil(totalBytes / MAX_CHUNK_BYTES));
  const totalChunks = Math.max(chunksByTime, chunksBySize);

  const chunks: AudioChunkDescriptor[] = [];
  for (let i = 0; i < totalChunks; i++) {
    const startByte = Math.floor((totalBytes * i) / totalChunks);
    const endByte =
      i === totalChunks - 1
        ? totalBytes
        : Math.floor((totalBytes * (i + 1)) / totalChunks);
    const startSec = Math.floor((durationSec * i) / totalChunks);
    const endSec =
      i === totalChunks - 1
        ? durationSec
        : Math.floor((durationSec * (i + 1)) / totalChunks);

    chunks.push({
      index: i,
      totalChunks,
      startSec,
      endSec,
      startByte,
      endByte,
      mimeType,
    });
  }

  return { durationSec, totalBytes, mimeType, chunks };
}

export function sliceChunkToBase64(
  file: File,
  chunk: AudioChunkDescriptor
): Promise<string> {
  const sliced = file.slice(chunk.startByte, chunk.endByte, chunk.mimeType);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('تعذر قراءة بيانات المقطع الصوتي.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('فشل تجهيز المقطع الصوتي للإرسال.'));
    reader.readAsDataURL(sliced);
  });
}

export function formatDurationLabel(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}س ${String(mins).padStart(2, '0')}د`;
  }
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }
  return `0:${String(secs).padStart(2, '0')}`;
}
