import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, MessageCircle, Send } from 'lucide-react';
import {
  loadLocalRoomMessages,
  saveLocalRoomMessages,
  sendRoomChatMessageCloud,
  StudentProfile,
  StudyChatMessage,
  subscribeRoomChatCloud,
} from '../utils/studySocialService';

const QUICK_MESSAGES = [
  'بالتوفيق للجميع',
  'أتممت جزءاً من هدفي',
  'ناخد استراحة 5 د؟',
  'عندي سؤال في الدرس',
];

interface StudyRoomChatPanelProps {
  roomCode: string;
  profile: StudentProfile;
  isCloudConnected: boolean;
  muted: boolean;
  onToggleMute: () => void;
  darkSurface?: boolean;
  compact?: boolean;
  onNotify: (msg: string) => void;
}

export function StudyRoomChatPanel({
  roomCode,
  profile,
  isCloudConnected,
  muted,
  onToggleMute,
  darkSurface = false,
  compact = false,
  onNotify,
}: StudyRoomChatPanelProps) {
  const [messages, setMessages] = useState<StudyChatMessage[]>(() =>
    isCloudConnected ? [] : loadLocalRoomMessages(roomCode)
  );
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);

  // Subscribe to real-time Firestore chat OR local storage messages
  useEffect(() => {
    if (!roomCode) return;
    if (isCloudConnected) {
      return subscribeRoomChatCloud(roomCode, (items) => {
        if (!muted && items.length > prevCountRef.current && prevCountRef.current > 0) {
          const last = items[items.length - 1];
          if (last && last.senderUid !== profile.uid) {
            onNotify(`رسالة جديدة من ${last.senderName}`);
          }
        }
        prevCountRef.current = items.length;
        setMessages(items);
      });
    } else {
      const local = loadLocalRoomMessages(roomCode);
      setMessages(local);
      prevCountRef.current = local.length;
    }
  }, [roomCode, isCloudConnected, muted, profile.uid, onNotify]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const sendMessage = async (
    rawText: string,
    kind: 'chat' | 'break_note' | 'quick' = 'chat'
  ) => {
    const clean = rawText.trim().slice(0, 500);
    if (!clean || sending) return;
    setSending(true);
    setDraft('');

    try {
      if (isCloudConnected) {
        await sendRoomChatMessageCloud({
          roomCode,
          senderUid: profile.uid,
          senderName: profile.displayName,
          text: clean,
          kind,
        });
      } else {
        const nextMsg: StudyChatMessage = {
          id: `local-${Date.now()}`,
          senderUid: profile.uid,
          senderName: profile.displayName,
          text: clean,
          kind,
          createdAtMs: Date.now(),
        };
        setMessages((prev) => {
          const updated = [...prev, nextMsg];
          saveLocalRoomMessages(roomCode, updated);
          return updated;
        });
      }
    } catch {
      onNotify('تعذر إرسال الرسالة الآن، تحقق من الاتصال');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className={`overflow-hidden rounded-2xl ${
        darkSurface
          ? 'bg-black/30 text-white ring-1 ring-white/15'
          : 'bg-white text-[#172621] shadow-sm ring-1 ring-[#e2ebe7]'
      }`}
    >
      {/* Header with Mute Toggle during Focus Time */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 ${
          darkSurface ? 'border-b border-white/10' : 'border-b border-[#eef3f0]'
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <MessageCircle
            className={`h-3.5 w-3.5 ${darkSurface ? 'text-[#f3dc9a]' : 'text-[#146c53]'}`}
            aria-hidden="true"
          />
          <span>شات الجروب</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
              darkSurface ? 'bg-white/10 text-white/80' : 'bg-[#eef6f2] text-[#0d4f3c]'
            }`}
          >
            {isCloudConnected ? 'مباشر' : 'محلي'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
            muted
              ? darkSurface
                ? 'bg-[#e4c678]/20 text-[#f3dc9a]'
                : 'bg-[#faf4e4] text-[#7d5d14]'
              : darkSurface
                ? 'bg-white/10 text-white/85'
                : 'bg-[#eef6f2] text-[#0d4f3c]'
          }`}
        >
          {muted ? (
            <>
              <BellOff className="h-3 w-3" aria-hidden="true" />
              <span>مكتوم</span>
            </>
          ) : (
            <>
              <Bell className="h-3 w-3" aria-hidden="true" />
              <span>كتم للتركيز</span>
            </>
          )}
        </button>
      </div>

      {/* Messages Thread */}
      <div
        className={`mobile-scroll space-y-2 overflow-y-auto px-3 py-2.5 ${
          compact ? 'max-h-36' : 'max-h-56'
        }`}
      >
        {messages.length === 0 ? (
          <p
            className={`py-4 text-center text-[11px] ${
              darkSurface ? 'text-white/60' : 'text-[#6a7f77]'
            }`}
          >
            ابدأ النقاش أو شارك سؤالاً مع أصدقائك داخل الغرفة
          </p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderUid === profile.uid;
            const timeText = new Date(msg.createdAtMs).toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${mine ? 'items-start' : 'items-end'}`}
              >
                <span
                  className={`mb-0.5 text-[9.5px] font-semibold ${
                    darkSurface ? 'text-white/55' : 'text-[#6a7f77]'
                  }`}
                >
                  {mine ? 'أنت' : msg.senderName} · {timeText}
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed ${
                    mine
                      ? darkSurface
                        ? 'bg-[#e4c678] text-[#0c2d23] font-medium'
                        : 'bg-[#146c53] text-white'
                      : darkSurface
                        ? 'bg-white/12 text-white'
                        : 'bg-[#f3f8f6] text-[#172621]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Chips */}
      <div
        className={`flex gap-1.5 overflow-x-auto px-2.5 pb-1.5 pt-1 mobile-scroll ${
          darkSurface ? 'border-t border-white/10' : 'border-t border-[#f0f4f2]'
        }`}
      >
        {QUICK_MESSAGES.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(chip, 'quick')}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
              darkSurface
                ? 'bg-white/10 text-white/85 hover:bg-white/20'
                : 'bg-[#f3f8f6] text-[#0d4f3c] hover:bg-[#e5f1ec]'
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Composer */}
      <div className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-1">
        <input
          type="text"
          value={draft}
          maxLength={500}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void sendMessage(draft, 'chat');
          }}
          placeholder={muted ? 'الرسائل مكتومة مؤقتاً للتركيز...' : 'اكتب رسالة أو سؤالاً...'}
          className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none ${
            darkSurface
              ? 'border-white/15 bg-black/25 text-white placeholder:text-white/50 focus:border-[#e4c678]'
              : 'border-[#e2ebe7] bg-[#f8fbf9] text-[#172621] placeholder:text-[#788c84] focus:border-[#146c53]'
          }`}
        />
        <button
          type="button"
          disabled={sending || !draft.trim()}
          onClick={() => void sendMessage(draft, 'chat')}
          aria-label="إرسال"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform active:scale-95 disabled:opacity-50 ${
            darkSurface
              ? 'bg-[#e4c678] text-[#0c2d23]'
              : 'bg-[#0d4f3c] text-white'
          }`}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
