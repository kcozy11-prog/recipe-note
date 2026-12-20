import { FormEvent, useEffect, useState } from 'react';
import { Plus, Star, Trash2, X, AlignLeft, List } from 'lucide-react';
import { DEFAULT_CATEGORIES, Recipe, RecipeInput } from '../types/recipe';

interface RecipeFormModalProps {
  initialRecipe?: Recipe | null;
  existingCategories: string[];
  onClose: () => void;
  onSave: (input: RecipeInput, editingId?: string) => void;
}

export function RecipeFormModal({
  initialRecipe,
  existingCategories,
  onClose,
  onSave,
}: RecipeFormModalProps) {
  const isEditing = Boolean(initialRecipe);

  const [title, setTitle] = useState(initialRecipe?.title ?? '');
  const [category, setCategory] = useState(initialRecipe?.category ?? '드레싱');
  const [cookTime, setCookTime] = useState(initialRecipe?.cookTime ?? '');
  const [servings, setServings] = useState(initialRecipe?.servings ?? '');
  const [isFavorite, setIsFavorite] = useState(initialRecipe?.isFavorite ?? false);
  const [ingredients, setIngredients] = useState<string[]>(
    initialRecipe && initialRecipe.ingredients.length > 0
      ? initialRecipe.ingredients
      : ['']
  );
  const [steps, setSteps] = useState<string[]>(
    initialRecipe && initialRecipe.steps.length > 0 ? initialRecipe.steps : ['']
  );
  const [memo, setMemo] = useState(initialRecipe?.memo ?? '');

  // Bulk text mode toggles for effortless pasting on mobile
  const [bulkIngredientsMode, setBulkIngredientsMode] = useState(false);
  const [bulkIngredientsText, setBulkIngredientsText] = useState('');
  const [bulkStepsMode, setBulkStepsMode] = useState(false);
  const [bulkStepsText, setBulkStepsText] = useState('');

  const [error, setError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const categorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories])
  );

  const toggleBulkIngredients = () => {
    if (!bulkIngredientsMode) {
      setBulkIngredientsText(ingredients.filter((s) => s.trim()).join('\n'));
      setBulkIngredientsMode(true);
    } else {
      const parsed = bulkIngredientsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      setIngredients(parsed.length > 0 ? parsed : ['']);
      setBulkIngredientsMode(false);
    }
  };

  const toggleBulkSteps = () => {
    if (!bulkStepsMode) {
      setBulkStepsText(steps.filter((s) => s.trim()).join('\n'));
      setBulkStepsMode(true);
    } else {
      const parsed = bulkStepsText
        .split('\n')
        .map((line) => line.replace(/^\d+[.)]\s*/, '').trim())
        .filter(Boolean);
      setSteps(parsed.length > 0 ? parsed : ['']);
      setBulkStepsMode(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('레시피 제목을 입력해 주세요.');
      return;
    }

    const finalIngredients = (
      bulkIngredientsMode
        ? bulkIngredientsText.split('\n')
        : ingredients
    )
      .map((line) => line.trim())
      .filter(Boolean);

    const finalSteps = (
      bulkStepsMode
        ? bulkStepsText
            .split('\n')
            .map((line) => line.replace(/^\d+[.)]\s*/, ''))
        : steps
    )
      .map((line) => line.trim())
      .filter(Boolean);

    if (finalIngredients.length === 0) {
      setError('재료를 한 가지 이상 입력해 주세요.');
      return;
    }

    onSave(
      {
        title: trimmedTitle,
        category: category.trim() || '기타',
        cookTime: cookTime.trim(),
        servings: servings.trim(),
        ingredients: finalIngredients,
        steps: finalSteps,
        memo: memo.trim(),
        isFavorite,
      },
      initialRecipe?.id
    );
  };

  const updateIngredient = (index: number, value: string) => {
    setIngredients((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const removeIngredient = (index: number) => {
    setIngredients((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const updateStep = (index: number, value: string) => {
    setSteps((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const removeStep = (index: number) => {
    setSteps((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [''];
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#E7DFD3] bg-[#FAF7F2] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E7DFD3] bg-[#FFFDF9] px-5 py-4">
          <h2 className="text-[18px] font-bold text-[#2C2A27]">
            {isEditing ? '레시피 수정' : '새 레시피 작성'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C665E] transition-colors hover:bg-[#F3EDE3]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="recipe-editor-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          {error && (
            <div className="rounded-xl border border-[#E8C5BE] bg-[#FCEEEB] px-4 py-3 text-[13.5px] font-medium text-[#A94637]">
              {error}
            </div>
          )}

          {/* Title + Favorite */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="recipe-title"
                className="text-[13.5px] font-bold text-[#3C3833]"
              >
                레시피 제목 <span className="text-[#C25B4B]">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsFavorite((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                  isFavorite
                    ? 'bg-[#FDF5E6] text-[#A8741F]'
                    : 'bg-[#F2ECE2] text-[#7D766D]'
                }`}
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    isFavorite ? 'fill-[#D69B3A] text-[#D69B3A]' : ''
                  }`}
                />
                <span>{isFavorite ? '즐겨찾기 켜짐' : '즐겨찾기'}</span>
              </button>
            </div>
            <input
              id="recipe-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="예) 클래식 레몬 꿀 올리브오일 드레싱"
              className="min-h-[46px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2.5 text-[15px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label
              htmlFor="recipe-category"
              className="block text-[13.5px] font-bold text-[#3C3833]"
            >
              카테고리
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categorySuggestions.map((cat) => {
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[34px] rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                      selected
                        ? 'bg-[#5E7E64] text-white'
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#F2F6F3]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            <input
              id="recipe-category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="직접 카테고리 입력 가능"
              className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14.5px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
            />
          </div>

          {/* Servings & Cook Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="recipe-servings"
                className="block text-[13.5px] font-bold text-[#3C3833]"
              >
                기준 인분
              </label>
              <input
                id="recipe-servings"
                type="text"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="예) 2~3인분"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14.5px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recipe-cooktime"
                className="block text-[13.5px] font-bold text-[#3C3833]"
              >
                조리 시간
              </label>
              <input
                id="recipe-cooktime"
                type="text"
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
                placeholder="예) 10분"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14.5px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>
          </div>

          {/* Ingredients */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[13.5px] font-bold text-[#3C3833]">
                재료 목록 <span className="text-[#C25B4B]">*</span>
              </label>
              <button
                type="button"
                onClick={toggleBulkIngredients}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[#5E7E64] hover:bg-[#EBF2EC]"
              >
                {bulkIngredientsMode ? (
                  <>
                    <List className="h-3.5 w-3.5" />
                    <span>한 줄씩 편집</span>
                  </>
                ) : (
                  <>
                    <AlignLeft className="h-3.5 w-3.5" />
                    <span>여러 줄 붙여넣기</span>
                  </>
                )}
              </button>
            </div>

            {bulkIngredientsMode ? (
              <textarea
                rows={6}
                value={bulkIngredientsText}
                onChange={(e) => setBulkIngredientsText(e.target.value)}
                placeholder={'한 줄에 재료 하나씩 입력해 주세요.\n예) 올리브오일 3큰술\n레몬즙 1.5큰술\n다진 마늘 1/3작은술'}
                className="w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] p-3.5 text-[14.5px] leading-relaxed text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
              />
            ) : (
              <div className="space-y-2">
                {ingredients.map((ing, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ing}
                      onChange={(e) => {
                        updateIngredient(idx, e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={`재료 ${idx + 1} (예 올리브오일 3큰술)`}
                      className="min-h-[44px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14.5px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      aria-label="재료 삭제"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] text-[#9A9186] hover:bg-[#FCEEEB] hover:text-[#C25B4B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setIngredients((prev) => [...prev, ''])}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#C7D6C9] bg-[#F5F9F6] px-3 py-2 text-[13.5px] font-semibold text-[#4B6851] transition-colors hover:bg-[#EBF2EC]"
                >
                  <Plus className="h-4 w-4" />
                  <span>재료 추가</span>
                </button>
              </div>
            )}
          </div>

          {/* Cooking Steps */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[13.5px] font-bold text-[#3C3833]">
                조리 단계
              </label>
              <button
                type="button"
                onClick={toggleBulkSteps}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[#5E7E64] hover:bg-[#EBF2EC]"
              >
                {bulkStepsMode ? (
                  <>
                    <List className="h-3.5 w-3.5" />
                    <span>단계별 편집</span>
                  </>
                ) : (
                  <>
                    <AlignLeft className="h-3.5 w-3.5" />
                    <span>여러 줄 붙여넣기</span>
                  </>
                )}
              </button>
            </div>

            {bulkStepsMode ? (
              <textarea
                rows={5}
                value={bulkStepsText}
                onChange={(e) => setBulkStepsText(e.target.value)}
                placeholder={'한 줄에 한 단계씩 입력해 주세요.'}
                className="w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] p-3.5 text-[14.5px] leading-relaxed text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
              />
            ) : (
              <div className="space-y-2">
                {steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EBF2EC] text-[12.5px] font-bold text-[#4B6851]">
                      {idx + 1}
                    </span>
                    <textarea
                      rows={2}
                      value={step}
                      onChange={(e) => updateStep(idx, e.target.value)}
                      placeholder={`${idx + 1}단계 조리 내용을 입력해 주세요`}
                      className="flex-1 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2.5 text-[14.5px] leading-snug text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeStep(idx)}
                      aria-label="단계 삭제"
                      className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] text-[#9A9186] hover:bg-[#FCEEEB] hover:text-[#C25B4B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setSteps((prev) => [...prev, ''])}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#C7D6C9] bg-[#F5F9F6] px-3 py-2 text-[13.5px] font-semibold text-[#4B6851] transition-colors hover:bg-[#EBF2EC]"
                >
                  <Plus className="h-4 w-4" />
                  <span>단계 추가</span>
                </button>
              </div>
            )}
          </div>

          {/* Memo & Tips */}
          <div className="space-y-1.5">
            <label
              htmlFor="recipe-memo"
              className="block text-[13.5px] font-bold text-[#3C3833]"
            >
              메모 및 팁
            </label>
            <textarea
              id="recipe-memo"
              rows={3}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="보관 방법, 간 맞추는 요령, 어울리는 재료 등을 적어 두세요."
              className="w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
            />
          </div>
        </form>

        {/* Sticky Footer Buttons */}
        <div className="flex items-center gap-2.5 border-t border-[#E7DFD3] bg-[#FFFDF9] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-4 text-[15px] font-semibold text-[#4C4741] transition-colors hover:bg-[#EFE8DD]"
          >
            취소
          </button>
          <button
            type="submit"
            form="recipe-editor-form"
            className="min-h-[48px] flex-[1.6] rounded-xl bg-[#5E7E64] px-4 text-[15px] font-bold text-[#FFFDF9] shadow-xs transition-colors hover:bg-[#4B6851] active:scale-[0.99]"
          >
            {isEditing ? '수정 내용 저장' : '레시피 저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
