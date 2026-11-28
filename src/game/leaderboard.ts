export interface LeaderboardEntry {
  id: string;
  nickname: string;
  elapsedMs: number;
  coins: number;
  totalCoins: number;
  toolsCount: number;
  easyMode: boolean;
  createdAt: number;
}

const STORAGE_KEY = 'ai-power-obby-top10-v1';
const MAX_ENTRIES = 10;

export function loadTop10Leaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LeaderboardEntry =>
          item &&
          typeof item.nickname === 'string' &&
          typeof item.elapsedMs === 'number' &&
          Number.isFinite(item.elapsedMs),
      )
      .sort((a, b) => a.elapsedMs - b.elapsedMs || b.coins - a.coins)
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function saveLeaderboardRecord(entry: Omit<LeaderboardEntry, 'id' | 'createdAt'>): {
  entries: LeaderboardEntry[];
  savedId: string;
  rank: number;
} {
  const cleanNickname = entry.nickname.trim().slice(0, 12) || '익명 히어로';
  const nextItem: LeaderboardEntry = {
    ...entry,
    nickname: cleanNickname,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };

  const current = loadTop10Leaderboard();
  const merged = [...current, nextItem]
    .sort((a, b) => a.elapsedMs - b.elapsedMs || b.coins - a.coins)
    .slice(0, MAX_ENTRIES);

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  const rank = merged.findIndex((item) => item.id === nextItem.id) + 1;
  return { entries: merged, savedId: nextItem.id, rank };
}

export function clearLeaderboardRecords(): LeaderboardEntry[] {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  return [];
}
