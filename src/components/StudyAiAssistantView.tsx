import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenText,
  CheckCircle2,
  Copy,
  FileAudio,
  HelpCircle,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  buildAudioChunkPlan,
  formatDurationLabel,
  sliceChunkToBase64,
} from '../utils/audioChunker';
import {
  checkStudyAiHealth,
  generateLectureQuiz,
  LectureChatMessage,
  QuizQuestion,
  sendLectureChat,
  StudyAiHealth,
  summarizeLecture,
  transcribeAudioChunk,
} from '../utils/studyAiApi';

type AssistantSubTab = 'summary' | 'quiz' | 'chat';

const STORAGE_KEYS = {
  transcript: 'uns_study_ai_transcript_v1',
  title: 'uns_study_ai_title_v1',
  summary: 'uns_study_ai_summary_v1',
};

function readStr(key: string, fallback = ''): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

interface StudyAiAssistantViewProps {
  onNotify: (msg: string) => void;
}

export function StudyAiAssistantView({ onNotify }: StudyAiAssistantViewProps) {
  const [health, setHealth] = useState<StudyAiHealth | null>(null);
  const [subTab, setSubTab] = useState<AssistantSubTab>('summary');

  const [lectureTitle, setLectureTitle] = useState<string>(() =>
    readStr(STORAGE_KEYS.title, '')
  );
  const [transcript, setTranscript] = useState<string>(() =>
    readStr(STORAGE_KEYS.transcript, '')
  );
  const [summary, setSummary] = useState<string>(() =>
    readStr(STORAGE_KEYS.summary, '')
  );

  // Audio chunking & transcription state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cancelFlagRef = useRef(false);
  const [transcribing, setTranscribing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [chunkError, setChunkError] = useState<string | null>(null);

  // Summary state
  const [summarizing, setSummarizing] = useState(false);

  // Quiz state
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizCount, setQuizCount] = useState<number>(5);

  // Chat state
  const [chatMessages, setChatMessages] = useState<LectureChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    void checkStudyAiHealth().then(setHealth);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.title, lectureTitle);
      window.localStorage.setItem(STORAGE_KEYS.transcript, transcript);
      window.localStorage.setItem(STORAGE_KEYS.summary, summary);
    } catch {
      // Ignore quota errors
    }
  }, [lectureTitle, transcript, summary]);

  const handleSelectAudioFile = async (file: File | null) => {
    if (!file) return;
    cancelFlagRef.current = false;
    setChunkError(null);
    setTranscribing(true);
    setProgressPct(2);
    setLectureTitle(file.name.replace(/\.[^/.]+$/, ''));
    setProgressLabel('جاري تحليل مدة الملف وتقسيمه إلى أجزاء (30 دقيقة لكل جزء)...');

    try {
      const plan = await buildAudioChunkPlan(file);
      const total = plan.chunks.length;
      const mergedParts: string[] = [];

      setProgressLabel(
        `المدة التقريبية: ${formatDurationLabel(plan.durationSec)} · تم التقسيم إلى ${total} ${
          total === 1 ? 'جزء' : 'أجزاء'
        }`
      );

      for (let i = 0; i < total; i++) {
        if (cancelFlagRef.current) {
          throw new Error('تم إيقاف عملية التفريغ مؤقتاً بناءً على طلبك.');
        }

        const chunk = plan.chunks[i];
        const basePct = Math.round((i / total) * 100);
        setProgressPct(Math.max(4, basePct));
        setProgressLabel(
          `جاري تفريغ الجزء ${i + 1} من ${total} (${formatDurationLabel(
            chunk.startSec
          )} - ${formatDurationLabel(chunk.endSec)})...`
        );

        const dataBase64 = await sliceChunkToBase64(file, chunk);
        const res = await transcribeAudioChunk({
          mimeType: chunk.mimeType,
          dataBase64,
          chunkIndex: i,
          totalChunks: total,
          fileName: file.name,
        });

        const partHeader =
          total > 1
            ? `── الجزء ${i + 1} (${formatDurationLabel(
                chunk.startSec
              )} إلى ${formatDurationLabel(chunk.endSec)}) ──\n`
            : '';
        if (res.transcript) {
          mergedParts.push(`${partHeader}${res.transcript}`);
          setTranscript(mergedParts.join('\n\n'));
        }

        setProgressPct(Math.round(((i + 1) / total) * 100));
      }

      setProgressLabel(`اكتمل التفريغ بنجاح (${total} ${total === 1 ? 'جزء' : 'أجزاء'})`);
      onNotify('تم تفريغ التسجيل الصوتي بالكامل ودمج النص');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذر تفريغ التسجيل الصوتي.';
      setChunkError(msg);
      onNotify(msg);
    } finally {
      setTranscribing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSummarize = async () => {
    if (transcript.trim().length < 20) {
      onNotify('ارفع تسجيلاً صوتياً أو ألصق نص المحاضرة أولاً');
      return;
    }
    setSummarizing(true);
    setChunkError(null);
    try {
      const res = await summarizeLecture({
        transcript,
        title: lectureTitle || 'محاضرة دراسية',
      });
      setSummary(res.summary);
      setSubTab('summary');
      onNotify('تم إنشاء التلخيص بنقاط مرتبة');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر التلخيص حالياً.';
      setChunkError(msg);
      onNotify(msg);
    } finally {
      setSummarizing(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (transcript.trim().length < 30) {
      onNotify('ارفع تسجيلاً صوتياً أو ألصق نص المحاضرة أولاً');
      return;
    }
    setQuizLoading(true);
    setChunkError(null);
    setSelectedAnswers({});
    try {
      const res = await generateLectureQuiz({
        transcript,
        questionCount: quizCount,
      });
      setQuizQuestions(res.questions);
      setSubTab('quiz');
      onNotify(`تم توليد ${res.questions.length} أسئلة تفاعلية`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر توليد الكويز حالياً.';
      setChunkError(msg);
      onNotify(msg);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSendChat = async () => {
    const q = chatInput.trim();
    if (!q || chatLoading) return;

    const nextHistory: LectureChatMessage[] = [
      ...chatMessages,
      { role: 'user', text: q },
    ];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setChunkError(null);

    try {
      const res = await sendLectureChat({
        transcript,
        messages: chatMessages,
        userMessage: q,
      });
      setChatMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر الرد حالياً.';
      setChunkError(msg);
      onNotify(msg);
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotify(`تم نسخ ${label}`);
  };

  const handleClearAll = () => {
    setLectureTitle('');
    setTranscript('');
    setSummary('');
    setQuizQuestions([]);
    setSelectedAnswers({});
    setChatMessages([]);
    setChunkError(null);
    setProgressPct(0);
    setProgressLabel('');
    onNotify('تم مسح مساحة المحاضرة');
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = quizQuestions.reduce((acc, q, idx) => {
    return acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0);
  }, 0);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#176c54] p-4 text-white shadow-[0_14px_30px_-14px_rgba(13,79,60,0.45)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#f3dc9a]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مفرّغ المحاضرات والمساعد الدراسي الذكي</span>
            </div>
            <h3 className="mt-1 text-base font-bold">
              أسلوب NotebookLM & Claude لمذاكرة أعمق
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-white/85">
              يدعم تفريغ التسجيلات الطويلة حتى 6 ساعات فأكثر بالتقسيم التلقائي (30 دقيقة لكل جزء) مع التلخيص والكويز التفاعلي ومحادثة الشرح.
            </p>
          </div>
        </div>

        {health && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-black/20 px-3 py-2 text-[11px] font-semibold ring-1 ring-white/15">
            {health.keysConfigured ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86efac]" aria-hidden="true" />
                <span className="text-white">المساعد الدراسي جاهز</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 shrink-0 text-[#f8e4a8]" aria-hidden="true" />
                <span className="text-[#f8e4a8]">المساعد الدراسي غير متاح حالياً</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Audio Upload & 30-Min Chunking Card */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#eef6f2] text-[#146c53]">
              <FileAudio className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h4 className="text-xs font-bold text-[#172621]">
                رفع تسجيل صوتي طويل للمحاضرة
              </h4>
              <p className="text-[10.5px] text-[#566b63]">
                MP3, M4A, WAV, OGG — تقسيم تلقائي كل 30 دقيقة
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/mp4"
            className="hidden"
            onChange={(e) => void handleSelectAudioFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            disabled={transcribing}
            onClick={() => fileInputRef.current?.click()}
            className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-[#146c53] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-transform active:scale-95 disabled:opacity-60"
          >
            {transcribing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{transcribing ? 'جاري التفريغ' : 'اختر ملفاً'}</span>
          </button>
        </div>

        {/* Live Progress Bar for Multi-Hour Audio */}
        {(transcribing || progressPct > 0) && (
          <div className="mt-3 rounded-2xl bg-[#f3f8f6] p-3 ring-1 ring-[#e2ebe7]">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="truncate text-[#0d4f3c]">{progressLabel}</span>
              <span className="shrink-0 tabular-nums text-[#146c53]">
                {progressPct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#dfebe5]">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#146c53] to-[#268b6d] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {transcribing && (
              <button
                type="button"
                onClick={() => {
                  cancelFlagRef.current = true;
                }}
                className="mt-2 text-[10.5px] font-bold text-[#a02c22] hover:underline"
              >
                إيقاف التفريغ مؤقتاً
              </button>
            )}
          </div>
        )}

        {chunkError && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[#fdeceb] p-3 text-[11px] font-medium text-[#8d241b] ring-1 ring-[#f2c1bc]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{chunkError}</span>
          </div>
        )}

        {/* Merged Transcript Viewer / Manual Paste */}
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-bold text-[#394f47]">
              النص الكامل المدمج للمحاضرة (يمكنك اللصق أو التعديل مباشرة)
            </label>
            <div className="flex items-center gap-1">
              {transcript && (
                <>
                  <button
                    type="button"
                    onClick={() => handleCopyText(transcript, 'نص المحاضرة')}
                    className="flex h-7 items-center gap-1 rounded-lg bg-[#eef6f2] px-2 text-[10px] font-bold text-[#0d4f3c]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>نسخ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    aria-label="مسح الكل"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#fdeceb] text-[#8d241b]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          <input
            type="text"
            value={lectureTitle}
            onChange={(e) => setLectureTitle(e.target.value)}
            placeholder="عنوان المحاضرة أو المادة (اختياري)"
            className="w-full rounded-xl border border-[#e2ebe7] bg-[#f8fbf9] px-3 py-2 text-xs text-[#172621] outline-none focus:border-[#146c53]"
          />

          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={4}
            placeholder="سيظهر هنا النص الكامل بعد تفريغ الأجزاء تلقائياً، أو يمكنك لصق ملاحظاتك هنا لتوليد التلخيص والكويز والمحادثة..."
            className="w-full resize-y rounded-2xl border border-[#e2ebe7] bg-[#f8fbf9] p-3 text-xs leading-relaxed text-[#172621] outline-none focus:border-[#146c53]"
          />
        </div>
      </div>

      {/* Action Tabs: Summary | Quiz | Chat */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#eef3f0] p-1">
        {(
          [
            { id: 'summary', label: 'تلخيص في نقاط', Icon: BookOpenText },
            { id: 'quiz', label: 'كويز تفاعلي', Icon: HelpCircle },
            { id: 'chat', label: 'محادثة الشرح', Icon: MessageSquareText },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-bold transition-colors ${
                active
                  ? 'bg-white text-[#0d4f3c] shadow-sm'
                  : 'text-[#566b63] hover:text-[#172621]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Bullet-Point Summary */}
      {subTab === 'summary' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-[#172621]">
              ملخص المحاضرة للمراجعة السريعة
            </h4>
            <button
              type="button"
              disabled={summarizing}
              onClick={() => void handleSummarize()}
              className="flex items-center gap-1.5 rounded-xl bg-[#0d4f3c] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95 disabled:opacity-60"
            >
              {summarizing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{summary ? 'إعادة التلخيص' : 'تلخيص الآن'}</span>
            </button>
          </div>

          {summary ? (
            <div className="mt-3 space-y-2">
              <div className="whitespace-pre-wrap rounded-2xl bg-[#f5f8f6] p-3.5 text-xs leading-7 text-[#172621] ring-1 ring-[#e2ebe7]">
                {summary}
              </div>
              <button
                type="button"
                onClick={() => handleCopyText(summary, 'الملخص')}
                className="flex items-center gap-1.5 rounded-xl bg-[#eef6f2] px-3 py-1.5 text-[11px] font-bold text-[#0d4f3c]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>نسخ الملخص</span>
              </button>
            </div>
          ) : (
            <p className="mt-3 rounded-2xl bg-[#f5f8f6] px-4 py-6 text-center text-xs text-[#566b63]">
              اضغط على «تلخيص الآن» لتحويل المحاضرة إلى نقاط مركّزة وأهم التعريفات.
            </p>
          )}
        </div>
      )}

      {/* Tab 2: Interactive MCQ Quiz with Grading */}
      {subTab === 'quiz' && (
        <div className="space-y-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-[#172621]">
                اختبار اختيار من متعدد مع التصحيح الفوري
              </h4>
              {quizQuestions.length > 0 && (
                <p className="mt-0.5 text-[10.5px] font-semibold text-[#146c53]">
                  النتيجة: {correctCount} / {quizQuestions.length} (تمت إجابة {answeredCount})
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={quizCount}
                onChange={(e) => setQuizCount(Number(e.target.value))}
                aria-label="عدد الأسئلة"
                className="rounded-xl border border-[#e2ebe7] bg-[#f8fbf9] px-2 py-1.5 text-[11px] font-bold text-[#172621]"
              >
                <option value={3}>3 أسئلة</option>
                <option value={5}>5 أسئلة</option>
                <option value={8}>8 أسئلة</option>
                <option value={10}>10 أسئلة</option>
              </select>
              <button
                type="button"
                disabled={quizLoading}
                onClick={() => void handleGenerateQuiz()}
                className="flex items-center gap-1 rounded-xl bg-[#0d4f3c] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95 disabled:opacity-60"
              >
                {quizLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{quizQuestions.length > 0 ? 'كويز جديد' : 'توليد كويز'}</span>
              </button>
            </div>
          </div>

          {quizQuestions.length === 0 ? (
            <p className="rounded-2xl bg-[#f5f8f6] px-4 py-6 text-center text-xs text-[#566b63]">
              أنشئ اختباراً تفاعلياً من المحاضرة لاختبار فهمك مع شرح الإجابة الصحيحة فوراً.
            </p>
          ) : (
            <div className="space-y-3">
              {quizQuestions.map((q, qIdx) => {
                const picked = selectedAnswers[qIdx];
                const hasAnswered = picked !== undefined;
                return (
                  <div
                    key={qIdx}
                    className="rounded-2xl bg-[#f8fbf9] p-3 ring-1 ring-[#e2ebe7]"
                  >
                    <p className="text-xs font-bold leading-relaxed text-[#172621]">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="mt-2.5 space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = optIdx === q.correctIndex;
                        const isPicked = picked === optIdx;
                        let cls =
                          'bg-white text-[#172621] ring-1 ring-[#e2ebe7] hover:bg-[#eef6f2]';
                        if (hasAnswered) {
                          if (isCorrect) {
                            cls =
                              'bg-[#e6f5ee] text-[#0c5d41] ring-1 ring-[#146c53]/40 font-bold';
                          } else if (isPicked) {
                            cls =
                              'bg-[#fdeceb] text-[#8d241b] ring-1 ring-[#f2c1bc]';
                          } else {
                            cls = 'bg-white/60 text-[#788c84] ring-1 ring-[#e2ebe7]';
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={hasAnswered}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [qIdx]: optIdx,
                              }))
                            }
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right text-[11.5px] transition-colors ${cls}`}
                          >
                            <span>{opt}</span>
                            {hasAnswered && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#146c53]" />
                            )}
                            {hasAnswered && isPicked && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-[#a02c22]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {hasAnswered && q.explanation && (
                      <p className="mt-2 rounded-xl bg-[#faf4e4] px-3 py-2 text-[11px] leading-relaxed text-[#5e4714] ring-1 ring-[#eadcb6]">
                        <strong>التوضيح:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Grounded Lecture Chat */}
      {subTab === 'chat' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
          <h4 className="text-xs font-bold text-[#172621]">
            محادثة لشرح أفكار المحاضرة
          </h4>
          <p className="mt-0.5 text-[10.5px] text-[#566b63]">
            اسأل عن أي نقطة صعبة، أو اطلب أمثلة مبسّطة وأسئلة مراجعة.
          </p>

          <div className="mobile-scroll mt-3 max-h-64 space-y-2 overflow-y-auto rounded-2xl bg-[#f5f8f6] p-3 ring-1 ring-[#e2ebe7]">
            {chatMessages.length === 0 ? (
              <div className="space-y-2 py-2 text-center">
                <p className="text-[11px] text-[#566b63]">
                  جرّب أحد هذه الأسئلة السريعة:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {[
                    'اشرح لي الفكرة الرئيسية بأسلوب بسيط',
                    'ما أهم 3 نقاط قد تأتي في الامتحان؟',
                    'أعطني مثالاً عملياً على ما ورد في المحاضرة',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setChatInput(prompt)}
                      className="rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#0d4f3c] ring-1 ring-[#e2ebe7] hover:bg-[#eef6f2]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-start' : 'justify-end'
                  }`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#146c53] text-white'
                        : 'bg-white text-[#172621] ring-1 ring-[#e2ebe7]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))
            )}
            {chatLoading && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#146c53]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>جاري صياغة الشرح...</span>
              </div>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSendChat();
              }}
              placeholder="اكتب سؤالك عن المحاضرة..."
              className="flex-1 rounded-2xl border border-[#e2ebe7] bg-[#f8fbf9] px-3 py-2.5 text-xs text-[#172621] outline-none focus:border-[#146c53]"
            />
            <button
              type="button"
              disabled={chatLoading || !chatInput.trim()}
              onClick={() => void handleSendChat()}
              aria-label="إرسال السؤال"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0d4f3c] text-white shadow-sm active:scale-95 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
