import { Droplets, Leaf, MapPin, MessageSquareText, Star, Thermometer } from 'lucide-react';
import type { TeaNote } from '../types/tea';
import { REPURCHASE_LABELS } from '../types/tea';
import { PhotoImage } from './PhotoImage';

interface TeaCardProps {
  tea: TeaNote;
  onSelect: (tea: TeaNote) => void;
  onToggleFavorite: (id: string) => void;
}

export function TeaCard({ tea, onSelect, onToggleFavorite }: TeaCardProps) {
  const firstPreset = tea.presets[0];
  const latestLog = tea.tastingLogs[0];

  return (
    <article
      onClick={() => onSelect(tea)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(tea);
        }
      }}
      className="group relative flex cursor-pointer flex-col rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-4 shadow-[0_2px_12px_rgba(44,42,39,0.03)] transition-all hover:border-[#C6D6C9] hover:shadow-[0_6px_20px_rgba(75,104,81,0.08)] active:scale-[0.99]"
    >
      <div className="flex items-start gap-3.5">
        {tea.photoId ? (
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E7DFD3] bg-[#F3EDE3]">
            <PhotoImage
              photoId={tea.photoId}
              alt={tea.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#E5DDD0] bg-[#EDF3EE] text-[#5E7E64]">
            <Leaf className="h-7 w-7" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-[#EBF2EC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#4B6851]">
                {tea.teaType || '기타'}
              </span>
              {tea.repurchase === 'yes' && (
                <span className="inline-flex items-center rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[11px] font-semibold text-[#9A6919]">
                  {REPURCHASE_LABELS.yes}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(tea.id);
              }}
              aria-label={tea.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
              className="-mr-1.5 -mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#FDF5E6] active:scale-95"
            >
              <Star
                className={`h-4.5 w-4.5 transition-colors ${
                  tea.isFavorite
                    ? 'fill-[#D69B3A] text-[#D69B3A]'
                    : 'text-[#C8BFB3] group-hover:text-[#B5A99A]'
                }`}
              />
            </button>
          </div>

          <h2 className="truncate text-[16.5px] leading-snug font-bold text-[#2C2A27] group-hover:text-[#3D5942]">
            {tea.name}
          </h2>

          {tea.origin && (
            <p className="mt-1 flex items-center gap-1 truncate text-[12.5px] text-[#6C665E]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8FA994]" />
              <span className="truncate">{tea.origin}</span>
            </p>
          )}
        </div>
      </div>

      {/* Brewing summary + tasting log count */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F3EC] px-3 py-2 text-[12.5px] text-[#5F5952]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {firstPreset?.tempC && (
            <span className="inline-flex items-center gap-1">
              <Thermometer className="h-3.5 w-3.5 text-[#5E7E64]" />
              <span>{firstPreset.tempC}</span>
            </span>
          )}
          {(firstPreset?.leafGrams || firstPreset?.waterMl) && (
            <span className="inline-flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-[#5E7E64]" />
              <span>
                {[firstPreset.leafGrams, firstPreset.waterMl]
                  .filter(Boolean)
                  .join(' / ')}
              </span>
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 font-medium text-[#4B6851]">
          <MessageSquareText className="h-3.5 w-3.5" />
          <span>시음 기록 {tea.tastingLogs.length}건</span>
        </span>
      </div>

      {latestLog && latestLog.flavorTags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {latestLog.flavorTags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[#E4DDD2] bg-[#FAF7F2] px-2 py-0.5 text-[11.5px] text-[#655F57]"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
