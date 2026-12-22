import type { RunSummary } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onOpenSettings, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 14, 20, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Tạm dừng"
    >
      <div
        className="w-full max-w-sm rounded-lg border border-white/20 p-6 text-center shadow-2xl"
        style={{ backgroundColor: '#121d27' }}
      >
        <h2 className="font-display text-3xl font-bold tracking-wide text-white">Tạm dừng</h2>
        <p className="mt-1 text-xs text-white/65">Trận đấu đã được đóng băng</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="font-display cursor-pointer rounded-md bg-[#f59e0b] py-2.5 text-base font-bold text-[#0d141b] hover:bg-[#fbbf24] transition-colors"
          >
            Tiếp tục
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="cursor-pointer rounded-md border border-[#38bdf8]/45 bg-[#0f293b] py-2.5 text-sm font-semibold text-sky-200 hover:bg-[#173a52] transition-colors"
          >
            Cài đặt &amp; Tùy chỉnh nút
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="cursor-pointer rounded-md border border-white/20 bg-white/5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
          >
            Chơi lại
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="cursor-pointer rounded-md border border-white/15 py-2 text-sm font-semibold text-white/75 hover:text-white transition-colors"
          >
            Về sảnh chờ
          </button>
        </div>
      </div>
    </div>
  );
}

interface EndModalProps {
  summary: RunSummary;
  onReplay: () => void;
  onTitle: () => void;
}

export function EndModal({ summary, onReplay, onTitle }: EndModalProps) {
  const isClash = summary.mode === 'clash';
  const headline = summary.won
    ? isClash
      ? 'CHIẾN THẮNG!'
      : 'BOOYAH!'
    : isClash
      ? 'THUA TRẬN'
      : 'BỊ HẠ GỤC';
  const subtitle = isClash
    ? 'ĐỐI KHÁNG 4V4 · THÁP ĐỒNG HỒ'
    : `HẠNG #${summary.rank} / 12`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 14, 20, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={headline}
    >
      <div
        className={`w-full max-w-md rounded-lg border-2 p-7 text-center shadow-2xl ${
          summary.won ? 'border-[#f59e0b]' : 'border-red-500/70'
        }`}
        style={{ backgroundColor: '#111b24' }}
      >
        <div className="font-display text-sm font-bold tracking-[0.2em] text-white/75">
          {subtitle}
        </div>
        <h2
          className={`font-display mt-1 text-5xl font-bold tracking-wider ${
            summary.won ? 'text-[#fde047]' : 'text-red-400'
          }`}
        >
          {headline}
        </h2>

        <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#f59e0b]/60 bg-[#2a200d] px-4 py-1.5">
          <span className="h-3 w-3 rounded-full bg-[#fde047] ring-2 ring-[#b45309]" aria-hidden="true" />
          <span className="font-num text-sm font-bold text-[#fde047]">
            +{summary.goldEarned} Xu
          </span>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-md bg-white/5 py-3 px-2 border border-white/10">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Hạ gục</div>
            <div className="font-num mt-1 text-2xl font-bold text-white">{summary.kills}</div>
          </div>
          <div className="rounded-md bg-white/5 py-3 px-2 border border-white/10">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Sát thương</div>
            <div className="font-num mt-1 text-2xl font-bold text-amber-300">{summary.damageDealt}</div>
          </div>
          <div className="rounded-md bg-white/5 py-3 px-2 border border-white/10">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Headshot</div>
            <div className="font-num mt-1 text-2xl font-bold text-[#fde047]">{summary.headshots}</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-3 text-xs font-semibold text-white/75 font-num">
          <span>Điểm: {summary.score}</span>
          <span aria-hidden="true" className="text-white/30">·</span>
          <span>Kỷ lục: {summary.bestScore}</span>
          <span aria-hidden="true" className="text-white/30">·</span>
          <span>Thời gian: {summary.survivalTime}s</span>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onReplay}
            className="font-display cursor-pointer rounded-md border-2 border-[#fef08a] bg-[#f59e0b] py-3 text-lg font-bold tracking-wide text-[#0d141b] hover:bg-[#fbbf24] transition-colors"
          >
            Chơi lại
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="cursor-pointer rounded-md border border-white/20 py-2 text-sm font-semibold text-white/80 hover:text-white transition-colors"
          >
            Về sảnh chờ
          </button>
        </div>
      </div>
    </div>
  );
}
