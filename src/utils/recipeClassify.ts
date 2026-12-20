import type {
  IngredientCountFilter,
  Recipe,
  RecipeDifficulty,
} from '../types/recipe';

export const DIFFICULTY_BADGE_CLASSES: Record<RecipeDifficulty, string> = {
  easy: 'border border-[#CFE0D2] bg-[#EDF5EE] text-[#3E6346]',
  normal: 'border border-[#E2DAD0] bg-[#F4F0EA] text-[#665F56]',
  special: 'border border-[#EED3BE] bg-[#FBF0E7] text-[#9E5629]',
};

/**
 * 조리시간 문자열에서 기준(최소) 소요 시간을 분 단위로 추출한다.
 * 예: "15분" -> 15, "1시간 20분" -> 80, "2~3분" -> 2, "1시간 반" -> 90, "30초" -> 1
 */
export function parseCookMinutes(cookTime: string): number | null {
  if (!cookTime) return null;
  const trimmed = cookTime.trim();
  if (!trimmed) return null;

  let normalized = trimmed.replace(/\s+/g, ' ');

  // "5분~10분", "1시간~1시간 30분"처럼 앞쪽 구간에 이미 단위가 붙어 있으면 앞쪽 구간만 사용한다.
  const rangeParts = normalized.split(/[~–—-]/);
  if (rangeParts.length > 1 && /(?:시간|분|초)\s*$/.test(rangeParts[0].trim())) {
    normalized = rangeParts[0].trim();
  } else {
    // "2~3분", "1~2시간", "1시간 20~30분"처럼 숫자 범위 뒤에 단위가 오는 경우 최소값만 사용한다.
    normalized = normalized.replace(
      /(\d+(?:\.\d+)?)\s*[~–—-]\s*\d+(?:\.\d+)?(?=\s*(?:시간|분|초))/g,
      '$1'
    );
  }

  let totalMinutes = 0;
  let matched = false;

  const halfHourMatch = /(\d+(?:\.\d+)?)\s*시간\s*반/.exec(normalized);
  if (halfHourMatch) {
    totalMinutes += Number(halfHourMatch[1]) * 60 + 30;
    matched = true;
  } else {
    const hourMatch = /(\d+(?:\.\d+)?)\s*시간/.exec(normalized);
    if (hourMatch) {
      totalMinutes += Number(hourMatch[1]) * 60;
      matched = true;
    }
  }

  const minuteMatch = /(\d+(?:\.\d+)?)\s*분/.exec(normalized);
  if (minuteMatch) {
    totalMinutes += Number(minuteMatch[1]);
    matched = true;
  }

  if (!matched) {
    const secondMatch = /(\d+(?:\.\d+)?)\s*초/.exec(normalized);
    if (secondMatch) {
      totalMinutes = Number(secondMatch[1]) / 60;
      matched = true;
    }
  }

  if (!matched || !Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return null;
  }

  return Math.max(1, Math.round(totalMinutes));
}

export function getEffectiveCoreCount(recipe: Recipe): number {
  if (
    typeof recipe.coreIngredientCount === 'number' &&
    Number.isFinite(recipe.coreIngredientCount) &&
    recipe.coreIngredientCount >= 0
  ) {
    return Math.round(recipe.coreIngredientCount);
  }
  return recipe.ingredients.length;
}

export function isValidDifficulty(value: unknown): value is RecipeDifficulty {
  return value === 'easy' || value === 'normal' || value === 'special';
}

export function getEffectiveDifficulty(recipe: Recipe): RecipeDifficulty {
  if (isValidDifficulty(recipe.difficulty)) {
    return recipe.difficulty;
  }

  const coreCount = getEffectiveCoreCount(recipe);
  const stepCount = recipe.steps.length;
  const minutes = parseCookMinutes(recipe.cookTime);

  if (
    (minutes !== null && minutes >= 60) ||
    coreCount >= 11 ||
    stepCount >= 8 ||
    (coreCount >= 9 && stepCount >= 6)
  ) {
    return 'special';
  }

  if (
    ((minutes === null || minutes <= 20) && coreCount <= 6 && stepCount <= 4) ||
    (minutes !== null && minutes <= 15 && coreCount <= 7 && stepCount <= 3)
  ) {
    return 'easy';
  }

  return 'normal';
}

export function matchesIngredientCount(
  count: number,
  filter: IngredientCountFilter
): boolean {
  switch (filter) {
    case 'simple':
      return count <= 4;
    case 'medium':
      return count >= 5 && count <= 7;
    case 'many':
      return count >= 8;
    case 'all':
    default:
      return true;
  }
}

export function splitSearchTokens(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
}

export function matchesSearchQuery(
  recipe: Recipe,
  query: string,
  mode: 'and' | 'or'
): boolean {
  const tokens = splitSearchTokens(query);
  if (tokens.length === 0) return true;

  const haystack = [
    recipe.title,
    recipe.category,
    recipe.servings,
    recipe.memo,
    ...(recipe.tags ?? []),
    ...(recipe.mainIngredients ?? []),
    ...(recipe.styles ?? []),
    ...recipe.ingredients,
    ...recipe.steps,
    recipe.sourceUrl ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (mode === 'and') {
    return tokens.every((token) => haystack.includes(token));
  }
  return tokens.some((token) => haystack.includes(token));
}
