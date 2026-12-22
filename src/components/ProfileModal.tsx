import { useState } from 'react';
import { Crosshair, Crown, Flame, Save, Shield, Star, X, Zap } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  FRAME_OPTIONS,
  getFrameOption,
  sanitizeBio,
  sanitizeNickname,
  type AvatarId,
  type PlayerIdentity,
} from '../game/playerIdentity';
import type { SavedStats } from '../game/types';

export function ProfileAvatarGlyph({ id, className, style }: { id: AvatarId; className?: string; style?: React.CSSProperties }) {
  if (id === 'crosshair') return <Crosshair className={className} style={style} />;
  if (id === 'zap') return <Zap className={className} style={style} />;
  if (id === 'shield') return <Shield className={className} style={style} />;
  if (id === 'crown') return <Crown className={className} style={style} />;
  if (id === 'star') return <Star className={className} style={style} />;
  return <Flame className={className} style={style} />;
}

interface ProfileModalProps {
  identity: PlayerIdentity;
  stats: SavedStats;
  rankLabel: string;
  onSave: (next: PlayerIdentity) => void;
  onClose: () => void;
}

export function ProfileModal({ identity, stats, rankLabel, onSave, onClose }: ProfileModalProps) {
  const [nickname, setNickname] = useState(identity.nickname);
  const [avatarId, setAvatarId] = useState<AvatarId>(identity.avatarId);
  const [frameId, setFrameId] = useState(identity.frameId);
  const [bio, setBio] = useState(identity.bio);

  const frame = getFrameOption(frameId);

  const handleSave = () => {
    onSave({
      nickname: sanitizeNickname(nickname),
      avatarId,
      frameId,
      bio: sanitizeBio(bio),
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 select-none"
      style={{ backgroundColor: 'rgba(6, 11, 18, 0.92)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Chỉnh sửa hồ sơ người chơi"
      data-testid="profile-modal"
    >
      <div
        className="flex w-full max-w-[660px] max-h-[94dvh] flex-col overflow-hidden rounded-xl border border-[#f5c451]/55 shadow-2xl"
        style={{ backgroundColor: '#0e1722' }}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 px-3.5 py-2">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-white leading-tight">
              HỒ SƠ CHIẾN BINH
            </h2>
            <p className="text-[10px] text-white/65">
              Tùy chỉnh biệt danh, biểu tượng, khung viền &amp; khẩu hiệu
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-white/20 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-white/85 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
              <span>Đóng</span>
            </button>
            <button
              type="button"
              data-testid="save-profile-btn"
              onClick={handleSave}
              className="flex cursor-pointer items-center gap-1 rounded-md bg-[#f59e0b] px-3 py-1 text-[11px] font-bold text-[#0d141b] hover:bg-[#fbbf24]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Lưu hồ sơ</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[200px_1fr] gap-2.5 overflow-y-auto p-3">
          {/* Left Preview + Career Stats */}
          <div
            className="flex flex-col items-center justify-between gap-2 rounded-lg border border-white/15 p-2.5"
            style={{ backgroundColor: '#111d2a' }}
          >
            <div className="flex flex-col items-center gap-1.5 text-center">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-xl border-2 shadow-lg"
                style={{ borderColor: frame.borderHex, backgroundColor: frame.bgHex }}
              >
                <ProfileAvatarGlyph
                  id={avatarId}
                  className="h-7 w-7"
                  style={{ color: frame.textHex }}
                />
              </div>
              <div className="font-display text-base font-bold tracking-wide text-white break-all">
                {sanitizeNickname(nickname)}
              </div>
              <span
                className="rounded px-2 py-0.5 text-[10px] font-bold"
                style={{ backgroundColor: frame.bgHex, color: frame.textHex, border: `1px solid ${frame.borderHex}` }}
              >
                {rankLabel}
              </span>
              {sanitizeBio(bio) && (
                <p className="max-w-[175px] truncate text-[10px] italic text-white/70">
                  “{sanitizeBio(bio)}”
                </p>
              )}
            </div>

            <div className="grid w-full grid-cols-3 gap-1 border-t border-white/10 pt-2 text-center">
              <div className="rounded bg-white/5 px-1 py-1">
                <div className="font-num text-sm font-bold text-[#fde047] leading-tight">
                  {stats.totalBooyahs}
                </div>
                <div className="text-[8px] font-semibold text-white/60">BOOYAH</div>
              </div>
              <div className="rounded bg-white/5 px-1 py-1">
                <div className="font-num text-sm font-bold text-white leading-tight">
                  {stats.totalKills}
                </div>
                <div className="text-[8px] font-semibold text-white/60">Tổng Hạ</div>
              </div>
              <div className="rounded bg-white/5 px-1 py-1">
                <div className="font-num text-sm font-bold text-sky-300 leading-tight">
                  {stats.bestScore}
                </div>
                <div className="text-[8px] font-semibold text-white/60">Điểm Cao</div>
              </div>
            </div>
          </div>

          {/* Right Form Controls */}
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Biệt danh (tối đa 18 ký tự)
                </span>
                <input
                  type="text"
                  maxLength={18}
                  value={nickname}
                  data-testid="profile-nickname-input"
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Nhập tên nhân vật..."
                  className="rounded-md border border-white/20 bg-[#0b131c] px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#fde047]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Khẩu hiệu (tối đa 40 ký tự)
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={bio}
                  data-testid="profile-bio-input"
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Sẵn sàng BOOYAH!"
                  className="rounded-md border border-white/20 bg-[#0b131c] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </label>
            </div>

            {/* Avatar Picker */}
            <div>
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-white/70">
                Biểu tượng hồ sơ
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {AVATAR_OPTIONS.map((opt) => {
                  const active = avatarId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`avatar-${opt.id}`}
                      onClick={() => setAvatarId(opt.id)}
                      className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 transition-colors ${
                        active
                          ? 'border-[#fde047] bg-[#f59e0b]/25 text-[#fde047]'
                          : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      <ProfileAvatarGlyph id={opt.id} className="h-4 w-4" />
                      <span className="text-[8px] font-bold whitespace-nowrap">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Frame Color Picker */}
            <div>
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-white/70">
                Màu khung viền
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FRAME_OPTIONS.map((opt) => {
                  const active = frameId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`frame-${opt.id}`}
                      onClick={() => setFrameId(opt.id)}
                      className="flex cursor-pointer items-center justify-center gap-1 rounded-md border-2 px-1.5 py-1.5 text-[10px] font-bold transition-transform active:scale-95"
                      style={{
                        borderColor: active ? opt.borderHex : 'rgba(255,255,255,0.16)',
                        backgroundColor: active ? opt.bgHex : 'rgba(255,255,255,0.04)',
                        color: active ? opt.textHex : 'rgba(255,255,255,0.75)',
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: opt.borderHex }}
                      />
                      <span className="whitespace-nowrap">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
