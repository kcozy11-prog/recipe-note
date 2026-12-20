import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Leaf,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AppTab, Header } from './components/Header';
import { RecipeCard } from './components/RecipeCard';
import { RecipeDetail } from './components/RecipeDetail';
import { RecipeFormModal } from './components/RecipeFormModal';
import { TeaCard } from './components/TeaCard';
import { TeaDetail } from './components/TeaDetail';
import { TeaFormModal } from './components/TeaFormModal';
import { TastingLogModal } from './components/TastingLogModal';
import { ImportModal, ImportMode } from './components/ImportModal';
import { InstallAppBanner } from './components/InstallAppBanner';
import { Toast, ToastMessage } from './components/Toast';
import { SEED_RECIPES } from './data/seedRecipes';
import { SEED_TEAS } from './data/seedTeas';
import {
  DIFFICULTY_LABELS,
  IngredientCountFilter,
  MAIN_INGREDIENT_OPTIONS,
  Recipe,
  RecipeDifficulty,
  RecipeInput,
  RecipeSortKey,
} from './types/recipe';
import type { TastingLog, TeaNote, TeaNoteInput } from './types/tea';
import {
  getEffectiveCoreCount,
  getEffectiveDifficulty,
  matchesIngredientCount,
  matchesSearchQuery,
  parseCookMinutes,
  splitSearchTokens,
} from './utils/recipeClassify';
import {
  clearCheckedIngredients,
  collectRecipePhotoIds,
  downloadUnifiedBackupJson,
  generateRecipeId,
  loadRecipes,
  mergeRecipes,
  ParsedBackupResult,
  saveRecipes,
} from './utils/storage';
import {
  collectTeaPhotoIds,
  generateTeaId,
  loadTeas,
  mergeTeas,
  saveTeas,
} from './utils/teaStorage';
import { deletePhotoDataUrl, importMediaMap } from './utils/mediaStore';

const RECIPE_PAGE_SIZE = 36;

const QUICK_STYLE_CHIPS = [
  '한그릇',
  '국물요리',
  '아이/도시락',
  '다이어트/건강',
  '손님접대/특별식',
  '에어프라이어',
  '오븐/베이킹',
  '술안주/야식',
] as const;

const INGREDIENT_COUNT_OPTIONS: Array<{
  value: IngredientCountFilter;
  label: string;
}> = [
  { value: 'all', label: '전체' },
  { value: 'simple', label: '4개 이하' },
  { value: 'medium', label: '5~7개' },
  { value: 'many', label: '8개 이상' },
];

const INGREDIENT_COUNT_CHIP_LABELS: Record<
  Exclude<IngredientCountFilter, 'all'>,
  string
> = {
  simple: '재료 4개 이하',
  medium: '재료 5~7개',
  many: '재료 8개 이상',
};

const SORT_OPTIONS: Array<{ value: RecipeSortKey; label: string }> = [
  { value: 'favorites', label: '즐겨찾기, 최신순' },
  { value: 'ingredientsAsc', label: '재료 적은 순(간단순)' },
  { value: 'timeAsc', label: '조리시간 짧은 순' },
  { value: 'title', label: '이름순' },
];

