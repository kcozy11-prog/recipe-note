export type RecipeDifficulty = 'easy' | 'normal' | 'special';

export type IngredientCountFilter = 'all' | 'simple' | 'medium' | 'many';

export type RecipeSortKey =
  | 'latest'
  | 'favorites'
  | 'ingredientsAsc'
  | 'timeAsc'
  | 'title';

export interface Recipe {
  id: string;
  title: string;
  category: string;
  cookTime: string;
  servings: string;
  ingredients: string[];
  steps: string[];
  memo: string;
  isFavorite: boolean;
  photoId?: string;
  photoIds?: string[];
  sourceUrl?: string;
  sourceSavedAt?: string;
  tags?: string[];
  reviewNeeded?: boolean;
  difficulty?: RecipeDifficulty;
  coreIngredientCount?: number;
  mainIngredients?: string[];
  styles?: string[];
  createdAt: string;
  updatedAt: string;
}

export type RecipeInput = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>;

export type Multiplier = 0.5 | 1 | 2 | 3;

export interface BackupPayload {
  app: 'recipe-note';
  version: number;
  exportedAt: string;
  recipes: Recipe[];
}

export const DIFFICULTY_LABELS: Record<RecipeDifficulty, string> = {
  easy: '평소 쉬움',
  normal: '보통',
  special: '정성/특별',
};

export const MAIN_INGREDIENT_OPTIONS = [
  '돼지고기',
  '소고기',
  '닭고기',
  '해산물',
  '계란',
  '두부/콩',
  '김치',
  '감자/고구마',
  '가지/호박',
  '배추/양배추',
  '오이/무',
  '버섯',
  '채소/나물',
  '면/떡',
  '밥/빵',
] as const;

export const STYLE_OPTIONS = [
  '간단 일상',
  '한그릇',
  '국물요리',
  '아이/도시락',
  '다이어트/건강',
  '손님접대/특별식',
  '에어프라이어',
  '오븐/베이킹',
  '술안주/야식',
] as const;

export const DEFAULT_CATEGORIES = [
  '드레싱',
  '샐러드',
  '한식',
  '파스타/양식',
  '국/찌개',
  '국/찌개/탕',
  '면/밥',
  '볶음/조림',
  '구이/찜',
  '소스/양념',
  '양식/파스타',
  '반찬',
  '밑반찬',
  '간식/디저트',
  '음료',
  '기타',
] as const;

export const MULTIPLIERS: Multiplier[] = [0.5, 1, 2, 3];
