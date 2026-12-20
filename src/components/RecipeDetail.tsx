import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Lightbulb,
  Pencil,
  RotateCcw,
  Scale,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { MULTIPLIERS, Multiplier, Recipe } from '../types/recipe';
import { scaleIngredientSegments } from '../utils/scaleIngredient';
import {
  clearCheckedIngredients,
  loadCheckedIngredients,
  saveCheckedIngredients,
} from '../utils/storage';

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export function RecipeDetail({
  recipe,
  onBack,
  onEdit,
  onDelete,
  onToggleFavorite,
}: RecipeDetailProps) {
  const [multiplier, setMultiplier] = useState<Multiplier>(1);
  const [checkedIndices, setCheckedIndices] = useState<number[]>(() =>
    loadCheckedIngredients(recipe.id)
  );
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const loaded = loadCheckedIngredients(recipe.id).filter(
      (idx) => idx >= 0 && idx < recipe.ingredients.length
    );
    setCheckedIndices(loaded);
    setDoneSteps([]);
    setMultiplier(1);
    setConfirmDelete(false);
  }, [recipe.id, recipe.ingredients.length]);

  const toggleIngredient = (index: number) => {
    setCheckedIndices((prev) => {
      const next = prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index];
      saveCheckedIngredients(recipe.id, next);
      return next;
    });
  };

  const resetChecklist = () => {
    setCheckedIndices([]);
    clearCheckedIngredients(recipe.id);
  };

  const toggleStep = (index: number) => {
    setDoneSteps((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const totalIngredients = recipe.ingredients.length;
  const checkedCount = checkedIndices.filter((i) => i < totalIngredients).length;
  const progressPercent =
    totalIngredients > 0 ? Math.round((checkedCount / totalIngredients) * 100) : 0;
  const isAllChecked = totalIngredients > 0 && checkedCount === totalIngredients;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-4">
      {/* Top Action Bar */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] px-3.5 py-2 text-[14px] font-medium text-[#3D3A35] transition-colors hover:bg-[#F3EDE3] active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>목록으로</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(recipe.id)}
            aria-label={recipe.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors active:scale-95 ${
              recipe.isFavorite
                ? 'border-[#E8CE9C] bg-[#FDF5E6] text-[#D69B3A]'
                : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#9B948A] hover:bg-[#F7F3EC]'
            }`}
          >
            <Star
              className={`h-5 w-5 ${recipe.isFavorite ? 'fill-[#D69B3A]' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => onEdit(recipe)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] px-3.5 py-2 text-[14px] font-medium text-[#3D3A35] transition-colors hover:border-[#C5D5C7] hover:bg-[#F3F7F4] active:scale-[0.98]"
          >
            <Pencil className="h-4 w-4 text-[#5E7E64]" />
            <span>수정</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label="레시피 삭제"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] text-[#8E6A65] transition-colors hover:border-[#E5C1BA] hover:bg-[#FCEEEB] hover:text-[#C25B4B] active:scale-95"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hero Header Card */}
      <section className="mb-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-[#EBF2EC] px-3 py-1 text-[12.5px] font-semibold text-[#4B6851]">
            {recipe.category || '기타'}
          </span>
          {recipe.isFavorite && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-2.5 py-1 text-[12px] font-medium text-[#A8741F]">
              <Star className="h-3 w-3 fill-[#D69B3A] text-[#D69B3A]" />
              즐겨찾기
            </span>
          )}
        </div>

        <h2 className="mb-3.5 text-[22px] leading-snug font-bold tracking-tight text-[#2C2A27] sm:text-[24px]">
          {recipe.title}
        </h2>

        <div className="flex flex-wrap items-center gap-2.5 text-[13.5px] text-[#5F5952]">
          {recipe.servings && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F3EC] px-3 py-1.5">
              <Users className="h-4 w-4 text-[#5E7E64]" />
              <span>{recipe.servings}</span>
            </div>
          )}
          {recipe.cookTime && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F3EC] px-3 py-1.5">
              <Clock className="h-4 w-4 text-[#5E7E64]" />
              <span>{recipe.cookTime}</span>
            </div>
          )}
        </div>
      </section>

      {/* Multiplier Control */}
      <section className="mb-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-4 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#5E7E64]" />
            <h3 className="text-[14.5px] font-bold text-[#2C2A27]">
              분량 배수 계산
            </h3>
          </div>
          {multiplier !== 1 ? (
            <span className="rounded-full bg-[#EBF2EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#4B6851]">
              {multiplier}배 자동 계산 중
            </span>
          ) : (
            <span className="text-[12px] text-[#8A8379]">기본 분량</span>
          )}
        </div>

        <div
          className="grid grid-cols-4 gap-2"
          role="group"
          aria-label="인분 배수 선택"
        >
          {MULTIPLIERS.map((m) => {
            const active = multiplier === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMultiplier(m)}
                aria-pressed={active}
                className={`min-h-[46px] rounded-xl text-[15px] font-bold tabular-nums transition-all active:scale-[0.97] ${
                  active
                    ? 'bg-[#5E7E64] text-[#FFFDF9] shadow-xs'
                    : 'border border-[#E5DDD0] bg-[#FAF7F2] text-[#4C4741] hover:border-[#C5D5C7] hover:bg-[#F2F6F3]'
                }`}
              >
                {m}배
              </button>
            );
          })}
        </div>
      </section>

      {/* Ingredients Checklist */}
      <section className="mb-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h3 className="text-[16.5px] font-bold text-[#2C2A27]">재료 준비</h3>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold tabular-nums transition-colors ${
                isAllChecked
                  ? 'bg-[#5E7E64] text-white'
                  : 'bg-[#EBF2EC] text-[#4B6851]'
              }`}
            >
              {checkedCount} / {totalIngredients}
            </span>
          </div>

          {checkedCount > 0 && (
            <button
              type="button"
              onClick={resetChecklist}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-[12.5px] font-medium text-[#6C665E] transition-colors hover:bg-[#F3EDE3] hover:text-[#2C2A27]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>체크 초기화</span>
            </button>
          )}
        </div>

        {/* Progress Bar */}
        {totalIngredients > 0 && (
          <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DF]">
            <div
              className="h-full rounded-full bg-[#5E7E64] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {recipe.ingredients.length === 0 ? (
          <p className="py-3 text-[14px] text-[#8A8379]">등록된 재료가 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {recipe.ingredients.map((item, idx) => {
              const checked = checkedIndices.includes(idx);
              const segments = scaleIngredientSegments(item, multiplier);

              return (
                <li key={`${idx}-${item}`}>
                  <button
                    type="button"
                    onClick={() => toggleIngredient(idx)}
                    aria-pressed={checked}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99] ${
                      checked
                        ? 'border-[#DCE5DD] bg-[#F5F8F5]'
                        : 'border-[#EFE9DF] bg-[#FCFBF8] hover:border-[#D5E0D7] hover:bg-[#F7FAF7]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        checked
                          ? 'border-[#5E7E64] bg-[#5E7E64] text-white'
                          : 'border-[#CFC7BA] bg-white'
                      }`}
                    >
                      {checked && <Check className="h-4 w-4" strokeWidth={2.8} />}
                    </span>

                    <span
                      className={`flex-1 text-[15px] leading-snug transition-colors ${
                        checked
                          ? 'text-[#9B948A] line-through decoration-[#A8B6AA] decoration-[1.5px]'
                          : 'text-[#2C2A27]'
                      }`}
                    >
                      {segments.map((seg, sIdx) =>
                        seg.scaled && !checked ? (
                          <strong
                            key={sIdx}
                            className="rounded bg-[#EBF2EC] px-1 py-0.5 font-bold tabular-nums text-[#3E5E44]"
                          >
                            {seg.text}
                          </strong>
                        ) : (
                          <span key={sIdx} className={seg.scaled ? 'tabular-nums' : undefined}>
                            {seg.text}
                          </span>
                        )
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Cooking Steps */}
      <section className="mb-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
        <div className="mb-3.5 flex items-center justify-between">
          <h3 className="text-[16.5px] font-bold text-[#2C2A27]">조리 순서</h3>
          <span className="text-[12px] text-[#8A8379]">
            단계를 누르면 완료 표시됩니다
          </span>
        </div>

        {recipe.steps.length === 0 ? (
          <p className="py-3 text-[14px] text-[#8A8379]">등록된 조리 순서가 없습니다.</p>
        ) : (
          <ol className="space-y-3">
            {recipe.steps.map((step, idx) => {
              const isDone = doneSteps.includes(idx);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => toggleStep(idx)}
                    className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                      isDone
                        ? 'border-[#DCE5DD] bg-[#F5F8F5]'
                        : 'border-[#EFE9DF] bg-[#FCFBF8] hover:border-[#D7DFD8]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums transition-colors ${
                        isDone
                          ? 'bg-[#5E7E64] text-white'
                          : 'bg-[#EBF2EC] text-[#4B6851]'
                      }`}
                    >
                      {isDone ? <Check className="h-4 w-4" strokeWidth={2.6} /> : idx + 1}
                    </span>
                    <p
                      className={`flex-1 text-[15.5px] leading-relaxed ${
                        isDone ? 'text-[#9B948A] line-through' : 'text-[#2C2A27]'
                      }`}
                    >
                      {step}
                    </p>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Memo & Tips */}
      {recipe.memo.trim() && (
        <section className="rounded-2xl border border-dashed border-[#DFCEB2] bg-[#FCF8EE] p-5">
          <div className="mb-2 flex items-center gap-2 text-[#8C6526]">
            <Lightbulb className="h-4 w-4" />
            <h3 className="text-[15px] font-bold">메모 및 팁</h3>
          </div>
          <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#4C4438]">
            {recipe.memo}
          </p>
        </section>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          onClick={() => setConfirmDelete(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-2 text-[17px] font-bold text-[#2C2A27]">
              레시피를 삭제할까요?
            </h3>
            <p className="mb-5 text-[14px] leading-relaxed text-[#6C665E]">
              <strong className="text-[#2C2A27]">{recipe.title}</strong> 레시피가
              노트에서 영구 삭제됩니다. 필요하면 먼저 상단 내보내기로 백업해 주세요.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-4 py-2 text-[14px] font-semibold text-[#4C4741] hover:bg-[#F1EAE0]"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => onDelete(recipe.id)}
                className="min-h-[44px] rounded-xl bg-[#C25B4B] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#AD4B3C]"
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
