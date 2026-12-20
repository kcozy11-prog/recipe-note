import { useEffect, useMemo, useState } from 'react';
import { Leaf, Plus, Search, Star, UtensilsCrossed, X } from 'lucide-react';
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
import type { Recipe, RecipeInput } from './types/recipe';
import type { TastingLog, TeaNote, TeaNoteInput } from './types/tea';
import {
  clearCheckedIngredients,
  downloadUnifiedBackupJson,
  generateRecipeId,
  loadRecipes,
  mergeRecipes,
  ParsedBackupResult,
  saveRecipes,
} from './utils/storage';
import {
  generateTeaId,
  loadTeas,
  mergeTeas,
  saveTeas,
} from './utils/teaStorage';
import { deletePhotoDataUrl, importMediaMap } from './utils/mediaStore';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('cook');

  // Cooking recipes state
  const [recipes, setRecipes] = useState<Recipe[]>(() => loadRecipes());
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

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

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const r of recipes) {
      if (r.category.trim()) set.add(r.category.trim());
    }
    return Array.from(set);
  }, [recipes]);

  const favoriteRecipeCount = useMemo(
    () => recipes.filter((r) => r.isFavorite).length,
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recipes
      .filter((r) => {
        if (favoritesOnly && !r.isFavorite) return false;
        if (selectedCategory !== '전체' && r.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          r.title,
          r.category,
          r.servings,
          r.memo,
          ...r.ingredients,
          ...r.steps,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [recipes, searchQuery, selectedCategory, favoritesOnly]);

  useEffect(() => {
    if (selectedCategory !== '전체' && !categories.includes(selectedCategory)) {
      setSelectedCategory('전체');
    }
  }, [categories, selectedCategory]);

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
      setRecipes((prev) =>
        prev.map((r) =>
          r.id === editingId ? { ...r, ...input, updatedAt: now } : r
        )
      );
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
    setRecipes((prev) => prev.filter((r) => r.id !== id));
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
    if (recipes.length === 0 && teas.length === 0) {
      showToast('내보낼 데이터가 없습니다.', 'error');
      return;
    }
    try {
      const filename = await downloadUnifiedBackupJson(recipes, teas);
      showToast(`${filename} 파일로 백업했습니다.`);
    } catch {
      showToast('백업 파일 생성 중 문제가 발생했습니다.', 'error');
    }
  };

  const handleImport = async (data: ParsedBackupResult, mode: ImportMode) => {
    if (data.media) {
      await importMediaMap(data.media);
    }

    if (mode === 'overwrite') {
      if (data.recipes.length > 0) setRecipes(data.recipes);
      if (data.teas.length > 0) setTeas(data.teas);
      setSelectedRecipeId(null);
      setSelectedTeaId(null);
      setSelectedCategory('전체');
      setSelectedTeaType('전체');
      setFavoritesOnly(false);
      setTeaFavoritesOnly(false);
      setIsImportOpen(false);
      showToast(
        `요리 ${data.recipes.length}개, 차 ${data.teas.length}개로 덮어썼습니다.`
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
        `요리 ${data.recipes.length}개, 차 ${data.teas.length}개를 병합했습니다.`
      );
    }
  };

  const handleRestoreSamples = () => {
    setRecipes((prev) => mergeRecipes(prev, SEED_RECIPES));
    setTeas((prev) => mergeTeas(prev, SEED_TEAS));
    setIsImportOpen(false);
    showToast('기본 요리 3종과 리산오룡 샘플을 추가했습니다.');
  };

  const handleResetCookFilters = () => {
    setSearchQuery('');
    setSelectedCategory('전체');
    setFavoritesOnly(false);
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
            />
          ) : (
            <div className="mx-auto max-w-3xl px-4 pb-28 pt-4">
              {/* Cooking Search */}
              <div className="relative mb-3.5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8E877D]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="요리 제목, 재료, 메모로 검색해 보세요"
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

              {/* Cooking Filter Strip */}
              <div className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1">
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

                <button
                  type="button"
                  onClick={() => setSelectedCategory('전체')}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                    selectedCategory === '전체'
                      ? 'bg-[#5E7E64] text-[#FFFDF9]'
                      : 'border border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                  }`}
                >
                  전체
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#5E7E64] text-[#FFFDF9]'
                        : 'border border-[#E7DFD3] bg-[#FFFDF9] text-[#5F5952] hover:bg-[#F2F6F3]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {(searchQuery.trim() ||
                selectedCategory !== '전체' ||
                favoritesOnly) && (
                <div className="mb-3 flex items-center justify-between text-[13px] text-[#787168]">
                  <span>
                    검색 결과{' '}
                    <strong className="font-bold text-[#4B6851]">
                      {filteredRecipes.length}
                    </strong>
                    개
                  </span>
                  <button
                    type="button"
                    onClick={handleResetCookFilters}
                    className="font-medium text-[#5E7E64] underline-offset-2 hover:underline"
                  >
                    필터 초기화
                  </button>
                </div>
              )}

              {filteredRecipes.length > 0 ? (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {filteredRecipes.map((recipe) => (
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
