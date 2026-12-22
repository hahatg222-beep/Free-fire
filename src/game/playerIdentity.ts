export type AvatarId = 'flame' | 'crosshair' | 'zap' | 'shield' | 'crown' | 'star';
export type FrameColorId = 'gold' | 'cyber' | 'crimson' | 'violet' | 'emerald';

export interface PlayerIdentity {
  nickname: string;
  avatarId: AvatarId;
  frameId: FrameColorId;
  bio: string;
}

export const IDENTITY_STORAGE_KEY = 'lua-tu-do-identity-v1';

export const AVATAR_OPTIONS: Array<{ id: AvatarId; label: string }> = [
  { id: 'flame', label: 'Lửa' },
  { id: 'crosshair', label: 'Xạ thủ' },
  { id: 'zap', label: 'Tia chớp' },
  { id: 'shield', label: 'Chiến giáp' },
  { id: 'crown', label: 'Vương miện' },
  { id: 'star', label: 'Ngôi sao' },
];

export const FRAME_OPTIONS: Array<{
  id: FrameColorId;
  label: string;
  borderHex: string;
  bgHex: string;
  textHex: string;
}> = [
  { id: 'gold', label: 'Vàng', borderHex: '#f59e0b', bgHex: '#2b200d', textHex: '#fde047' },
  { id: 'cyber', label: 'Cyber', borderHex: '#38bdf8', bgHex: '#0d2230', textHex: '#7dd3fc' },
  { id: 'crimson', label: 'Đỏ', borderHex: '#ef4444', bgHex: '#2b1114', textHex: '#fca5a5' },
  { id: 'violet', label: 'Tím', borderHex: '#a855f7', bgHex: '#211133', textHex: '#d8b4fe' },
  { id: 'emerald', label: 'Lục', borderHex: '#22c55e', bgHex: '#0e2818', textHex: '#86efac' },
];

export const DEFAULT_PLAYER_IDENTITY: PlayerIdentity = {
  nickname: 'CHIẾN BINH',
  avatarId: 'flame',
  frameId: 'gold',
  bio: 'Sẵn sàng BOOYAH!',
};

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 18);
  return cleaned.length > 0 ? cleaned : DEFAULT_PLAYER_IDENTITY.nickname;
}

export function sanitizeBio(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 40);
}

export function getFrameOption(frameId: FrameColorId) {
  return FRAME_OPTIONS.find((f) => f.id === frameId) ?? FRAME_OPTIONS[0];
}

export function loadPlayerIdentity(storage?: Pick<Storage, 'getItem'>): PlayerIdentity {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = store?.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLAYER_IDENTITY };
    const parsed = JSON.parse(raw) as Partial<PlayerIdentity>;
    const validAvatar = AVATAR_OPTIONS.some((a) => a.id === parsed.avatarId)
      ? (parsed.avatarId as AvatarId)
      : DEFAULT_PLAYER_IDENTITY.avatarId;
    const validFrame = FRAME_OPTIONS.some((f) => f.id === parsed.frameId)
      ? (parsed.frameId as FrameColorId)
      : DEFAULT_PLAYER_IDENTITY.frameId;
    return {
      nickname: sanitizeNickname(typeof parsed.nickname === 'string' ? parsed.nickname : ''),
      avatarId: validAvatar,
      frameId: validFrame,
      bio: sanitizeBio(
        typeof parsed.bio === 'string' ? parsed.bio : DEFAULT_PLAYER_IDENTITY.bio
      ),
    };
  } catch {
    return { ...DEFAULT_PLAYER_IDENTITY };
  }
}

export function persistPlayerIdentity(
  identity: PlayerIdentity,
  storage?: Pick<Storage, 'setItem'>
): PlayerIdentity {
  const clean: PlayerIdentity = {
    nickname: sanitizeNickname(identity.nickname),
    avatarId: AVATAR_OPTIONS.some((a) => a.id === identity.avatarId)
      ? identity.avatarId
      : DEFAULT_PLAYER_IDENTITY.avatarId,
    frameId: FRAME_OPTIONS.some((f) => f.id === identity.frameId)
      ? identity.frameId
      : DEFAULT_PLAYER_IDENTITY.frameId,
    bio: sanitizeBio(identity.bio),
  };
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}
