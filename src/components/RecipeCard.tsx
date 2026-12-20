import { Clock, ListChecks, Star, Users } from 'lucide-react';
import { Recipe } from '../types/recipe';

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
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-[#EBF2EC] px-2.5 py-1 text-[12px] font-semibold text-[#4B6851]">
          {recipe.category || '기타'}
        </span>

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
          <span>재료 {recipe.ingredients.length}가지</span>
        </span>
      </div>

      {ingredientPreview && (
        <p className="line-clamp-1 rounded-xl bg-[#F7F3EC] px-3 py-2 text-[13px] text-[#655F57]">
          {ingredientPreview}
          {remainingCount > 0 ? ` 외 ${remainingCount}가지` : ''}
        </p>
      )}
    </article>
  );
}
