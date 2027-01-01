import { useState } from 'react';
import { CheckCircle2, Download, History, Loader2, Sparkles, RefreshCw } from 'lucide-react';
import {
  CURRENT_APP_VERSION,
  VERSION_RELEASE_DATE,
  VersionMetadata,
  checkAndApplyUpdates,
  fetchRemoteVersionInfo,
  compareVersions,
  applyWebFrontendUpdate,
} from '../utils/versionCheckService';

interface AppUpdatesSectionProps {
  onNotify: (msg: string) => void;
}

export function AppUpdatesSection({ onNotify }: AppUpdatesSectionProps) {
  const [checking, setChecking] = useState(false);
  const [remoteMeta, setRemoteMeta] = useState<VersionMetadata | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [updatingNow, setUpdatingNow] = useState(false);

  const handleCheckUpdates = async () => {
    setChecking(true);
    try {
      const remote = await fetchRemoteVersionInfo();
      setRemoteMeta(remote);
      if (remote && compareVersions(CURRENT_APP_VERSION, remote.version)) {
        setUpdateAvailable(true);
        setModalOpen(true);
        onNotify(`يتوفر تحديث جديد: الإصدار ${remote.version}`);
      } else {
        setUpdateAvailable(false);
        onNotify(`أنت تستخدم أحدث إصدار (${CURRENT_APP_VERSION}) بالفعل.`);
      }
    } catch {
      onNotify('تعذر التحقق من التحديثات. تحقق من اتصالك بالإنترنت.');
    } finally {
      setChecking(false);
    }
  };

  const handleUpdateNow = async () => {
    setUpdatingNow(true);
    try {
      await checkAndApplyUpdates((msg) => onNotify(msg), (meta) => {
        setRemoteMeta(meta);
        setUpdateAvailable(true);
      });
      onNotify('جاري تحديث ملفات الواجهة والمنطق وتفريغ الكاش القديم...');
      setTimeout(() => {
        applyWebFrontendUpdate();
      }, 1200);
    } catch {
      onNotify('تعذر تنزيل التحديث الشامل حالياً.');
      setUpdatingNow(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
            <History className="h-4 w-4 shrink-0 text-[#146c53]" aria-hidden="true" />
            <span>التحديثات (App Updates)</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#5e736b]">
            الإصدار الحالي: <span className="font-extrabold text-[#0d4f3c]">v{CURRENT_APP_VERSION}</span> (آخر تحديث: {VERSION_RELEASE_DATE})
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={() => void handleCheckUpdates()}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0d4f3c] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#146c53] disabled:opacity-60"
        >
          {checking ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>التحقق من التحديثات</span>
        </button>
      </div>

      {updateAvailable && remoteMeta && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#faf5e7] px-3 py-2 text-[11px] text-[#735613] ring-1 ring-[#e8d7aa]">
          <span className="flex items-center gap-1.5 font-semibold">
            <Sparkles className="h-4 w-4 shrink-0 text-[#b58a29]" aria-hidden="true" />
            <span>متوفر الإصدار v{remoteMeta.version} من GitHub!</span>
          </span>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-lg bg-[#0d4f3c] px-2.5 py-1 text-[10.5px] font-bold text-white"
          >
            عرض التفاصيل
          </button>
        </div>
      )}

      {/* Update Changelog & Confirmation Modal */}
      {modalOpen && remoteMeta && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#0d4f3c]">
              <Sparkles className="h-5 w-5 text-[#c49a3a]" aria-hidden="true" />
              <span>تحديث جديد متاح (v{remoteMeta.version})</span>
            </div>
            <p className="mt-1 text-[11px] text-[#6a7f77]">
              تاريخ الإصدار: {remoteMeta.releaseDate} · مستودع المشروع (loaloa71/UNS)
            </p>

            <div className="mt-3 max-h-48 overflow-y-auto rounded-2xl bg-[#f5faf7] p-3 text-[11px] text-[#283c35] ring-1 ring-[#d6eade]">
              <p className="font-bold text-[#0d4f3c]">ملاحظات التحديث (Changelog):</p>
              <ul className="mt-1.5 list-inside list-disc space-y-1">
                {remoteMeta.changelog.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">{item}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3 rounded-xl bg-[#eef6f2] px-3 py-2 text-[10.5px] font-semibold text-[#0d4f3c]">
              <CheckCircle2 className="inline h-3.5 w-3.5 ml-1 text-[#146c53]" />
              يتم تحديث الواجهة والمنطق بالكامل مع الحفاظ التام على بياناتك وتقدمك المحلي (LocalStorage / IndexedDB).
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={updatingNow}
                onClick={() => void handleUpdateNow()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#0d4f3c] py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#146c53] disabled:opacity-65"
              >
                {updatingNow ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4 text-[#f2dfaa]" aria-hidden="true" />
                )}
                <span>تحديث الآن</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-2xl bg-[#eef3f0] px-4 py-2.5 text-xs font-bold text-[#566b63] hover:bg-[#e0e8e4]"
              >
                لاحقاً
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
