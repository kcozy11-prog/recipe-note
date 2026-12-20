import { Clock, ListChecks, Star, Users } from 'lucide-react';
import { DIFFICULTY_LABELS, Recipe } from '../types/recipe';
import {
  DIFFICULTY_BADGE_CLASSES,
  getEffectiveDifficulty,
} from '../utils/recipeClassify';
import { PhotoImage } from './PhotoImage';

interface RecipeCardProps {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
  onToggleFavorite: (id: string) => void;
}

export function RecipeCard({
  recipe,
  onSelect,
  onToggleFavorite,
}: RecipeCardProps) {
  const ingredientPreview = recipe.ingredients.slice(0, 3).join(', ');
  const remainingCount = Math.max(0, recipe.ingredients.length - 3);
  const previewTags = (recipe.tags ?? []).filter(Boolean).slice(0, 2);
  const previewMainIngredients = (recipe.mainIngredients ?? [])
    .filter(Boolean)
    .slice(0, 2);
  const difficulty = getEffectiveDifficulty(recipe);
  const showDifficultyBadge = difficulty === 'easy' || difficulty === 'special';
  const hasExplicitCore =
    typeof recipe.coreIngredientCount === 'number' &&
    Number.isFinite(recipe.coreIngredientCount) &&
    recipe.coreIngredientCount >= 0;
  const ingredientCountLabel = hasExplicitCore
    ? `핵심 ${Math.round(recipe.coreIngredientCount!)}가지`
    : `재료 ${recipe.ingredients.length}가지`;

  return (
    <article
      onClick={() => onSelect(recipe)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(recipe);
        }
      }}
      className="group relative flex cursor-pointer flex-col rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-4 shadow-[0_2px_12px_rgba(44,42,39,0.03)] transition-all hover:border-[#C6D6C9] hover:shadow-[0_6px_20px_rgba(75,104,81,0.08)] active:scale-[0.99]"
    >
      {recipe.photoId ? (
        <div className="mb-3 flex items-start gap-3.5">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E7DFD3] bg-[#F3EDE3]">
            <PhotoImage
              photoId={recipe.photoId}
              alt={recipe.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-full bg-[#EBF2EC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#4B6851]">
                  {recipe.category || '기타'}
                </span>
                {showDifficultyBadge && (
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_BADGE_CLASSES[difficulty]}`}
                  >
                    {DIFFICULTY_LABELS[difficulty]}
                  </span>
                )}
                {recipe.reviewNeeded && (
                  <span className="inline-flex items-center rounded-full border border-[#F1D5B8] bg-[#FDF0E3] px-2 py-0.5 text-[11px] font-semibold text-[#B3621E]">
                    확인 필요
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(recipe.id);
                }}
                aria-label={recipe.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                className="-mr-1.5 -mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#FDF5E6] active:scale-95"
              >
                <Star
                  className={`h-4.5 w-4.5 transition-colors ${
                    recipe.isFavorite
                      ? 'fill-[#D69B3A] text-[#D69B3A]'
                      : 'text-[#C8BFB3] group-hover:text-[#B5A99A]'
                  }`}
                />
              </button>
            </div>

            <h2 className="mb-1.5 line-clamp-2 text-[16.5px] leading-snug font-bold text-[#2C2A27] group-hover:text-[#3D5942]">
              {recipe.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#6C665E]">
              {recipe.servings && (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#8FA994]" />
                  <span>{recipe.servings}</span>
                </span>
              )}
              {recipe.cookTime && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#8FA994]" />
                  <span>{recipe.cookTime}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <ListChecks className="h-3.5 w-3.5 text-[#8FA994]" />
                <span>{ingredientCountLabel}</span>
              </span>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-[#EBF2EC] px-2.5 py-1 text-[12px] font-semibold text-[#4B6851]">
                {recipe.category || '기타'}
              </span>
              {showDifficultyBadge && (
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${DIFFICULTY_BADGE_CLASSES[difficulty]}`}
                >
                  {DIFFICULTY_LABELS[difficulty]}
                </span>
              )}
              {recipe.reviewNeeded && (
                <span className="inline-flex items-center rounded-full border border-[#F1D5B8] bg-[#FDF0E3] px-2 py-0.5 text-[11.5px] font-semibold text-[#B3621E]">
                  확인 필요
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(recipe.id);
              }}
              aria-label={recipe.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
              className="-mr-1.5 -mt-1.5 flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[#FDF5E6] active:scale-95"
            >
              <Star
                className={`h-5 w-5 transition-colors ${
                  recipe.isFavorite
                    ? 'fill-[#D69B3A] text-[#D69B3A]'
                    : 'text-[#C8BFB3] group-hover:text-[#B5A99A]'
                }`}
              />
            </button>
          </div>

          <h2 className="mb-2 text-[17px] leading-snug font-bold text-[#2C2A27] group-hover:text-[#3D5942]">
            {recipe.title}
          </h2>

          <div className="mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12.5px] text-[#6C665E]">
            {recipe.servings && (
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-[#8FA994]" />
                <span>{recipe.servings}</span>
              </span>
            )}
            {recipe.cookTime && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#8FA994]" />
                <span>{recipe.cookTime}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <ListChecks className="h-3.5 w-3.5 text-[#8FA994]" />
              <span>{ingredientCountLabel}</span>
            </span>
          </div>
        </>
      )}

      {ingredientPreview && (
        <p className="line-clamp-1 rounded-xl bg-[#F7F3EC] px-3 py-2 text-[13px] text-[#655F57]">
          {ingredientPreview}
          {remainingCount > 0 ? ` 외 ${remainingCount}가지` : ''}
        </p>
      )}

      {(previewMainIngredients.length > 0 || previewTags.length > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {previewMainIngredients.map((item) => (
            <span
              key={`main-${item}`}
              className="rounded-full border border-[#E6DAC8] bg-[#FBF6EE] px-2 py-0.5 text-[11.5px] font-medium text-[#6B5D4D]"
            >
              {item}
            </span>
          ))}
          {previewTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[#E4DDD2] bg-[#FAF7F2] px-2 py-0.5 text-[11.5px] text-[#787168]"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
