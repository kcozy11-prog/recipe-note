import { BookOpen, Download, Leaf, Upload, UtensilsCrossed } from 'lucide-react';

export type AppTab = 'cook' | 'tea';

interface HeaderProps {
  activeTab: AppTab;
  recipeCount: number;
  teaCount: number;
  onSelectTab: (tab: AppTab) => void;
  onGoHome: () => void;
  onExport: () => void;
  onOpenImport: () => void;
}

export function Header({
  activeTab,
  recipeCount,
  teaCount,
  onSelectTab,
  onGoHome,
  onExport,
  onOpenImport,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E7DFD3] bg-[#FAF7F2]/94 backdrop-blur-md">
      <div className="mx-auto max-w-3xl px-4 pb-2.5 pt-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="group flex min-h-[42px] items-center gap-2.5 rounded-xl pr-2 text-left transition-opacity active:opacity-75"
            aria-label="홈으로 이동"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5E7E64] text-[#FFFDF9] shadow-xs transition-transform group-hover:scale-[1.03]">
              <BookOpen className="h-5 w-5" strokeWidth={2.1} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-[#2C2A27]">
                나만의 레시피 노트
              </h1>
              <p className="text-[12px] text-[#7D766D]">
                요리{' '}
                <span className="font-semibold text-[#4B6851]">{recipeCount}</span>
                {' / 차 '}
                <span className="font-semibold text-[#4B6851]">{teaCount}</span>
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onExport}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 py-2 text-[13px] font-medium text-[#4A4640] transition-colors hover:border-[#C5D5C7] hover:bg-[#F3F7F4] active:bg-[#EBF2EC]"
              title="JSON 파일로 백업 내보내기"
            >
              <Download className="h-4 w-4 text-[#5E7E64]" />
              <span>내보내기</span>
            </button>

            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 py-2 text-[13px] font-medium text-[#4A4640] transition-colors hover:border-[#C5D5C7] hover:bg-[#F3F7F4] active:bg-[#EBF2EC]"
              title="JSON 백업 파일 가져오기"
            >
              <Upload className="h-4 w-4 text-[#5E7E64]" />
              <span>가져오기</span>
            </button>
          </div>
        </div>

        {/* Cook / Tea Mode Tabs */}
        <nav
          aria-label="노트 전환"
          className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E7DFD3] bg-[#F2ECE2] p-1"
        >
          <button
            type="button"
            onClick={() => onSelectTab('cook')}
            aria-current={activeTab === 'cook' ? 'page' : undefined}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-[14px] font-bold transition-all ${
              activeTab === 'cook'
                ? 'bg-[#FFFDF9] text-[#2C2A27] shadow-xs'
                : 'text-[#6C665E] hover:text-[#2C2A27]'
            }`}
          >
            <UtensilsCrossed
              className={`h-4 w-4 ${
                activeTab === 'cook' ? 'text-[#5E7E64]' : 'text-[#8E877D]'
              }`}
            />
            <span>요리 레시피</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                activeTab === 'cook'
                  ? 'bg-[#EBF2EC] text-[#4B6851]'
                  : 'bg-[#E6DFD3] text-[#787168]'
              }`}
            >
              {recipeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('tea')}
            aria-current={activeTab === 'tea' ? 'page' : undefined}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-[14px] font-bold transition-all ${
              activeTab === 'tea'
                ? 'bg-[#FFFDF9] text-[#2C2A27] shadow-xs'
                : 'text-[#6C665E] hover:text-[#2C2A27]'
            }`}
          >
            <Leaf
              className={`h-4 w-4 ${
                activeTab === 'tea' ? 'text-[#5E7E64]' : 'text-[#8E877D]'
              }`}
            />
            <span>차 노트</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                activeTab === 'tea'
                  ? 'bg-[#EBF2EC] text-[#4B6851]'
                  : 'bg-[#E6DFD3] text-[#787168]'
              }`}
            >
              {teaCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
