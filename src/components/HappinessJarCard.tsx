import { useState } from 'react';
import { Copy, Download, Image as ImageIcon, RefreshCw, Share2, X } from 'lucide-react';
import { HappinessMessage } from '../types';

interface HappinessJarCardProps {
  message: HappinessMessage;
  onNextMessage: () => void;
  onNotify: (msg: string) => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function generateMessageImageDataUrl(
  message: HappinessMessage
): Promise<string> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }

  // Serene emerald-to-deep-teal gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, size, size);
  bgGrad.addColorStop(0, '#faf6ea');
  bgGrad.addColorStop(0.5, '#f2f7f4');
  bgGrad.addColorStop(1, '#e3efe9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Inner refined card surface
  const pad = 76;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, 48);
  ctx.fill();

  // Subtle gold double border
  ctx.strokeStyle = 'rgba(196, 154, 58, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad + 22, pad + 22, size - (pad + 22) * 2, size - (pad + 22) * 2, 34);
  ctx.stroke();

  // Corner decorative arcs
  ctx.strokeStyle = 'rgba(20, 108, 83, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size / 2, pad + 128, 34, 0, Math.PI * 2);
  ctx.stroke();

  // Kind kicker text
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#9b7722';
  ctx.font = '600 30px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`رسالة اليوم · ${message.kind}`, size / 2, pad + 130);

  // Main Arabic text (Amiri)
  ctx.fillStyle = '#0d4f3c';
  ctx.font = '700 58px "Amiri", Georgia, serif';
  const mainLines = wrapCanvasText(ctx, message.text, size - 290);
  const mainLineHeight = 104;
  const startY = size / 2 - ((mainLines.length - 1) * mainLineHeight) / 2 - 48;

  mainLines.forEach((ln, i) => {
    ctx.fillText(ln, size / 2, startY + i * mainLineHeight);
  });

  // Thin divider line
  const divY = startY + mainLines.length * mainLineHeight + 10;
  ctx.strokeStyle = 'rgba(196, 154, 58, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(size / 2 - 90, divY);
  ctx.lineTo(size / 2 + 90, divY);
  ctx.stroke();

  // Note text
  ctx.fillStyle = '#475e56';
  ctx.font = '400 31px "IBM Plex Sans Arabic", sans-serif';
  const noteLines = wrapCanvasText(ctx, message.note, size - 320);
  noteLines.forEach((ln, i) => {
    ctx.fillText(ln, size / 2, divY + 58 + i * 50);
  });

  // Source line
  ctx.fillStyle = '#146c53';
  ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(message.source, size / 2, size - pad - 118);

  // Brand footer
  ctx.fillStyle = '#8b9d96';
  ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('[ أُنْـس | UNS] — رفيقك اليومي للذكر والصلاة', size / 2, size - pad - 62);

  return canvas.toDataURL('image/png');
}

export function HappinessJarCard({
  message,
  onNextMessage,
  onNotify,
}: HappinessJarCardProps) {
  const [spinning, setSpinning] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const shareText = `${message.text}\n\n${message.note}\n— ${message.source}\n\nعبر تطبيق [ أُنْـس | UNS]`;

  const handleNext = () => {
    setSpinning(true);
    setPreviewUrl(null);
    onNextMessage();
    window.setTimeout(() => setSpinning(false), 320);
  };

  const handleOpenShare = async () => {
    setShareOpen(true);
    setGenerating(true);
    try {
      const url = await generateMessageImageDataUrl(message);
      setPreviewUrl(url);
    } catch {
      setPreviewUrl(null);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyText = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: shareText });
        setShareOpen(false);
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(shareText);
      onNotify('تم نسخ الرسالة لمشاركتها');
    } catch {
      onNotify('تعذّر النسخ التلقائي');
    }
    setShareOpen(false);
  };

  const handleDownloadImage = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = `sakina-message-${message.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('تم حفظ صورة الرسالة على جهازك');
  };

  return (
    <>
      <section
        aria-label="رسالة اليوم وبرطمان السعادة"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-bl from-[#fffdf7] via-[#fbf5e4] to-[#f2f7f4] p-5 shadow-[0_8px_26px_-12px_rgba(140,106,28,0.2)] ring-1 ring-[#eadcb6]"
      >
        {/* Subtle decorative geometric arc */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute -top-6 -left-6 h-28 w-28 text-[#c49a3a]/16"
          fill="none"
        >
          <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="60" cy="60" r="32" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 4" />
        </svg>

        <div className="relative z-10">
          {/* Header row: clean unboxed metadata */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-[#8c6a1c]">
                برطمان السعادة
              </span>
              <span className="text-[#c9b37e]" aria-hidden="true">·</span>
              <span className="font-medium text-[#5e6e67]">
                {message.kind}
              </span>
            </div>

            <span className="text-[11px] font-medium text-[#6e7e77]">
              رسالة اليوم
            </span>
          </div>

          {/* Comforting Message Body */}
          <div className="mt-3.5 text-center">
            <p className="font-quran text-[22px] font-bold leading-[1.85] text-[#0d4f3c]">
              {message.text}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#4f645c]">
              {message.note}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold text-[#9a7622]">
              {message.source}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-4 flex items-center gap-2 border-t border-[#ece0c0] pt-3">
            <button
              type="button"
              onClick={handleNext}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#146c53] px-3 text-xs font-semibold text-white shadow-[0_4px_12px_-4px_rgba(20,108,83,0.4)] transition-colors hover:bg-[#0f5a44] active:scale-[0.98]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  spinning ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
              <span>رسالة جديدة</span>
            </button>

            <button
              type="button"
              onClick={handleOpenShare}
              className="flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-[#8c6a1c] shadow-sm ring-1 ring-[#e6d6aa] transition-colors hover:bg-[#fffaf0] active:scale-[0.98]"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مشاركة</span>
            </button>
          </div>
        </div>
      </section>

      {/* Share Sheet: Copy Text OR Download as Calligraphy Image */}
      {shareOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#0a2920]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="مشاركة رسالة اليوم"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="animate-sheet-up w-full max-h-[88%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-7 pt-3 shadow-[0_-12px_40px_-10px_rgba(13,79,60,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#d4dfd9]" />

            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#172621]">
                مشاركة رسالة اليوم
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="إغلاق نافذة المشاركة"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#566b63] hover:bg-[#f2f6f4]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Live Image Preview */}
            <div className="mt-4 overflow-hidden rounded-2xl bg-[#f5f8f6] ring-1 ring-[#e2ebe7]">
              {generating ? (
                <div className="flex aspect-square w-full items-center justify-center text-xs font-medium text-[#566b63]">
                  جاري تجهيز البطاقة...
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="معاينة بطاقة رسالة اليوم"
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[#566b63]">
                  <ImageIcon className="h-6 w-6 text-[#c49a3a]" aria-hidden="true" />
                  <span>يمكنك نسخ النص ومشاركته مباشرة.</span>
                </div>
              )}
            </div>

            {/* Share Buttons */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={!previewUrl}
                className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-[#146c53] text-xs font-semibold text-white transition-colors hover:bg-[#0f5a44] disabled:opacity-45"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>حفظ كصورة</span>
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-[#faf4e4] text-xs font-semibold text-[#8c6a1c] transition-colors hover:bg-[#f2e6c6]"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>نسخ النص</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
