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

export const DEFAULT_CATEGORIES = [
  '드레싱',
  '샐러드',
  '한식',
  '파스타/양식',
  '국/찌개',
  '반찬',
  '간식/디저트',
  '음료',
  '기타',
] as const;

export const MULTIPLIERS: Multiplier[] = [0.5, 1, 2, 3];
