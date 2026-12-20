import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlignLeft,
  Camera,
  List,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  DIFFICULTY_LABELS,
  MAIN_INGREDIENT_OPTIONS,
  Recipe,
  RecipeDifficulty,
  RecipeInput,
  STYLE_OPTIONS,
} from '../types/recipe';
import {
  DIFFICULTY_BADGE_CLASSES,
  isValidDifficulty,
} from '../utils/recipeClassify';
import {
  compressImageFile,
  generatePhotoId,
  savePhotoDataUrl,
} from '../utils/mediaStore';
import { getSafeHttpUrl } from '../utils/storage';
import { PhotoImage } from './PhotoImage';

interface RecipeFormModalProps {
  initialRecipe?: Recipe | null;
  existingCategories: string[];
  onClose: () => void;
  onSave: (input: RecipeInput, editingId?: string) => void;
}

interface EditablePhoto {
  id: string;
  pendingDataUrl?: string;
}

function buildInitialPhotos(recipe?: Recipe | null): EditablePhoto[] {
  if (!recipe) return [];
  const seen = new Set<string>();
  const list: EditablePhoto[] = [];
  const rawIds = [recipe.photoId, ...(recipe.photoIds ?? [])];
  for (const rawId of rawIds) {
    const id = rawId?.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      list.push({ id });
    }
  }
  return list;
}

function parseTagsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((t) => t.replace(/^#+/, '').trim())
        .filter(Boolean)
    )
  );
}

function toDateInputValue(raw?: string): string {
  if (!raw) return '';
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
  return match ? match[1] : '';
}