const SORT_CHIP_LABELS: Record<RecipeSortKey, string> = {
  favorites: '즐겨찾기, 최신순',
  latest: '최신순',
  ingredientsAsc: '재료 적은 순',
  timeAsc: '조리시간 짧은 순',
  title: '이름순',
};

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('cook');

  // Cooking recipes state
  const [recipes, setRecipes] = useState<Recipe[]>(() => loadRecipes());
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'and' | 'or'>('and');
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    'all' | RecipeDifficulty
  >('all');
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [ingredientCountFilter, setIngredientCountFilter] =
    useState<IngredientCountFilter>('all');
  const [quickTimeOnly, setQuickTimeOnly] = useState(false);
  const [selectedMainIngredients, setSelectedMainIngredients] = useState<string[]>(
    []
  );
  const [mainIngredientMode, setMainIngredientMode] = useState<'and' | 'or'>(
    'and'
  );
  const [sortKey, setSortKey] = useState<RecipeSortKey>('favorites');
  const [isDetailFilterOpen, setIsDetailFilterOpen] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [reviewNeededOnly, setReviewNeededOnly] = useState(false);
  const [visibleRecipeCount, setVisibleRecipeCount] = useState(RECIPE_PAGE_SIZE);
  const isExportingRef = useRef(false);

  // Tea notes state
  const [teas, setTeas] = useState<TeaNote[]>(() => loadTeas());
  const [selectedTeaId, setSelectedTeaId] = useState<string | null>(null);
  const [teaSearchQuery, setTeaSearchQuery] = useState('');
  const [selectedTeaType, setSelectedTeaType] = useState<string>('전체');
  const [teaFavoritesOnly, setTeaFavoritesOnly] = useState(false);

  // Modals
  const [isRecipeFormOpen, setIsRecipeFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  const [isTeaFormOpen, setIsTeaFormOpen] = useState(false);
  const [editingTea, setEditingTea] = useState<TeaNote | null>(null);

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<TastingLog | null>(null);
  const [logDefaults, setLogDefaults] = useState({ vessel: '', summary: '' });

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Persist to localStorage
  useEffect(() => {
    saveRecipes(recipes);
  }, [recipes]);

  useEffect(() => {
    saveTeas(teas);
  }, [teas]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (text: string, tone: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), text, tone });
  };

  // --- Cooking computed ---
  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? null,
    [recipes, selectedRecipeId]
  );

  const searchTokens = useMemo(() => splitSearchTokens(searchQuery), [searchQuery]);

  const recipeMeta = useMemo(() => {
    const difficultyCounts: Record<RecipeDifficulty, number> = {
      easy: 0,
      normal: 0,
      special: 0,
    };
    const ingredientBucketCounts: Record<IngredientCountFilter, number> = {
      all: recipes.length,
      simple: 0,
      medium: 0,
      many: 0,
    };
    const categoryCounts = new Map<string, number>();
    const mainIngredientCounts = new Map<string, number>();
    const byId = new Map<
      string,
      { difficulty: RecipeDifficulty; coreCount: number; cookMinutes: number | null }
    >();
    let quickTimeCount = 0;

    for (const r of recipes) {
      const difficulty = getEffectiveDifficulty(r);
      const coreCount = getEffectiveCoreCount(r);
      const cookMinutes = parseCookMinutes(r.cookTime);
      byId.set(r.id, { difficulty, coreCount, cookMinutes });

      difficultyCounts[difficulty] += 1;
      if (coreCount <= 4) ingredientBucketCounts.simple += 1;
      else if (coreCount <= 7) ingredientBucketCounts.medium += 1;
      else ingredientBucketCounts.many += 1;

      if (cookMinutes !== null && cookMinutes <= 15) {
        quickTimeCount += 1;
      }

      const cat = r.category.trim();
      if (cat) categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);

      if (r.mainIngredients) {
        for (const raw of r.mainIngredients) {
          const item = raw.trim();
          if (item) {
            mainIngredientCounts.set(
              item,
              (mainIngredientCounts.get(item) ?? 0) + 1
            );
          }
        }
      }
    }

    return {
      byId,
      difficultyCounts,
      ingredientBucketCounts,
      categoryCounts,
      mainIngredientCounts,
      quickTimeCount,
    };
  }, [recipes]);

  const categories = useMemo(() => {
    return Array.from(recipeMeta.categoryCounts.keys()).sort((a, b) => {
      const diff =
        (recipeMeta.categoryCounts.get(b) ?? 0) -
        (recipeMeta.categoryCounts.get(a) ?? 0);
      if (diff !== 0) return diff;
      return a.localeCompare(b, 'ko');
    });
  }, [recipeMeta.categoryCounts]);

  const availableMainIngredients = useMemo(
    () =>
      MAIN_INGREDIENT_OPTIONS.map((item) => ({
        name: item,
        count: recipeMeta.mainIngredientCounts.get(item) ?? 0,
      })).filter((entry) => entry.count > 0),
    [recipeMeta.mainIngredientCounts]
  );

  const favoriteRecipeCount = useMemo(
    () => recipes.filter((r) => r.isFavorite).length,
    [recipes]
  );

  const reviewNeededCount = useMemo(
    () => recipes.filter((r) => Boolean(r.reviewNeeded)).length,
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    const list = recipes.filter((r) => {
      if (favoritesOnly && !r.isFavorite) return false;
      if (reviewNeededOnly && !r.reviewNeeded) return false;
      if (selectedCategory !== '전체' && r.category.trim() !== selectedCategory) {
        return false;
      }

      const meta = recipeMeta.byId.get(r.id);
      const difficulty = meta?.difficulty ?? getEffectiveDifficulty(r);
      const coreCount = meta?.coreCount ?? getEffectiveCoreCount(r);
      const cookMinutes = meta?.cookMinutes ?? parseCookMinutes(r.cookTime);

      if (selectedDifficulty !== 'all' && difficulty !== selectedDifficulty) {
        return false;
      }

      if (selectedStyle && !(r.styles ?? []).includes(selectedStyle)) {
        return false;
      }

      if (!matchesIngredientCount(coreCount, ingredientCountFilter)) {
        return false;
      }

      if (quickTimeOnly && (cookMinutes === null || cookMinutes > 15)) {
        return false;
      }

      if (selectedMainIngredients.length > 0) {
        const recipeMains = r.mainIngredients ?? [];
        const matched =
          mainIngredientMode === 'and'
            ? selectedMainIngredients.every((item) => recipeMains.includes(item))
            : selectedMainIngredients.some((item) => recipeMains.includes(item));
        if (!matched) return false;
      }

      if (!matchesSearchQuery(r, searchQuery, searchMode)) {
        return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      switch (sortKey) {
        case 'latest':
          return b.updatedAt.localeCompare(a.updatedAt);
        case 'ingredientsAsc': {
          const coreA =
            recipeMeta.byId.get(a.id)?.coreCount ?? getEffectiveCoreCount(a);
          const coreB =
            recipeMeta.byId.get(b.id)?.coreCount ?? getEffectiveCoreCount(b);
          if (coreA !== coreB) return coreA - coreB;
          if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        }
        case 'timeAsc': {
          const minA =
            recipeMeta.byId.get(a.id)?.cookMinutes ?? parseCookMinutes(a.cookTime);
          const minB =
            recipeMeta.byId.get(b.id)?.cookMinutes ?? parseCookMinutes(b.cookTime);
          if (minA !== null && minB !== null && minA !== minB) return minA - minB;
          if (minA !== null && minB === null) return -1;
          if (minA === null && minB !== null) return 1;
          const coreA =
            recipeMeta.byId.get(a.id)?.coreCount ?? getEffectiveCoreCount(a);
          const coreB =
            recipeMeta.byId.get(b.id)?.coreCount ?? getEffectiveCoreCount(b);
          if (coreA !== coreB) return coreA - coreB;
          return b.updatedAt.localeCompare(a.updatedAt);
        }
        case 'title':
          return a.title.localeCompare(b.title, 'ko');
        case 'favorites':
        default:
          if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }, [
    recipes,
    recipeMeta,
    searchQuery,
    searchMode,
    selectedCategory,
    selectedDifficulty,
    selectedStyle,
    ingredientCountFilter,
    quickTimeOnly,
    selectedMainIngredients,
    mainIngredientMode,
    sortKey,
    favoritesOnly,
    reviewNeededOnly,
  ]);

  const visibleRecipes = useMemo(
    () => filteredRecipes.slice(0, visibleRecipeCount),
    [filteredRecipes, visibleRecipeCount]
  );

  const remainingRecipeCount = Math.max(
    0,
    filteredRecipes.length - visibleRecipes.length
  );

  const isQuickAllActive =
    selectedDifficulty === 'all' &&
    selectedStyle === null &&
    !favoritesOnly &&
    !reviewNeededOnly &&
    selectedCategory === '전체' &&
    ingredientCountFilter === 'all' &&
    !quickTimeOnly &&
    selectedMainIngredients.length === 0;

  const activeDetailFilterCount =
    (selectedDifficulty !== 'all' ? 1 : 0) +
    (ingredientCountFilter !== 'all' ? 1 : 0) +
    (quickTimeOnly ? 1 : 0) +
    selectedMainIngredients.length +
    (selectedCategory !== '전체' ? 1 : 0) +
    (sortKey !== 'favorites' ? 1 : 0);

  const hasCookFilters =
    Boolean(searchQuery.trim()) || !isQuickAllActive || sortKey !== 'favorites';

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (selectedDifficulty !== 'all') {
      chips.push({
        key: `diff-${selectedDifficulty}`,
        label: DIFFICULTY_LABELS[selectedDifficulty],
        onRemove: () => setSelectedDifficulty('all'),
      });
    }
    if (favoritesOnly) {
      chips.push({
        key: 'fav',
        label: '즐겨찾기',
        onRemove: () => setFavoritesOnly(false),
      });
    }
    if (reviewNeededOnly) {
      chips.push({
        key: 'review',
        label: '확인 필요',
        onRemove: () => setReviewNeededOnly(false),
      });
    }
    if (selectedStyle) {
      chips.push({
        key: `style-${selectedStyle}`,
        label: selectedStyle,
        onRemove: () => setSelectedStyle(null),
      });
    }
    if (ingredientCountFilter !== 'all') {
      chips.push({
        key: `ing-count-${ingredientCountFilter}`,
        label: INGREDIENT_COUNT_CHIP_LABELS[ingredientCountFilter],
        onRemove: () => setIngredientCountFilter('all'),
      });
    }
    if (quickTimeOnly) {
      chips.push({
        key: 'quick-time',
        label: '15분 이내',
        onRemove: () => setQuickTimeOnly(false),
      });
    }
    for (const item of selectedMainIngredients) {
      chips.push({
        key: `main-${item}`,
        label: item,
        onRemove: () =>
          setSelectedMainIngredients((prev) => prev.filter((v) => v !== item)),
      });
    }
    if (selectedCategory !== '전체') {
      chips.push({
        key: `cat-${selectedCategory}`,
        label: selectedCategory,
        onRemove: () => setSelectedCategory('전체'),
      });
    }
    if (sortKey !== 'favorites') {
      chips.push({
        key: `sort-${sortKey}`,
        label: SORT_CHIP_LABELS[sortKey],
        onRemove: () => setSortKey('favorites'),
      });
    }
    return chips;
  }, [
    selectedDifficulty,
    favoritesOnly,
    reviewNeededOnly,
    selectedStyle,
    ingredientCountFilter,
    quickTimeOnly,
    selectedMainIngredients,
    selectedCategory,
    sortKey,
  ]);

  useEffect(() => {
    if (selectedCategory !== '전체' && !categories.includes(selectedCategory)) {
      setSelectedCategory('전체');
    }
  }, [categories, selectedCategory]);

  useEffect(() => {
    if (reviewNeededOnly && reviewNeededCount === 0) {
      setReviewNeededOnly(false);
    }
  }, [reviewNeededOnly, reviewNeededCount]);

  useEffect(() => {
    setVisibleRecipeCount(RECIPE_PAGE_SIZE);
  }, [
    searchQuery,
    searchMode,
    selectedCategory,
    selectedDifficulty,
    selectedStyle,
    ingredientCountFilter,
    quickTimeOnly,
    selectedMainIngredients,
    mainIngredientMode,
    sortKey,
    favoritesOnly,
    reviewNeededOnly,
  ]);

  // --- Tea computed ---
  const selectedTea = useMemo(
    () => teas.find((t) => t.id === selectedTeaId) ?? null,
    [teas, selectedTeaId]
  );

  const teaTypes = useMemo(() => {
    const set = new Set<string>();
    for (const t of teas) {
      if (t.teaType.trim()) set.add(t.teaType.trim());
    }
    return Array.from(set);
  }, [teas]);

  const favoriteTeaCount = useMemo(
    () => teas.filter((t) => t.isFavorite).length,
    [teas]
  );

  const filteredTeas = useMemo(() => {
    const q = teaSearchQuery.trim().toLowerCase();
    return teas
      .filter((t) => {
        if (teaFavoritesOnly && !t.isFavorite) return false;
        if (selectedTeaType !== '전체' && t.teaType !== selectedTeaType) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          t.name,
          t.teaType,
          t.origin,
          t.harvest,
          t.vendor,
          t.notes,
          ...t.tastingLogs.flatMap((l) => [l.memo, l.vessel, ...l.flavorTags]),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [teas, teaSearchQuery, selectedTeaType, teaFavoritesOnly]);

  useEffect(() => {
    if (selectedTeaType !== '전체' && !teaTypes.includes(selectedTeaType)) {
      setSelectedTeaType('전체');
    }
  }, [teaTypes, selectedTeaType]);

  // --- Tab & Navigation ---
  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setSelectedRecipeId(null);
    setSelectedTeaId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setSelectedRecipeId(null);
    setSelectedTeaId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Cooking Handlers ---
  const handleToggleFavoriteRecipe = (id: string) => {
    setRecipes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isFavorite: !r.isFavorite } : r))
    );
  };

  const handleSaveRecipe = (input: RecipeInput, editingId?: string) => {
    const now = new Date().toISOString();
    if (editingId) {
      const prevTarget = recipes.find((r) => r.id === editingId);
      const nextRecipes = recipes.map((r) =>
        r.id === editingId ? { ...r, ...input, updatedAt: now } : r
      );

      if (prevTarget) {
        const prevPhotoIds = collectRecipePhotoIds([prevTarget]);
        if (prevPhotoIds.length > 0) {
          const usedPhotoIds = new Set([
            ...collectRecipePhotoIds(nextRecipes),
            ...collectTeaPhotoIds(teas),
          ]);
          for (const photoId of prevPhotoIds) {
            if (!usedPhotoIds.has(photoId)) {
              void deletePhotoDataUrl(photoId);
            }
          }
        }
      }

      setRecipes(nextRecipes);
      setIsRecipeFormOpen(false);
      setEditingRecipe(null);
      showToast('레시피 수정 내용을 저장했습니다.');
      return;
    }

    const newRecipe: Recipe = {
      id: generateRecipeId(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    setRecipes((prev) => [newRecipe, ...prev]);
    setIsRecipeFormOpen(false);
    setSelectedRecipeId(newRecipe.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('새 레시피를 저장했습니다.');
  };

  const handleDeleteRecipe = (id: string) => {
    const target = recipes.find((r) => r.id === id);
    const remainingRecipes = recipes.filter((r) => r.id !== id);
    if (target) {
      const targetPhotoIds = collectRecipePhotoIds([target]);
      if (targetPhotoIds.length > 0) {
        const usedPhotoIds = new Set([
          ...collectRecipePhotoIds(remainingRecipes),
          ...collectTeaPhotoIds(teas),
        ]);
        for (const photoId of targetPhotoIds) {
          if (!usedPhotoIds.has(photoId)) {
            void deletePhotoDataUrl(photoId);
          }
        }
      }
    }
    setRecipes(remainingRecipes);
    clearCheckedIngredients(id);
    setSelectedRecipeId(null);
    showToast('레시피를 삭제했습니다.');
  };

  // --- Tea Handlers ---
  const handleToggleFavoriteTea = (id: string) => {
    setTeas((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isFavorite: !t.isFavorite } : t))
    );
  };

  const handleSaveTea = (input: TeaNoteInput, editingId?: string) => {
    const now = new Date().toISOString();
    if (editingId) {
      setTeas((prev) =>
        prev.map((t) =>
          t.id === editingId ? { ...t, ...input, updatedAt: now } : t
        )
      );
      setIsTeaFormOpen(false);
      setEditingTea(null);
      showToast('차 노트 수정 내용을 저장했습니다.');
      return;
    }

    const newTea: TeaNote = {
      id: generateTeaId(),
      ...input,
      tastingLogs: [],
      createdAt: now,
      updatedAt: now,
    };
    setTeas((prev) => [newTea, ...prev]);
    setIsTeaFormOpen(false);
    setSelectedTeaId(newTea.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('새 차 노트를 저장했습니다.');
  };

  const handleDeleteTea = (id: string) => {
    const target = teas.find((t) => t.id === id);
    if (target) {
      if (target.photoId) void deletePhotoDataUrl(target.photoId);
      for (const log of target.tastingLogs) {
        if (log.photoId) void deletePhotoDataUrl(log.photoId);
      }
    }
    setTeas((prev) => prev.filter((t) => t.id !== id));
    setSelectedTeaId(null);
    showToast('차 노트를 삭제했습니다.');
  };

  // --- Tasting Log Handlers ---
  const handleOpenAddLog = (defaultVessel: string, defaultSummary: string) => {
    setEditingLog(null);
    setLogDefaults({ vessel: defaultVessel, summary: defaultSummary });
    setIsLogModalOpen(true);
  };

  const handleSaveTastingLog = (
    logInput: Omit<TastingLog, 'id' | 'createdAt'>,
    editingLogId?: string
  ) => {
    if (!selectedTeaId) return;
    const now = new Date().toISOString();

    setTeas((prev) =>
      prev.map((t) => {
        if (t.id !== selectedTeaId) return t;
        let nextLogs: TastingLog[];
        if (editingLogId) {
          nextLogs = t.tastingLogs.map((l) =>
            l.id === editingLogId ? { ...l, ...logInput } : l
          );
        } else {
          const newLog: TastingLog = {
            id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            ...logInput,
            createdAt: now,
          };
          nextLogs = [newLog, ...t.tastingLogs];
        }
        nextLogs.sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            b.createdAt.localeCompare(a.createdAt)
        );
        return { ...t, tastingLogs: nextLogs, updatedAt: now };
      })
    );

    setIsLogModalOpen(false);
    setEditingLog(null);
    showToast(
      editingLogId ? '시음 기록을 수정했습니다.' : '오늘의 시음 기록을 저장했습니다.'
    );
  };

  const handleDeleteTastingLog = (logId: string) => {
    if (!selectedTeaId) return;
    const targetTea = teas.find((t) => t.id === selectedTeaId);
    const targetLog = targetTea?.tastingLogs.find((l) => l.id === logId);
    if (targetLog?.photoId) {
      void deletePhotoDataUrl(targetLog.photoId);
    }

    setTeas((prev) =>
      prev.map((t) =>
        t.id === selectedTeaId
          ? {
              ...t,
              tastingLogs: t.tastingLogs.filter((l) => l.id !== logId),
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
    showToast('시음 기록을 삭제했습니다.');
  };

  // --- Backup & Restore ---
  const handleExport = async () => {
    if (isExportingRef.current) return;
    if (recipes.length === 0 && teas.length === 0) {
      showToast('내보낼 데이터가 없습니다.', 'error');
      return;
    }
    isExportingRef.current = true;
    try {
      const hasPhotos =
        collectRecipePhotoIds(recipes).length > 0 ||
        collectTeaPhotoIds(teas).length > 0;
      if (hasPhotos) {
        showToast('사진 포함 백업 파일을 준비하는 중입니다.');
      }
      const filename = await downloadUnifiedBackupJson(recipes, teas);
      showToast(`${filename} 파일로 백업했습니다.`);
    } catch {
      showToast('백업 파일 생성 중 문제가 발생했습니다.', 'error');
    } finally {
      isExportingRef.current = false;
    }
  };

  const handleImport = async (data: ParsedBackupResult, mode: ImportMode) => {
    let importedPhotoCount = 0;
    if (data.media) {
      importedPhotoCount = await importMediaMap(data.media);
    }

    const photoSuffix =
      importedPhotoCount > 0 ? `, 사진 ${importedPhotoCount}장` : '';

    if (mode === 'overwrite') {
      if (data.recipes.length > 0) setRecipes(data.recipes);
      if (data.teas.length > 0) setTeas(data.teas);
      setSelectedRecipeId(null);
      setSelectedTeaId(null);
      setSelectedCategory('전체');
      setSelectedDifficulty('all');
      setSelectedStyle(null);
      setIngredientCountFilter('all');
      setQuickTimeOnly(false);
      setSelectedMainIngredients([]);
      setMainIngredientMode('and');
      setSortKey('favorites');
      setSearchMode('and');
      setSelectedTeaType('전체');
      setFavoritesOnly(false);
      setReviewNeededOnly(false);
      setTeaFavoritesOnly(false);
      setVisibleRecipeCount(RECIPE_PAGE_SIZE);
      setIsImportOpen(false);
      showToast(
        `요리 ${data.recipes.length}개, 차 ${data.teas.length}개${photoSuffix}로 덮어썼습니다.`
      );
    } else {
      if (data.recipes.length > 0) {
        setRecipes((prev) => mergeRecipes(prev, data.recipes));
      }
      if (data.teas.length > 0) {
        setTeas((prev) => mergeTeas(prev, data.teas));
      }
      setIsImportOpen(false);
      showToast(
        `요리 ${data.recipes.length}개, 차 ${data.teas.length}개${photoSuffix}를 병합했습니다.`
      );
    }
  };

  const handleRestoreSamples = () => {
    setRecipes((prev) => mergeRecipes(prev, SEED_RECIPES));
    setTeas((prev) => mergeTeas(prev, SEED_TEAS));
    setIsImportOpen(false);
    showToast('기본 요리 3종과 리산오룡 샘플을 추가했습니다.');
  };

  const handleClearClassificationFilters = () => {
    setSelectedCategory('전체');
    setSelectedDifficulty('all');
    setSelectedStyle(null);
    setIngredientCountFilter('all');
    setQuickTimeOnly(false);
    setSelectedMainIngredients([]);
    setMainIngredientMode('and');
    setFavoritesOnly(false);
    setReviewNeededOnly(false);
  };

  const handleResetCookFilters = () => {
    setSearchQuery('');
    setSearchMode('and');
    setSortKey('favorites');
    handleClearClassificationFilters();
  };

  const handleToggleMainIngredientFilter = (ingredient: string) => {
    setSelectedMainIngredients((prev) =>
      prev.includes(ingredient)
        ? prev.filter((item) => item !== ingredient)
        : [...prev, ingredient]
    );
  };

  const handleFilterByIngredient = (ingredient: string) => {
    setSearchQuery('');
    setSearchMode('and');
    handleClearClassificationFilters();
    setSelectedMainIngredients([ingredient]);
    setSelectedRecipeId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterByStyle = (style: string) => {
    setSearchQuery('');
    setSearchMode('and');
    handleClearClassificationFilters();
    setSelectedStyle(style);
    setSelectedRecipeId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetTeaFilters = () => {
    setTeaSearchQuery('');
    setSelectedTeaType('전체');
    setTeaFavoritesOnly(false);
  };

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#2C2A27]">
      <Header
        activeTab={activeTab}
        recipeCount={recipes.length}
        teaCount={teas.length}
        onSelectTab={handleSelectTab}
        onGoHome={handleGoHome}
        onExport={handleExport}
        onOpenImport={() => setIsImportOpen(true)}
      />

      {!selectedRecipe && !selectedTea && <InstallAppBanner />}

      <main>
        {activeTab === 'cook' ? (
          selectedRecipe ? (
            <RecipeDetail
              recipe={selectedRecipe}
              onBack={() => {
                setSelectedRecipeId(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onEdit={(r) => {
                setEditingRecipe(r);
                setIsRecipeFormOpen(true);
              }}
              onDelete={handleDeleteRecipe}
              onToggleFavorite={handleToggleFavoriteRecipe}
              onFilterByIngredient={handleFilterByIngredient}
              onFilterByStyle={handleFilterByStyle}
            />
          ) : (
            <div className="mx-auto max-w-3xl px-4 pb-28 pt-4">
              {/* Cooking Search */}
              <div className="mb-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8E877D]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="제목, 여러 재료(예: 두부 계란), 태그 검색"
                    aria-label="레시피 검색"
                    className="min-h-[48px] w-full rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] pl-10 pr-10 text-[15px] text-[#2C2A27] shadow-[0_2px_8px_rgba(44,42,39,0.025)] placeholder:text-[#A49D93] focus:border-[#5E7E64] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="검색어 지우기"
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#8E877D] hover:bg-[#F3EDE3]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {searchTokens.length >= 2 && (
                  <div className="mt-2 flex items-center justify-between gap-2 px-1">
                    <span className="text-[12px] text-[#787168]">
                      검색어 {searchTokens.length}개 조합 방식
                    </span>
                    <div
                      className="inline-flex rounded-full border border-[#E2D9CB] bg-[#F4EFE7] p-0.5"
                      role="group"
                      aria-label="다중 검색 조건"
                    >
                      <button
                        type="button"
                        onClick={() => setSearchMode('and')}
                        aria-pressed={searchMode === 'and'}
                        className={`min-h-[28px] rounded-full px-2.5 text-[11.5px] font-semibold transition-colors ${
                          searchMode === 'and'
                            ? 'bg-[#5E7E64] text-[#FFFDF9]'
                            : 'text-[#6C665E] hover:text-[#2C2A27]'
                        }`}
                      >
                        모두 포함
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchMode('or')}
                        aria-pressed={searchMode === 'or'}
                        className={`min-h-[28px] rounded-full px-2.5 text-[11.5px] font-semibold transition-colors ${
                          searchMode === 'or'
                            ? 'bg-[#5E7E64] text-[#FFFDF9]'
                            : 'text-[#6C665E] hover:text-[#2C2A27]'
                        }`}
                      >
                        하나라도
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 1-Line Quick Classification Chips */}
              <div className="no-scrollbar mb-3 flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={handleClearClassificationFilters}
                  aria-pressed={isQuickAllActive}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                    isQuickAllActive
                      ? 'bg-[#5E7E64] text-[#FFFDF9]'
                      : 'border border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                  }`}
                >
                  전체
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedDifficulty((prev) =>
                      prev === 'easy' ? 'all' : 'easy'
                    )
                  }
                  aria-pressed={selectedDifficulty === 'easy'}
                  className={`min-h-[38px] shrink-0 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                    selectedDifficulty === 'easy'
                      ? 'border-[#8FB196] bg-[#E8F2EA] text-[#33553A]'
                      : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                  }`}
                >
                  평소 쉬움
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedDifficulty((prev) =>
                      prev === 'special' ? 'all' : 'special'
                    )
                  }
                  aria-pressed={selectedDifficulty === 'special'}
                  className={`min-h-[38px] shrink-0 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                    selectedDifficulty === 'special'
                      ? 'border-[#E0B99A] bg-[#FBF0E7] text-[#8F4B20]'
                      : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#FCF4ED]'
                  }`}
                >
                  정성/특별
                </button>

                <button
                  type="button"
                  onClick={() => setFavoritesOnly((v) => !v)}
                  aria-pressed={favoritesOnly}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                    favoritesOnly
                      ? 'border-[#DFBA78] bg-[#FDF5E6] text-[#9A6919]'
                      : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F6F1E9]'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      favoritesOnly
                        ? 'fill-[#D69B3A] text-[#D69B3A]'
                        : 'text-[#B5A99A]'
                    }`}
                  />
                  <span>즐겨찾기</span>
                  <span className="text-[12px] opacity-80">
                    {favoriteRecipeCount}
                  </span>
                </button>

                <span
                  className="h-5 w-px shrink-0 bg-[#E4DBD0]"
                  aria-hidden="true"
                />

                {QUICK_STYLE_CHIPS.map((style) => {
                  const active = selectedStyle === style;
                  return (
                    <button
                      key={style}
                      type="button"
                      onClick={() =>
                        setSelectedStyle((prev) => (prev === style ? null : style))
                      }
                      aria-pressed={active}
                      className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#5E7E64] text-[#FFFDF9]'
                          : 'border border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                      }`}
                    >
                      {style}
                    </button>
                  );
                })}

                {reviewNeededCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setReviewNeededOnly((v) => !v)}
                    aria-pressed={reviewNeededOnly}
                    className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                      reviewNeededOnly
                        ? 'border-[#E8BC8E] bg-[#FDF0E3] text-[#9A5218]'
                        : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#FCF5EC]'
                    }`}
                  >
                    <AlertCircle
                      className={`h-3.5 w-3.5 ${
                        reviewNeededOnly ? 'text-[#C26A22]' : 'text-[#B5A99A]'
                      }`}
                    />
                    <span>확인 필요</span>
                    <span className="text-[12px] opacity-80">
                      {reviewNeededCount}
                    </span>
                  </button>
                )}
              </div>

              {/* Detail Filter Toggle & Result Count Row */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="text-[13px] text-[#787168]">
                  {recipes.length > 0 &&
                    (hasCookFilters ? (
                      <>
                        전체 {recipes.length}건 중{' '}
                        <strong className="font-bold text-[#4B6851]">
                          {filteredRecipes.length}
                        </strong>
                        건
                      </>
                    ) : (
                      <>
                        전체{' '}
                        <strong className="font-bold text-[#4B6851]">
                          {recipes.length}
                        </strong>
                        건
                      </>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDetailFilterOpen((v) => !v)}
                    aria-expanded={isDetailFilterOpen}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      isDetailFilterOpen || activeDetailFilterCount > 0
                        ? 'border-[#8FA994] bg-[#EBF2EC] text-[#3D5942]'
                        : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F5F1EA]'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>상세 필터</span>
                    {activeDetailFilterCount > 0 && (
                      <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#5E7E64] px-1 text-[11px] font-bold text-[#FFFDF9] tabular-nums">
                        {activeDetailFilterCount}
                      </span>
                    )}
                    {isDetailFilterOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 opacity-80" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                    )}
                  </button>
                </div>
              </div>

              {/* Collapsible Detail Filter Panel */}
              {isDetailFilterOpen && (
                <section
                  aria-label="상세 필터 패널"
                  className="mb-3.5 space-y-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-4 shadow-[0_2px_10px_rgba(44,42,39,0.03)]"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#EFE9DF] pb-2.5">
                    <span className="text-[13.5px] font-bold text-[#2C2A27]">
                      세부 조건과 정렬
                    </span>
                    <button
                      type="button"
                      onClick={handleResetCookFilters}
                      disabled={!hasCookFilters}
                      className="text-[12.5px] font-semibold text-[#5E7E64] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-[#B8B1A7] disabled:no-underline"
                    >
                      조건 초기화
                    </button>
                  </div>

                  {/* Difficulty */}
                  <div className="space-y-2">
                    <p className="text-[12.5px] font-bold text-[#5F5952]">
                      난이도(간단 정도)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { value: 'all', label: '전체', count: recipes.length },
                          {
                            value: 'easy',
                            label: DIFFICULTY_LABELS.easy,
                            count: recipeMeta.difficultyCounts.easy,
                          },
                          {
                            value: 'normal',
                            label: DIFFICULTY_LABELS.normal,
                            count: recipeMeta.difficultyCounts.normal,
                          },
                          {
                            value: 'special',
                            label: DIFFICULTY_LABELS.special,
                            count: recipeMeta.difficultyCounts.special,
                          },
                        ] as const
                      ).map((opt) => {
                        const active = selectedDifficulty === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSelectedDifficulty(opt.value)}
                            aria-pressed={active}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#5E7E64] text-[#FFFDF9]'
                                : 'border border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#F2F6F3]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className="text-[11.5px] opacity-75 tabular-nums">
                              {opt.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Core Ingredient Count + Quick Time */}
                  <div className="space-y-2">
                    <p className="text-[12.5px] font-bold text-[#5F5952]">
                      핵심 재료 수와 조리시간
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {INGREDIENT_COUNT_OPTIONS.map((opt) => {
                        const active = ingredientCountFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setIngredientCountFilter(opt.value)}
                            aria-pressed={active}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#5E7E64] text-[#FFFDF9]'
                                : 'border border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#F2F6F3]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className="text-[11.5px] opacity-75 tabular-nums">
                              {recipeMeta.ingredientBucketCounts[opt.value]}
                            </span>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setQuickTimeOnly((v) => !v)}
                        aria-pressed={quickTimeOnly}
                        className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                          quickTimeOnly
                            ? 'border-[#8FB196] bg-[#E8F2EA] text-[#33553A]'
                            : 'border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#F2F6F3]'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>15분 이내</span>
                        <span className="text-[11.5px] opacity-75 tabular-nums">
                          {recipeMeta.quickTimeCount}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Main Ingredients */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[12.5px] font-bold text-[#5F5952]">
                        주재료(냉장고 파먹기, 다중 선택)
                      </p>
                      {selectedMainIngredients.length >= 2 && (
                        <div
                          className="inline-flex rounded-full border border-[#E2D9CB] bg-[#F4EFE7] p-0.5"
                          role="group"
                          aria-label="주재료 조합 방식"
                        >
                          <button
                            type="button"
                            onClick={() => setMainIngredientMode('and')}
                            aria-pressed={mainIngredientMode === 'and'}
                            className={`min-h-[26px] rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                              mainIngredientMode === 'and'
                                ? 'bg-[#5E7E64] text-[#FFFDF9]'
                                : 'text-[#6C665E] hover:text-[#2C2A27]'
                            }`}
                          >
                            모두 포함
                          </button>
                          <button
                            type="button"
                            onClick={() => setMainIngredientMode('or')}
                            aria-pressed={mainIngredientMode === 'or'}
                            className={`min-h-[26px] rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                              mainIngredientMode === 'or'
                                ? 'bg-[#5E7E64] text-[#FFFDF9]'
                                : 'text-[#6C665E] hover:text-[#2C2A27]'
                            }`}
                          >
                            하나라도
                          </button>
                        </div>
                      )}
                    </div>

                    {availableMainIngredients.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {availableMainIngredients.map((entry) => {
                          const active = selectedMainIngredients.includes(
                            entry.name
                          );
                          return (
                            <button
                              key={entry.name}
                              type="button"
                              onClick={() =>
                                handleToggleMainIngredientFilter(entry.name)
                              }
                              aria-pressed={active}
                              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                                active
                                  ? 'border-[#C9B396] bg-[#F3EADD] text-[#5A4732]'
                                  : 'border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#FAF5ED]'
                              }`}
                            >
                              <span>{entry.name}</span>
                              <span className="text-[11.5px] opacity-75 tabular-nums">
                                {entry.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-[#FAF7F2] px-3 py-2 text-[12.5px] text-[#8A8379]">
                        레시피 수정이나 등록 화면에서 주재료를 선택하면 이곳에서 모아볼 수 있습니다.
                      </p>
                    )}
                  </div>

                  {/* Categories */}
                  {categories.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[12.5px] font-bold text-[#5F5952]">
                        음식 종류(카테고리)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('전체')}
                          aria-pressed={selectedCategory === '전체'}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                            selectedCategory === '전체'
                              ? 'bg-[#5E7E64] text-[#FFFDF9]'
                              : 'border border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#F2F6F3]'
                          }`}
                        >
                          <span>전체</span>
                          <span className="text-[11.5px] opacity-75 tabular-nums">
                            {recipes.length}
                          </span>
                        </button>
                        {categories.map((cat) => {
                          const active = selectedCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setSelectedCategory(cat)}
                              aria-pressed={active}
                              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                                active
                                  ? 'bg-[#5E7E64] text-[#FFFDF9]'
                                  : 'border border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#F2F6F3]'
                              }`}
                            >
                              <span>{cat}</span>
                              <span className="text-[11.5px] opacity-75 tabular-nums">
                                {recipeMeta.categoryCounts.get(cat) ?? 0}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sort */}
                  <div className="space-y-2 border-t border-[#EFE9DF] pt-3">
                    <p className="text-[12.5px] font-bold text-[#5F5952]">정렬</p>
                    <div className="flex flex-wrap gap-1.5">
                      {SORT_OPTIONS.map((opt) => {
                        const active = sortKey === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSortKey(opt.value)}
                            aria-pressed={active}
                            className={`min-h-[34px] rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#5E7E64] text-[#FFFDF9]'
                                : 'border border-[#E7DFD3] bg-[#FAF7F2] text-[#5F5952] hover:bg-[#F2F6F3]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}

              {/* Active Filter Summary Chips */}
              {activeFilterChips.length > 0 && (
                <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`${chip.label} 필터 해제`}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#D4E2D7] bg-[#EFF5F0] px-2.5 py-0.5 text-[12px] font-semibold text-[#3F5F45] transition-colors hover:bg-[#E2ECE4]"
                    >
                      <span>{chip.label}</span>
                      <X className="h-3 w-3 opacity-80" />
                    </button>
                  ))}
                  {hasCookFilters && (
                    <button
                      type="button"
                      onClick={handleResetCookFilters}
                      className="px-1.5 py-1 text-[12px] font-semibold text-[#5E7E64] underline-offset-2 hover:underline"
                    >
                      초기화
                    </button>
                  )}
                </div>
              )}

              {filteredRecipes.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {visibleRecipes.map((recipe) => (
                      <RecipeCard
                        key={recipe.id}
                        recipe={recipe}
                        onSelect={(r) => {
                          setSelectedRecipeId(r.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onToggleFavorite={handleToggleFavoriteRecipe}
                      />
                    ))}
                  </div>

                  {remainingRecipeCount > 0 && (
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleRecipeCount((prev) => prev + RECIPE_PAGE_SIZE)
                        }
                        className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-[#D8E3DA] bg-[#FFFDF9] px-6 py-2.5 text-[14px] font-bold text-[#3D5942] shadow-[0_2px_8px_rgba(44,42,39,0.03)] transition-colors hover:border-[#5E7E64] hover:bg-[#EDF3EE] active:scale-[0.99]"
                      >
                        더 보기 (남은 {remainingRecipeCount}건)
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DFD6C9] bg-[#FFFDF9] px-6 py-14 text-center">
                  <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF2EC] text-[#5E7E64]">
                    <UtensilsCrossed className="h-7 w-7" />
                  </span>
                  {recipes.length === 0 ? (
                    <>
                      <p className="mb-1 text-[16px] font-bold text-[#2C2A27]">
                        아직 등록된 레시피가 없습니다
                      </p>
                      <p className="mb-5 text-[14px] text-[#7D766D]">
                        나만의 첫 번째 요리 레시피를 기록해 보세요.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRecipe(null);
                          setIsRecipeFormOpen(true);
                        }}
                        className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#5E7E64] px-5 py-2.5 text-[14.5px] font-bold text-white hover:bg-[#4B6851]"
                      >
                        <Plus className="h-4.5 w-4.5" />
                        <span>첫 레시피 작성하기</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="mb-1 text-[16px] font-bold text-[#2C2A27]">
                        조건에 맞는 레시피가 없습니다
                      </p>
                      <p className="mb-4 text-[14px] text-[#7D766D]">
                        검색어나 카테고리 필터를 바꿔서 다시 찾아보세요.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetCookFilters}
                        className="inline-flex min-h-[42px] items-center rounded-xl border border-[#D8E2DA] bg-[#EBF2EC] px-4 py-2 text-[14px] font-semibold text-[#4B6851] hover:bg-[#DFECE1]"
                      >
                        전체 레시피 보기
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* FAB for Cook Tab */}
              <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 mx-auto flex max-w-3xl justify-end px-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRecipe(null);
                    setIsRecipeFormOpen(true);
                  }}
                  className="pointer-events-auto inline-flex min-h-[54px] items-center gap-2 rounded-full bg-[#5E7E64] px-5 text-[15px] font-bold text-[#FFFDF9] shadow-[0_8px_24px_rgba(75,104,81,0.34)] transition-all hover:bg-[#4B6851] active:scale-[0.96]"
                >
                  <Plus className="h-5 w-5" strokeWidth={2.5} />
                  <span>새 레시피</span>
                </button>
              </div>
            </div>
          )
        ) : selectedTea ? (
          <TeaDetail
            tea={selectedTea}
            onBack={() => {
              setSelectedTeaId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onEditTea={(t) => {
              setEditingTea(t);
              setIsTeaFormOpen(true);
            }}
            onDeleteTea={handleDeleteTea}
            onToggleFavorite={handleToggleFavoriteTea}
            onOpenAddLog={handleOpenAddLog}
            onEditLog={(log) => {
              setEditingLog(log);
              setIsLogModalOpen(true);
            }}
            onDeleteLog={handleDeleteTastingLog}
          />
        ) : (
          <div className="mx-auto max-w-3xl px-4 pb-28 pt-4">
            {/* Tea Search */}
            <div className="relative mb-3.5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8E877D]" />
              <input
                type="search"
                value={teaSearchQuery}
                onChange={(e) => setTeaSearchQuery(e.target.value)}
                placeholder="차 이름, 산지, 향미 태그, 시음 메모 검색"
                aria-label="차 노트 검색"
                className="min-h-[48px] w-full rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] pl-10 pr-10 text-[15px] text-[#2C2A27] shadow-[0_2px_8px_rgba(44,42,39,0.025)] placeholder:text-[#A49D93] focus:border-[#5E7E64] focus:outline-none"
              />
              {teaSearchQuery && (
                <button
                  type="button"
                  onClick={() => setTeaSearchQuery('')}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#8E877D] hover:bg-[#F3EDE3]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Tea Filter Strip */}
            <div className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setTeaFavoritesOnly((v) => !v)}
                aria-pressed={teaFavoritesOnly}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                  teaFavoritesOnly
                    ? 'border-[#DFBA78] bg-[#FDF5E6] text-[#9A6919]'
                    : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F6F1E9]'
                }`}
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    teaFavoritesOnly
                      ? 'fill-[#D69B3A] text-[#D69B3A]'
                      : 'text-[#B5A99A]'
                  }`}
                />
                <span>즐겨찾기</span>
                <span className="text-[12px] opacity-80">
                  {favoriteTeaCount}
                </span>
              </button>

              <span
                className="h-5 w-px shrink-0 bg-[#E4DBD0]"
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={() => setSelectedTeaType('전체')}
                className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                  selectedTeaType === '전체'
                    ? 'bg-[#5E7E64] text-[#FFFDF9]'
                    : 'border border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                }`}
              >
                전체
              </button>

              {teaTypes.map((tType) => (
                <button
                  key={tType}
                  type="button"
                  onClick={() => setSelectedTeaType(tType)}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                    selectedTeaType === tType
                      ? 'bg-[#5E7E64] text-[#FFFDF9]'
                      : 'border border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                  }`}
                >
                  {tType}
                </button>
              ))}
            </div>

            {(teaSearchQuery.trim() ||
              selectedTeaType !== '전체' ||
              teaFavoritesOnly) && (
              <div className="mb-3 flex items-center justify-between text-[13px] text-[#787168]">
                <span>
                  검색 결과{' '}
                  <strong className="font-bold text-[#4B6851]">
                    {filteredTeas.length}
                  </strong>
                  개
                </span>
                <button
                  type="button"
                  onClick={handleResetTeaFilters}
                  className="font-medium text-[#5E7E64] underline-offset-2 hover:underline"
                >
                  필터 초기화
                </button>
              </div>
            )}

            {filteredTeas.length > 0 ? (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {filteredTeas.map((tea) => (
                  <TeaCard
                    key={tea.id}
                    tea={tea}
                    onSelect={(item) => {
                      setSelectedTeaId(item.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onToggleFavorite={handleToggleFavoriteTea}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DFD6C9] bg-[#FFFDF9] px-6 py-14 text-center">
                <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF2EC] text-[#5E7E64]">
                  <Leaf className="h-7 w-7" />
                </span>
                {teas.length === 0 ? (
                  <>
                    <p className="mb-1 text-[16px] font-bold text-[#2C2A27]">
                      아직 등록된 차 노트가 없습니다
                    </p>
                    <p className="mb-5 text-[14px] text-[#7D766D]">
                      마시고 있는 차의 우림 조건과 시음 일지를 기록해 보세요.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTea(null);
                        setIsTeaFormOpen(true);
                      }}
                      className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#5E7E64] px-5 py-2.5 text-[14.5px] font-bold text-white hover:bg-[#4B6851]"
                    >
                      <Plus className="h-4.5 w-4.5" />
                      <span>첫 차 등록하기</span>
                    </button>
                  </>
                ) : (
                  <>
                    <p className="mb-1 text-[16px] font-bold text-[#2C2A27]">
                      조건에 맞는 차가 없습니다
                    </p>
                    <p className="mb-4 text-[14px] text-[#7D766D]">
                      검색어나 차 종류 필터를 바꿔서 다시 찾아보세요.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetTeaFilters}
                      className="inline-flex min-h-[42px] items-center rounded-xl border border-[#D8E2DA] bg-[#EBF2EC] px-4 py-2 text-[14px] font-semibold text-[#4B6851] hover:bg-[#DFECE1]"
                    >
                      전체 차 보기
                    </button>
                  </>
                )}
              </div>
            )}

            {/* FAB for Tea Tab */}
            <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 mx-auto flex max-w-3xl justify-end px-4">
              <button
                type="button"
                onClick={() => {
                  setEditingTea(null);
                  setIsTeaFormOpen(true);
                }}
                className="pointer-events-auto inline-flex min-h-[54px] items-center gap-2 rounded-full bg-[#5E7E64] px-5 text-[15px] font-bold text-[#FFFDF9] shadow-[0_8px_24px_rgba(75,104,81,0.34)] transition-all hover:bg-[#4B6851] active:scale-[0.96]"
              >
                <Plus className="h-5 w-5" strokeWidth={2.5} />
                <span>새 차 등록</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      {isRecipeFormOpen && (
        <RecipeFormModal
          initialRecipe={editingRecipe}
          existingCategories={categories}
          onClose={() => {
            setIsRecipeFormOpen(false);
            setEditingRecipe(null);
          }}
          onSave={handleSaveRecipe}
        />
      )}

      {isTeaFormOpen && (
        <TeaFormModal
          initialTea={editingTea}
          onClose={() => {
            setIsTeaFormOpen(false);
            setEditingTea(null);
          }}
          onSave={handleSaveTea}
        />
      )}

      {isLogModalOpen && selectedTea && (
        <TastingLogModal
          teaName={selectedTea.name}
          initialLog={editingLog}
          defaultVessel={logDefaults.vessel}
          defaultSummary={logDefaults.summary}
          onClose={() => {
            setIsLogModalOpen(false);
            setEditingLog(null);
          }}
          onSave={handleSaveTastingLog}
        />
      )}

      {isImportOpen && (
        <ImportModal
          currentRecipeCount={recipes.length}
          currentTeaCount={teas.length}
          onClose={() => setIsImportOpen(false)}
          onImport={handleImport}
          onRestoreSamples={handleRestoreSamples}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}

export default App;
