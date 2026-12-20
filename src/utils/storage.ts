import type { BackupPayload, Recipe } from '../types/recipe';
import type { TeaNote } from '../types/tea';
import { SEED_RECIPES } from '../data/seedRecipes';
import { collectTeaPhotoIds, normalizeImportedTea } from './teaStorage';
import { exportMediaMap } from './mediaStore';

const RECIPES_KEY = 'kitchen-note:recipes:v1';
const INITIALIZED_KEY = 'kitchen-note:initialized:v1';
const CHECKLIST_KEY = 'kitchen-note:checklist:v1';

export interface UnifiedBackupPayload extends BackupPayload {
  teas?: TeaNote[];
  media?: Record<string, string>;
}

export interface ParsedBackupResult {
  recipes: Recipe[];
  teas: TeaNote[];
  media?: Record<string, string>;
}

export function loadRecipes(): Recipe[] {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    const raw = localStorage.getItem(RECIPES_KEY);

    if (!initialized && !raw) {
      localStorage.setItem(RECIPES_KEY, JSON.stringify(SEED_RECIPES));
      localStorage.setItem(INITIALIZED_KEY, 'true');
      return SEED_RECIPES;
    }

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isValidRecipe);
    }
    return [];
  } catch {
    return SEED_RECIPES;
  }
}

export function saveRecipes(recipes: Recipe[]): void {
  try {
    localStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch (err) {
    console.error('레시피 저장 중 오류가 발생했습니다.', err);
  }
}

export function loadCheckedIngredients(recipeId: string): number[] {
  try {
    const raw = localStorage.getItem(CHECKLIST_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, number[]>;
    const list = map[recipeId];
    return Array.isArray(list) ? list.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function saveCheckedIngredients(recipeId: string, indices: number[]): void {
  try {
    const raw = localStorage.getItem(CHECKLIST_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number[]>) : {};
    map[recipeId] = indices;
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors for ephemeral checklist state
  }
}

export function clearCheckedIngredients(recipeId: string): void {
  saveCheckedIngredients(recipeId, []);
}

export function isValidRecipe(candidate: unknown): candidate is Recipe {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.title === 'string' &&
    obj.title.trim().length > 0 &&
    Array.isArray(obj.ingredients) &&
    Array.isArray(obj.steps)
  );
}

export function normalizeImportedRecipe(candidate: unknown, index: number): Recipe | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title) return null;

  const now = new Date().toISOString();
  const ingredients = Array.isArray(obj.ingredients)
    ? obj.ingredients.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const steps = Array.isArray(obj.steps)
    ? obj.steps.map((item) => String(item).trim()).filter(Boolean)
    : [];

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim()
        : `imported-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    category:
      typeof obj.category === 'string' && obj.category.trim().length > 0
        ? obj.category.trim()
        : '기타',
    cookTime: typeof obj.cookTime === 'string' ? obj.cookTime.trim() : '',
    servings: typeof obj.servings === 'string' ? obj.servings.trim() : '',
    ingredients,
    steps,
    memo: typeof obj.memo === 'string' ? obj.memo.trim() : '',
    isFavorite: Boolean(obj.isFavorite),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

export function parseUnifiedBackupJson(text: string): ParsedBackupResult {
  const parsed = JSON.parse(text) as unknown;

  let rawRecipes: unknown[] = [];
  let rawTeas: unknown[] = [];
  let media: Record<string, string> | undefined;

  if (Array.isArray(parsed)) {
    rawRecipes = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as {
      recipes?: unknown;
      teas?: unknown;
      media?: unknown;
    };
    if (Array.isArray(obj.recipes)) rawRecipes = obj.recipes;
    if (Array.isArray(obj.teas)) rawTeas = obj.teas;
    if (obj.media && typeof obj.media === 'object') {
      media = obj.media as Record<string, string>;
    }
  } else {
    throw new Error('올바른 JSON 백업 형식이 아닙니다.');
  }

  const recipes = rawRecipes
    .map((item, idx) => normalizeImportedRecipe(item, idx))
    .filter((item): item is Recipe => item !== null);

  const teas = rawTeas
    .map((item, idx) => normalizeImportedTea(item, idx))
    .filter((item): item is TeaNote => item !== null);

  if (recipes.length === 0 && teas.length === 0) {
    throw new Error('가져올 수 있는 유효한 요리 레시피 또는 차 노트가 없습니다.');
  }

  return { recipes, teas, media };
}

export function mergeRecipes(existing: Recipe[], incoming: Recipe[]): Recipe[] {
  const map = new Map<string, Recipe>();
  for (const recipe of existing) {
    map.set(recipe.id, recipe);
  }
  for (const recipe of incoming) {
    if (map.has(recipe.id)) {
      const prev = map.get(recipe.id)!;
      map.set(recipe.id, recipe.updatedAt >= prev.updatedAt ? recipe : prev);
    } else {
      map.set(recipe.id, recipe);
    }
  }
  return Array.from(map.values());
}

export function getBackupFilename(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `recipe-note-backup-${y}-${m}-${d}.json`;
}

export async function downloadUnifiedBackupJson(
  recipes: Recipe[],
  teas: TeaNote[]
): Promise<string> {
  const photoIds = collectTeaPhotoIds(teas);
  const media = await exportMediaMap(photoIds);

  const payload: UnifiedBackupPayload = {
    app: 'recipe-note',
    version: 2,
    exportedAt: new Date().toISOString(),
    recipes,
    teas,
    ...(Object.keys(media).length > 0 ? { media } : {}),
  };

  const filename = getBackupFilename();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}

export function generateRecipeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
