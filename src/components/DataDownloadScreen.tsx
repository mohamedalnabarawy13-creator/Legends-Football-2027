import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudDownload, Pause, Play, RefreshCw, Wifi, AlertTriangle, ShieldCheck } from 'lucide-react';
import { BrandCrest } from './BrandCrest';
import type { DownloadedPackMeta, Language } from '../game/types';

interface ManifestPack {
  id: string;
  required: boolean;
  version: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  sizeBytes: number;
  sha256: string;
}

type PackStatus = 'pending' | 'downloading' | 'completed' | 'failed';

interface PackRowState {
  meta: ManifestPack;
  status: PackStatus;
  loadedBytes: number;
  error?: string;
}

interface DataDownloadScreenProps {
  language: Language;
  existingPacks: Record<string, DownloadedPackMeta>;
  wifiOnly: boolean;
  onToggleWifiOnly: (v: boolean) => void;
  onPackCompleted: (meta: DownloadedPackMeta) => void;
  onAllReady: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (window.crypto?.subtle) {
    const hash = await window.crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export const DataDownloadScreen: React.FC<DataDownloadScreenProps> = ({
  language,
  existingPacks,
  wifiOnly,
  onToggleWifiOnly,
  onPackCompleted,
  onAllReady,
}) => {
  const isAr = language === 'ar';
  const [rows, setRows] = useState<PackRowState[]>([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [recommendedBytes, setRecommendedBytes] = useState(0);
  const [speedBps, setSpeedBps] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [started, setStarted] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const loadManifest = useCallback(async () => {
    setManifestError(null);
    try {
      const res = await fetch('/api/packs/manifest');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = (await res.json()) as {
        totalBytes: number;
        recommendedFreeSpaceBytes: number;
        packs: ManifestPack[];
      };
      setTotalBytes(data.totalBytes);
      setRecommendedBytes(data.recommendedFreeSpaceBytes);
      const mapped: PackRowState[] = data.packs.map((p) => {
        const already = existingPacks[p.id];
        const upToDate = already && already.version === p.version && already.sha256 === p.sha256;
        return {
          meta: p,
          status: upToDate ? 'completed' : 'pending',
          loadedBytes: upToDate ? p.sizeBytes : 0,
        };
      });
      setRows(mapped);
    } catch (e) {
      setManifestError(e instanceof Error ? e.message : 'Network error');
    }
  }, [existingPacks]);

  useEffect(() => {
    void loadManifest();
    const onOnline = () => setIsOffline(false);
    const onOff = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOff);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOff);
      abortRef.current?.abort();
    };
  }, [loadManifest]);

  const downloadSinglePack = useCallback(
    async (pack: ManifestPack): Promise<boolean> => {
      const controller = new AbortController();
      abortRef.current = controller;

      setRows((prev) =>
        prev.map((r) => (r.meta.id === pack.id ? { ...r, status: 'downloading', error: undefined } : r))
      );

      try {
        const startedAt = performance.now();
        const res = await fetch(`/api/packs/${encodeURIComponent(pack.id)}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const serverSha = res.headers.get('X-Pack-Sha256') || pack.sha256;
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;

        while (true) {
          if (pausedRef.current) {
            controller.abort();
            return false;
          }
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            const elapsedSec = Math.max(0.05, (performance.now() - startedAt) / 1000);
            setSpeedBps(received / elapsedSec);
            setRows((prev) =>
              prev.map((r) => (r.meta.id === pack.id ? { ...r, loadedBytes: received } : r))
            );
          }
        }

        // Assemble and verify SHA-256 checksum integrity!
        const merged = new Uint8Array(received);
        let offset = 0;
        for (const ch of chunks) {
          merged.set(ch, offset);
          offset += ch.byteLength;
        }
        const localSha = await computeSha256Hex(merged.buffer);
        if (localSha && serverSha && localSha !== serverSha) {
          throw new Error(isAr ? 'فشل التحقق من سلامة الملف (SHA-256)' : 'SHA-256 integrity mismatch');
        }

        const doneMeta: DownloadedPackMeta = {
          id: pack.id,
          version: pack.version,
          sha256: serverSha,
          sizeBytes: received,
          downloadedAt: new Date().toISOString(),
        };
        onPackCompleted(doneMeta);

        setRows((prev) =>
          prev.map((r) =>
            r.meta.id === pack.id ? { ...r, status: 'completed', loadedBytes: pack.sizeBytes } : r
          )
        );
        return true;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setRows((prev) =>
            prev.map((r) => (r.meta.id === pack.id ? { ...r, status: 'pending' } : r))
          );
          return false;
        }
        setRows((prev) =>
          prev.map((r) =>
            r.meta.id === pack.id
              ? {
                  ...r,
                  status: 'failed',
                  error: err instanceof Error ? err.message : 'Download failed',
                }
              : r
          )
        );
        return false;
      }
    },
    [isAr, onPackCompleted]
  );

  // Sequential queue honoring pause/resume & skipping already-complete packs
  useEffect(() => {
    if (!started || paused || rows.length === 0) return;
    const next = rows.find((r) => r.status === 'pending');
    if (!next) {
      const allDone = rows.every((r) => r.status === 'completed');
      if (allDone) {
        const t = window.setTimeout(() => onAllReady(), 550);
        return () => window.clearTimeout(t);
      }
      return;
    }

    let cancelled = false;
    void (async () => {
      if (!cancelled) {
        await downloadSinglePack(next.meta);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [started, paused, rows, downloadSinglePack, onAllReady]);

  // Auto-skip immediately if all packs are already downloaded & verified!
  useEffect(() => {
    if (rows.length > 0 && rows.every((r) => r.status === 'completed') && !started) {
      const t = window.setTimeout(() => onAllReady(), 380);
      return () => window.clearTimeout(t);
    }
  }, [rows, started, onAllReady]);

  const downloadedBytes = rows.reduce((sum, r) => sum + Math.min(r.loadedBytes, r.meta.sizeBytes), 0);
  const remainingBytes = Math.max(0, totalBytes - downloadedBytes);
  const overallPct = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
  const completedCount = rows.filter((r) => r.status === 'completed').length;
  const hasFailed = rows.some((r) => r.status === 'failed');

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 bg-[#040812] text-white flex flex-col justify-between safe-pad overflow-hidden"
    >
      {/* Stadium backdrop scrim */}
      <img
        src="/src/assets/images/hero_stadium_night_1798712645676.jpg"
        alt="Stadium"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040812]/90 via-[#061126]/85 to-[#040812]/95 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-3">
          <BrandCrest size={38} />
          <div className="hidden sm:block h-6 w-px bg-white/15" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
              {isAr ? 'تجهيز وتنزيل بيانات اللعبة الأساسية' : 'Initial Game Data Preparation'}
            </h2>
            <p className="text-xs text-[#94a3b8]">
              {isAr
                ? `المساحة الموصى بها: ${formatBytes(recommendedBytes)} · فحص سلامة SHA-256 تلقائي`
                : `Recommended free space: ${formatBytes(recommendedBytes)} · Automatic SHA-256 check`}
            </p>
          </div>
        </div>

        <button
          onClick={() => onToggleWifiOnly(!wifiOnly)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
            wifiOnly
              ? 'bg-[#22a7ff]/20 border-[#38bdf8] text-[#63c5ff]'
              : 'bg-white/5 border-white/15 text-[#c8d4e3]'
          }`}
        >
          <Wifi className="w-3.5 h-3.5" />
          <span>{wifiOnly ? (isAr ? 'Wi-Fi فقط' : 'Wi-Fi Only') : isAr ? 'Wi-Fi + بيانات' : 'Wi-Fi + Mobile'}</span>
        </button>
      </div>

      {/* Offline or manifest alert */}
      {(isOffline || manifestError) && (
        <div className="relative z-10 mt-2 px-3 py-2 rounded-lg bg-red-950/70 border border-red-500/40 flex items-center justify-between text-xs text-red-100">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {isOffline
              ? isAr
                ? 'تم انقطاع الإنترنت. تم حفظ جميع الحزم المكتملة ولن يُعاد تنزيلها.'
                : 'Internet disconnected. Completed packs are safely preserved.'
              : manifestError}
          </span>
          <button
            onClick={() => void loadManifest()}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            {isAr ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* Packs list grid (compact for landscape viewport) */}
      <div className="relative z-10 flex-1 my-2.5 overflow-y-auto fl-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 content-start pr-1">
        {rows.map((row) => {
          const pct = row.meta.sizeBytes > 0 ? Math.min(100, Math.round((row.loadedBytes / row.meta.sizeBytes) * 100)) : 0;
          return (
            <div
              key={row.meta.id}
              className={`rounded-xl p-2.5 border transition ${
                row.status === 'completed'
                  ? 'bg-[#0b1f38]/80 border-[#22a7ff]/40'
                  : row.status === 'failed'
                  ? 'bg-red-950/50 border-red-500/45'
                  : row.status === 'downloading'
                  ? 'bg-[#0d2445]/90 border-[#f4c430]/70'
                  : 'bg-[#071124]/80 border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {isAr ? row.meta.nameAr : row.meta.nameEn}
                  </div>
                  <div className="text-[11px] text-[#94a3b8] truncate">
                    {isAr ? row.meta.descAr : row.meta.descEn}
                  </div>
                </div>
                {row.status === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#22c55e] shrink-0" />
                ) : row.status === 'failed' ? (
                  <button
                    onClick={() => void downloadSinglePack(row.meta)}
                    className="p-1 rounded bg-red-500/20 hover:bg-red-500/40 cursor-pointer shrink-0"
                    title={isAr ? 'إعادة المحاولة' : 'Retry'}
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-red-300" />
                  </button>
                ) : (
                  <CloudDownload
                    className={`w-4 h-4 shrink-0 ${
                      row.status === 'downloading' ? 'text-[#f4c430]' : 'text-[#64748b]'
                    }`}
                  />
                )}
              </div>

              <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    row.status === 'completed'
                      ? 'bg-[#22c55e]'
                      : row.status === 'failed'
                      ? 'bg-red-500'
                      : 'bg-gradient-to-r from-[#22a7ff] to-[#63c5ff]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-1 flex items-center justify-between text-[10px] font-num text-[#cbd5e1]">
                <span>
                  {row.status === 'completed'
                    ? isAr ? 'اكتملت ✓' : 'Completed'
                    : row.status === 'downloading'
                    ? isAr ? 'جارٍ التنزيل...' : 'Downloading...'
                    : row.status === 'failed'
                    ? isAr ? 'فشلت' : 'Failed'
                    : isAr ? 'لم تبدأ' : 'Pending'}
                </span>
                <span>
                  {formatBytes(row.loadedBytes)} / {formatBytes(row.meta.sizeBytes)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom progress & actions */}
      <div className="relative z-10 fl-panel rounded-xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
              {isAr
                ? `التقدم الكلي: ${overallPct}% (${completedCount}/${rows.length} حزمة)`
                : `Overall: ${overallPct}% (${completedCount}/${rows.length} packs)`}
            </span>
            <span className="font-num text-[#94a3b8]">
              {speedBps > 0 && started && !paused ? `${formatBytes(speedBps)}/s · ` : ''}
              {isAr ? `متبقي ${formatBytes(remainingBytes)}` : `${formatBytes(remainingBytes)} left`}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1b72e8] via-[#22a7ff] to-[#63c5ff] transition-all duration-200"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!started ? (
            <button
              onClick={() => {
                setStarted(true);
                setPaused(false);
              }}
              disabled={rows.length === 0}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1b72e8] to-[#22a7ff] text-white font-bold text-sm fl-gold-ring flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CloudDownload className="w-4 h-4" />
              <span>{isAr ? 'بدء التنزيل والتجهيز' : 'Start Download'}</span>
            </button>
          ) : (
            <button
              onClick={() => setPaused((p) => !p)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{paused ? (isAr ? 'استكمال' : 'Resume') : isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
            </button>
          )}
          {hasFailed && (
            <button
              onClick={() => {
                const failed = rows.filter((r) => r.status === 'failed');
                failed.forEach((f) => void downloadSinglePack(f.meta));
              }}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
            >
              {isAr ? 'إعادة الفاشلة' : 'Retry Failed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
