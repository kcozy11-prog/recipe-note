import type { BackupPayload, Recipe } from '../types/recipe';
import type { TeaNote } from '../types/tea';
import { SEED_RECIPES } from '../data/seedRecipes';
import { isValidDifficulty } from './recipeClassify';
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

export function getSafeHttpUrl(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function collectRecipePhotoIds(recipes: Recipe[]): string[] {
  const set = new Set<string>();
  for (const recipe of recipes) {
    if (typeof recipe.photoId === 'string' && recipe.photoId.trim()) {
      set.add(recipe.photoId.trim());
    }
    if (Array.isArray(recipe.photoIds)) {
      for (const pid of recipe.photoIds) {
        if (typeof pid === 'string' && pid.trim()) {
          set.add(pid.trim());
        }
      }
    }
  }
  return Array.from(set);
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

  const photoId =
    typeof obj.photoId === 'string' && obj.photoId.trim().length > 0
      ? obj.photoId.trim()
      : undefined;

  const photoIds = Array.isArray(obj.photoIds)
    ? Array.from(
        new Set(
          obj.photoIds
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter(Boolean)
        )
      )
    : [];

  const sourceUrl = getSafeHttpUrl(
    typeof obj.sourceUrl === 'string' ? obj.sourceUrl : undefined
  );

  const sourceSavedAt =
    typeof obj.sourceSavedAt === 'string' && obj.sourceSavedAt.trim().length > 0
      ? obj.sourceSavedAt.trim()
      : undefined;

  const tags = Array.isArray(obj.tags)
    ? Array.from(
        new Set(
          obj.tags
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.replace(/^#+/, '').trim())
            .filter(Boolean)
        )
      )
    : [];

  const reviewNeeded =
    typeof obj.reviewNeeded === 'boolean' ? obj.reviewNeeded : undefined;

  const difficulty = isValidDifficulty(obj.difficulty)
    ? obj.difficulty
    : undefined;

  const coreIngredientCount =
    typeof obj.coreIngredientCount === 'number' &&
    Number.isFinite(obj.coreIngredientCount) &&
    obj.coreIngredientCount >= 0
      ? Math.round(obj.coreIngredientCount)
      : undefined;

  const mainIngredients = Array.isArray(obj.mainIngredients)
    ? Array.from(
        new Set(
          obj.mainIngredients
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter(Boolean)
        )
      )
    : [];

  const styles = Array.isArray(obj.styles)
    ? Array.from(
        new Set(
          obj.styles
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter(Boolean)
        )
      )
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
    ...(photoId ? { photoId } : {}),
    ...(photoIds.length > 0 ? { photoIds } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(sourceSavedAt ? { sourceSavedAt } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(reviewNeeded !== undefined ? { reviewNeeded } : {}),
    ...(difficulty ? { difficulty } : {}),
    ...(coreIngredientCount !== undefined ? { coreIngredientCount } : {}),
    ...(mainIngredients.length > 0 ? { mainIngredients } : {}),
    ...(styles.length > 0 ? { styles } : {}),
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
    if (obj.media && typeof obj.media === 'object' && !Array.isArray(obj.media)) {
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
  const photoIds = Array.from(
    new Set([...collectRecipePhotoIds(recipes), ...collectTeaPhotoIds(teas)])
  );
  const media = await exportMediaMap(photoIds);

  const payload: UnifiedBackupPayload = {
    app: 'recipe-note',
    version: 3,
    exportedAt: new Date().toISOString(),
    recipes,
    teas,
    ...(Object.keys(media).length > 0 ? { media } : {}),
  };

  const filename = getBackupFilename();
  const blob = new Blob([JSON.stringify(payload)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export function generateRecipeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
