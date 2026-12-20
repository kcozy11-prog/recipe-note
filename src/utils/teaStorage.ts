import type { BrewingPreset, TastingLog, TeaNote } from '../types/tea';
import { SEED_TEAS } from '../data/seedTeas';

const TEAS_KEY = 'kitchen-note:teas:v1';
const TEAS_INITIALIZED_KEY = 'kitchen-note:teas-initialized:v1';

export function loadTeas(): TeaNote[] {
  try {
    const initialized = localStorage.getItem(TEAS_INITIALIZED_KEY);
    const raw = localStorage.getItem(TEAS_KEY);

    if (!initialized && !raw) {
      localStorage.setItem(TEAS_KEY, JSON.stringify(SEED_TEAS));
      localStorage.setItem(TEAS_INITIALIZED_KEY, 'true');
      return SEED_TEAS;
    }

    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item, idx) => normalizeImportedTea(item, idx))
        .filter((item): item is TeaNote => item !== null);
    }
    return [];
  } catch {
    return SEED_TEAS;
  }
}

export function saveTeas(teas: TeaNote[]): void {
  try {
    localStorage.setItem(TEAS_KEY, JSON.stringify(teas));
    localStorage.setItem(TEAS_INITIALIZED_KEY, 'true');
  } catch (err) {
    console.error('차 노트 저장 중 오류가 발생했습니다.', err);
  }
}

function normalizePreset(raw: unknown, index: number): BrewingPreset | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const steepSeconds = Array.isArray(obj.steepSeconds)
    ? obj.steepSeconds
        .map((n) => Math.max(5, Math.round(Number(n))))
        .filter((n) => Number.isFinite(n) && n > 0)
    : [];

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `preset-${Date.now()}-${index}`,
    name:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : `우림 ${index + 1}`,
    leafGrams: typeof obj.leafGrams === 'string' ? obj.leafGrams.trim() : '',
    waterMl: typeof obj.waterMl === 'string' ? obj.waterMl.trim() : '',
    tempC: typeof obj.tempC === 'string' ? obj.tempC.trim() : '',
    rinseSeconds: Math.max(0, Math.round(Number(obj.rinseSeconds) || 0)),
    steepSeconds: steepSeconds.length > 0 ? steepSeconds : [45, 40, 50],
    note: typeof obj.note === 'string' ? obj.note.trim() : '',
  };
}

function normalizeTastingLog(raw: unknown, index: number): TastingLog | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const now = new Date().toISOString();

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `log-${Date.now()}-${index}`,
    date:
      typeof obj.date === 'string' && obj.date.trim()
        ? obj.date.trim()
        : now.slice(0, 10),
    vessel: typeof obj.vessel === 'string' ? obj.vessel.trim() : '',
    brewingSummary:
      typeof obj.brewingSummary === 'string' ? obj.brewingSummary.trim() : '',
    rating: Math.min(5, Math.max(1, Math.round(Number(obj.rating) || 4))),
    flavorTags: Array.isArray(obj.flavorTags)
      ? obj.flavorTags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    memo: typeof obj.memo === 'string' ? obj.memo.trim() : '',
    photoId:
      typeof obj.photoId === 'string' && obj.photoId.trim()
        ? obj.photoId.trim()
        : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
  };
}

export function normalizeImportedTea(candidate: unknown, index: number): TeaNote | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) return null;

  const now = new Date().toISOString();
  const presets = Array.isArray(obj.presets)
    ? obj.presets
        .map((p, i) => normalizePreset(p, i))
        .filter((p): p is BrewingPreset => p !== null)
    : [];

  const tastingLogs = Array.isArray(obj.tastingLogs)
    ? obj.tastingLogs
        .map((l, i) => normalizeTastingLog(l, i))
        .filter((l): l is TastingLog => l !== null)
    : [];

  const repurchaseRaw = obj.repurchase;
  const repurchase =
    repurchaseRaw === 'yes' || repurchaseRaw === 'maybe' || repurchaseRaw === 'no'
      ? repurchaseRaw
      : '';

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `tea-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    teaType:
      typeof obj.teaType === 'string' && obj.teaType.trim()
        ? obj.teaType.trim()
        : '기타',
    origin: typeof obj.origin === 'string' ? obj.origin.trim() : '',
    harvest: typeof obj.harvest === 'string' ? obj.harvest.trim() : '',
    vendor: typeof obj.vendor === 'string' ? obj.vendor.trim() : '',
    weight: typeof obj.weight === 'string' ? obj.weight.trim() : '',
    isFavorite: Boolean(obj.isFavorite),
    repurchase,
    photoId:
      typeof obj.photoId === 'string' && obj.photoId.trim()
        ? obj.photoId.trim()
        : undefined,
    presets:
      presets.length > 0
        ? presets
        : [
            {
              id: `preset-default-${index}`,
              name: '기본 우림',
              leafGrams: '5g',
              waterMl: '120ml',
              tempC: '95℃',
              rinseSeconds: 0,
              steepSeconds: [45, 40, 50],
              note: '',
            },
          ],
    notes: typeof obj.notes === 'string' ? obj.notes.trim() : '',
    tastingLogs,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

export function mergeTeas(existing: TeaNote[], incoming: TeaNote[]): TeaNote[] {
  const map = new Map<string, TeaNote>();
  for (const tea of existing) {
    map.set(tea.id, tea);
  }
  for (const tea of incoming) {
    if (map.has(tea.id)) {
      const prev = map.get(tea.id)!;
      // Merge tasting logs by id so neither side loses logs
      const logMap = new Map<string, TastingLog>();
      for (const l of prev.tastingLogs) logMap.set(l.id, l);
      for (const l of tea.tastingLogs) logMap.set(l.id, l);
      const mergedLogs = Array.from(logMap.values()).sort((a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
      const newer = tea.updatedAt >= prev.updatedAt ? tea : prev;
      map.set(tea.id, { ...newer, tastingLogs: mergedLogs });
    } else {
      map.set(tea.id, tea);
    }
  }
  return Array.from(map.values());
}

export function collectTeaPhotoIds(teas: TeaNote[]): string[] {
  const ids: string[] = [];
  for (const tea of teas) {
    if (tea.photoId) ids.push(tea.photoId);
    for (const log of tea.tastingLogs) {
      if (log.photoId) ids.push(log.photoId);
    }
  }
  return ids;
}

export function generateTeaId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tea-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatSecondsDisplay(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}초`;
  if (s === 0) return `${m}분`;
  return `${m}분 ${s}초`;
}

export function formatTimerClock(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