export function RecipeFormModal({
  initialRecipe,
  existingCategories,
  onClose,
  onSave,
}: RecipeFormModalProps) {
  const isEditing = Boolean(initialRecipe);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(initialRecipe?.title ?? '');
  const [category, setCategory] = useState(initialRecipe?.category ?? '드레싱');
  const [cookTime, setCookTime] = useState(initialRecipe?.cookTime ?? '');
  const [servings, setServings] = useState(initialRecipe?.servings ?? '');
  const [difficulty, setDifficulty] = useState<RecipeDifficulty | undefined>(
    isValidDifficulty(initialRecipe?.difficulty)
      ? initialRecipe.difficulty
      : undefined
  );
  const [mainIngredients, setMainIngredients] = useState<string[]>(() =>
    Array.from(
      new Set((initialRecipe?.mainIngredients ?? []).map((v) => v.trim()).filter(Boolean))
    )
  );
  const [styles, setStyles] = useState<string[]>(() =>
    Array.from(
      new Set((initialRecipe?.styles ?? []).map((v) => v.trim()).filter(Boolean))
    )
  );
  const [isFavorite, setIsFavorite] = useState(initialRecipe?.isFavorite ?? false);
  const [reviewNeeded, setReviewNeeded] = useState(
    initialRecipe?.reviewNeeded ?? false
  );
  const [sourceUrl, setSourceUrl] = useState(initialRecipe?.sourceUrl ?? '');
  const initialDateSlice = toDateInputValue(initialRecipe?.sourceSavedAt);
  const [sourceSavedAtInput, setSourceSavedAtInput] = useState(initialDateSlice);
  const [tagsText, setTagsText] = useState((initialRecipe?.tags ?? []).join(', '));

  const [photos, setPhotos] = useState<EditablePhoto[]>(() =>
    buildInitialPhotos(initialRecipe)
  );
  const [coverPhotoId, setCoverPhotoId] = useState<string | undefined>(() => {
    const initial = buildInitialPhotos(initialRecipe);
    return initialRecipe?.photoId?.trim() || initial[0]?.id;
  });
  const [photoLoading, setPhotoLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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

  const previewTags = useMemo(() => parseTagsInput(tagsText), [tagsText]);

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

  const mainIngredientOptions = useMemo(
    () => Array.from(new Set([...MAIN_INGREDIENT_OPTIONS, ...mainIngredients])),
    [mainIngredients]
  );

  const styleOptions = useMemo(
    () => Array.from(new Set([...STYLE_OPTIONS, ...styles])),
    [styles]
  );

  const toggleMainIngredient = (item: string) => {
    setMainIngredients((prev) =>
      prev.includes(item) ? prev.filter((v) => v !== item) : [...prev, item]
    );
  };

  const toggleStyle = (item: string) => {
    setStyles((prev) =>
      prev.includes(item) ? prev.filter((v) => v !== item) : [...prev, item]
    );
  };

  const handlePhotoFilesChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setPhotoLoading(true);
    setError('');
    try {
      const added: EditablePhoto[] = [];
      for (const file of files) {
        const compressed = await compressImageFile(file, 900, 0.78);
        added.push({ id: generatePhotoId(), pendingDataUrl: compressed });
      }
      setPhotos((prev) => [...prev, ...added]);
      setCoverPhotoId((prev) => prev ?? added[0]?.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '사진을 처리하는 중 오류가 발생했습니다.'
      );
    } finally {
      setPhotoLoading(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (targetId: string) => {
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== targetId);
      setCoverPhotoId((curr) =>
        curr === targetId ? next[0]?.id : curr
      );
      return next;
    });
  };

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSaving || photoLoading) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('레시피 제목을 입력해 주세요.');
      return;
    }

    const trimmedUrl = sourceUrl.trim();
    let safeSourceUrl: string | undefined;
    if (trimmedUrl) {
      safeSourceUrl = getSafeHttpUrl(trimmedUrl);
      if (!safeSourceUrl) {
        setError('출처 URL은 http:// 또는 https:// 로 시작하는 올바른 주소로 입력해 주세요.');
        return;
      }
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

    setIsSaving(true);
    setError('');
    try {
      for (const photo of photos) {
        if (photo.pendingDataUrl) {
          await savePhotoDataUrl(photo.id, photo.pendingDataUrl);
        }
      }
    } catch {
      setError('사진 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      setIsSaving(false);
      return;
    }

    const finalPhotoId =
      photos.length > 0
        ? coverPhotoId && photos.some((p) => p.id === coverPhotoId)
          ? coverPhotoId
          : photos[0].id
        : undefined;
    const finalPhotoIds = photos
      .map((p) => p.id)
      .filter((id) => id !== finalPhotoId);
    const finalTags = parseTagsInput(tagsText);

    const trimmedDate = sourceSavedAtInput.trim();
    const finalSourceSavedAt =
      trimmedDate === initialDateSlice
        ? initialRecipe?.sourceSavedAt
        : trimmedDate || undefined;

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
        photoId: finalPhotoId,
        photoIds: finalPhotoIds.length > 0 ? finalPhotoIds : undefined,
        sourceUrl: safeSourceUrl,
        sourceSavedAt: finalSourceSavedAt,
        tags: finalTags.length > 0 ? finalTags : undefined,
        reviewNeeded: reviewNeeded || initialRecipe?.reviewNeeded !== undefined ? reviewNeeded : undefined,
        difficulty,
        coreIngredientCount: initialRecipe?.coreIngredientCount,
        mainIngredients: mainIngredients.length > 0 ? mainIngredients : undefined,
        styles: styles.length > 0 ? styles : undefined,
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
      onClick={() => {
        if (!isSaving) onClose();
      }}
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

          {/* Title + Favorite + Review Needed */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="recipe-title"
                className="text-[13.5px] font-bold text-[#3C3833]"
              >
                레시피 제목 <span className="text-[#C25B4B]">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReviewNeeded((v) => !v)}
                  aria-pressed={reviewNeeded}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                    reviewNeeded
                      ? 'border-[#F1D5B8] bg-[#FDF0E3] text-[#B3621E]'
                      : 'border-transparent bg-[#F2ECE2] text-[#7D766D]'
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>{reviewNeeded ? '확인 필요' : '확인 표시'}</span>
                </button>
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

          {/* Photos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[13.5px] font-bold text-[#3C3833]">
                음식 사진
              </label>
              {photos.length > 0 && (
                <span className="text-[12px] text-[#7D766D]">
                  총 {photos.length}장 (대표 사진은 목록에 표시)
                </span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoFilesChange}
              className="hidden"
            />

            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {photos.map((photo, idx) => {
                  const isCover = photo.id === coverPhotoId;
                  return (
                    <div
                      key={photo.id}
                      className={`relative overflow-hidden rounded-xl border bg-[#FFFDF9] ${
                        isCover
                          ? 'border-[#5E7E64] ring-2 ring-[#5E7E64]/20'
                          : 'border-[#E2D9CB]'
                      }`}
                    >
                      <div className="aspect-square w-full bg-[#F3EDE3]">
                        {photo.pendingDataUrl ? (
                          <img
                            src={photo.pendingDataUrl}
                            alt={`레시피 사진 ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <PhotoImage
                            photoId={photo.id}
                            alt={`레시피 사진 ${idx + 1}`}
                            eager
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(photo.id)}
                        aria-label="사진 삭제"
                        className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-[#C25B4B]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setCoverPhotoId(photo.id)}
                        className={`w-full py-1.5 text-[11.5px] font-bold transition-colors ${
                          isCover
                            ? 'bg-[#5E7E64] text-white'
                            : 'bg-[#FAF7F2] text-[#5C564E] hover:bg-[#EBF2EC] hover:text-[#3D5942]'
                        }`}
                      >
                        {isCover ? '대표 사진' : '대표 지정'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoLoading}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C9D7CB] bg-[#FFFDF9] px-4 py-2.5 text-[13.5px] font-semibold text-[#4B6851] transition-colors hover:border-[#5E7E64] hover:bg-[#F4F8F5] disabled:opacity-60"
            >
              <Camera className="h-4.5 w-4.5" />
              <span>
                {photoLoading
                  ? '사진 압축 중...'
                  : photos.length > 0
                    ? '사진 추가하기 (자동 용량 압축)'
                    : '대표/과정 사진 선택 또는 촬영 (여러 장 가능)'}
              </span>
            </button>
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

          {/* Difficulty */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-[13.5px] font-bold text-[#3C3833]">
                난이도
              </span>
              <span className="text-[12px] text-[#8A8379]">
                {difficulty ? '다시 누르면 자동 분류' : '미선택 시 재료와 시간으로 자동 분류'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="레시피 난이도 선택">
              {(['easy', 'normal', 'special'] as const).map((level) => {
                const selected = difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setDifficulty((prev) => (prev === level ? undefined : level))
                    }
                    className={`min-h-[42px] rounded-xl px-2 py-2 text-[13.5px] font-semibold transition-all active:scale-[0.98] ${
                      selected
                        ? `${DIFFICULTY_BADGE_CLASSES[level]} ring-2 ring-[#5E7E64]/15`
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#F5F1EA]'
                    }`}
                  >
                    {DIFFICULTY_LABELS[level]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Ingredients */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold text-[#3C3833]">
                주재료 (다중 선택)
              </span>
              {mainIngredients.length > 0 && (
                <span className="text-[12px] font-medium text-[#5E7E64]">
                  {mainIngredients.length}개 선택
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {mainIngredientOptions.map((item) => {
                const selected = mainIngredients.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleMainIngredient(item)}
                    className={`min-h-[36px] rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                      selected
                        ? 'border border-[#C9B396] bg-[#F3EADD] text-[#5A4732]'
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#FAF5ED]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Styles / Usage */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold text-[#3C3833]">
                활용 및 조리방식 (다중 선택)
              </span>
              {styles.length > 0 && (
                <span className="text-[12px] font-medium text-[#5E7E64]">
                  {styles.length}개 선택
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {styleOptions.map((item) => {
                const selected = styles.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleStyle(item)}
                    className={`min-h-[36px] rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                      selected
                        ? 'bg-[#5E7E64] text-white'
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#F2F6F3]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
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

          {/* Tags */}
          <div className="space-y-1.5">
            <label
              htmlFor="recipe-tags"
              className="block text-[13.5px] font-bold text-[#3C3833]"
            >
              태그 (쉼표로 구분)
            </label>
            <input
              id="recipe-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="예) 밑반찬, 집밥, 에어프라이어"
              className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14.5px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
            />
            {previewTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {previewTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#DCE5DD] bg-[#EDF3EE] px-2.5 py-0.5 text-[12px] font-medium text-[#4B6851]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Source URL & Saved Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_150px]">
            <div className="space-y-1.5">
              <label
                htmlFor="recipe-source-url"
                className="block text-[13.5px] font-bold text-[#3C3833]"
              >
                출처 URL
              </label>
              <input
                id="recipe-source-url"
                type="url"
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  if (error) setError('');
                }}
                placeholder="https://..."
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14.5px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recipe-source-saved-at"
                className="block text-[13.5px] font-bold text-[#3C3833]"
              >
                원문 저장일
              </label>
              <input
                id="recipe-source-saved-at"
                type="date"
                value={sourceSavedAtInput}
                onChange={(e) => setSourceSavedAtInput(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 py-2 text-[14px] text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>
          </div>
        </form>

        {/* Sticky Footer Buttons */}
        <div className="flex items-center gap-2.5 border-t border-[#E7DFD3] bg-[#FFFDF9] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[48px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-4 text-[15px] font-semibold text-[#4C4741] transition-colors hover:bg-[#EFE8DD] disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="submit"
            form="recipe-editor-form"
            disabled={isSaving || photoLoading}
            className="min-h-[48px] flex-[1.6] rounded-xl bg-[#5E7E64] px-4 text-[15px] font-bold text-[#FFFDF9] shadow-xs transition-colors hover:bg-[#4B6851] active:scale-[0.99] disabled:opacity-60"
          >
            {isSaving
              ? '저장 중...'
              : isEditing
                ? '수정 내용 저장'
                : '레시피 저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
