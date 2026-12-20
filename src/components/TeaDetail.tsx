import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Coffee,
  Droplets,
  Leaf,
  Lightbulb,
  MapPin,
  Pencil,
  Plus,
  Scale,
  Star,
  Store,
  Thermometer,
  Trash2,
  X,
} from 'lucide-react';
import type { TastingLog, TeaNote } from '../types/tea';
import { REPURCHASE_LABELS } from '../types/tea';
import { PhotoImage } from './PhotoImage';
import { TeaTimer } from './TeaTimer';

interface TeaDetailProps {
  tea: TeaNote;
  onBack: () => void;
  onEditTea: (tea: TeaNote) => void;
  onDeleteTea: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onOpenAddLog: (defaultVessel: string, defaultSummary: string) => void;
  onEditLog: (log: TastingLog) => void;
  onDeleteLog: (logId: string) => void;
}

export function TeaDetail({
  tea,
  onBack,
  onEditTea,
  onDeleteTea,
  onToggleFavorite,
  onOpenAddLog,
  onEditLog,
  onDeleteLog,
}: TeaDetailProps) {
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [confirmDeleteTea, setConfirmDeleteTea] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPresetIdx(0);
    setConfirmDeleteTea(false);
  }, [tea.id]);

  const activePreset = tea.presets[selectedPresetIdx] ?? tea.presets[0];

  const handleQuickAddLog = () => {
    const vessel = activePreset?.name ?? '';
    const parts = [
      activePreset?.leafGrams,
      activePreset?.waterMl,
      activePreset?.tempC,
    ].filter(Boolean);
    onOpenAddLog(vessel, parts.join(' / '));
  };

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
            onClick={() => onToggleFavorite(tea.id)}
            aria-label={tea.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors active:scale-95 ${
              tea.isFavorite
                ? 'border-[#E8CE9C] bg-[#FDF5E6] text-[#D69B3A]'
                : 'border-[#E7DFD3] bg-[#FFFDF9] text-[#9B948A] hover:bg-[#F7F3EC]'
            }`}
          >
            <Star
              className={`h-5 w-5 ${tea.isFavorite ? 'fill-[#D69B3A]' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => onEditTea(tea)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] px-3.5 py-2 text-[14px] font-medium text-[#3D3A35] transition-colors hover:border-[#C5D5C7] hover:bg-[#F3F7F4] active:scale-[0.98]"
          >
            <Pencil className="h-4 w-4 text-[#5E7E64]" />
            <span>수정</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteTea(true)}
            aria-label="차 노트 삭제"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E7DFD3] bg-[#FFFDF9] text-[#8E6A65] transition-colors hover:border-[#E5C1BA] hover:bg-[#FCEEEB] hover:text-[#C25B4B] active:scale-95"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hero Tea Profile Card */}
      <section className="mb-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {tea.photoId && (
            <button
              type="button"
              onClick={() => {}}
              className="w-full shrink-0 overflow-hidden rounded-2xl border border-[#E7DFD3] bg-[#F3EDE3] sm:h-40 sm:w-32"
              aria-label="사진 크게 보기"
            >
              <PhotoImage
                photoId={tea.photoId}
                alt={tea.name}
                className="h-56 w-full cursor-zoom-in object-cover sm:h-full"
                onClick={(src) => setLightboxSrc(src)}
              />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#EBF2EC] px-3 py-1 text-[12.5px] font-semibold text-[#4B6851]">
                {tea.teaType || '기타'}
              </span>
              {tea.repurchase && (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                    tea.repurchase === 'yes'
                      ? 'bg-[#FDF5E6] text-[#A8741F]'
                      : tea.repurchase === 'no'
                        ? 'bg-[#FCEEEB] text-[#A94637]'
                        : 'bg-[#F2ECE2] text-[#6C665E]'
                  }`}
                >
                  {REPURCHASE_LABELS[tea.repurchase]}
                </span>
              )}
            </div>

            <h2 className="mb-3 text-[22px] leading-snug font-bold tracking-tight text-[#2C2A27] sm:text-[24px]">
              {tea.name}
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#5F5952]">
              {tea.origin && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F3EC] px-3 py-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#5E7E64]" />
                  <span>{tea.origin}</span>
                </span>
              )}
              {tea.harvest && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F3EC] px-3 py-1.5">
                  <Leaf className="h-3.5 w-3.5 text-[#5E7E64]" />
                  <span>{tea.harvest}</span>
                </span>
              )}
              {tea.weight && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F3EC] px-3 py-1.5">
                  <Scale className="h-3.5 w-3.5 text-[#5E7E64]" />
                  <span>{tea.weight}</span>
                </span>
              )}
              {tea.vendor && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F3EC] px-3 py-1.5">
                  <Store className="h-3.5 w-3.5 text-[#5E7E64]" />
                  <span>{tea.vendor}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Brewing Presets + One-Touch Timer */}
      {activePreset && (
        <section className="mb-4 rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[16.5px] font-bold text-[#2C2A27]">
              우림 레시피
            </h3>

            {tea.presets.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {tea.presets.map((p, idx) => {
                  const selected = idx === selectedPresetIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPresetIdx(idx)}
                      className={`min-h-[36px] rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${
                        selected
                          ? 'bg-[#5E7E64] text-white'
                          : 'border border-[#E2D9CB] bg-[#FAF7F2] text-[#5C564E] hover:bg-[#EDF3EE]'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Key Brewing Parameters */}
          <div className="mb-3.5 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#EFE9DF] bg-[#FCFBF8] p-3 text-center">
              <div className="mb-1 flex items-center justify-center gap-1 text-[11.5px] text-[#7D766D]">
                <Leaf className="h-3.5 w-3.5 text-[#5E7E64]" />
                <span>찻잎</span>
              </div>
              <p className="text-[14.5px] font-bold text-[#2C2A27]">
                {activePreset.leafGrams || '-'}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE9DF] bg-[#FCFBF8] p-3 text-center">
              <div className="mb-1 flex items-center justify-center gap-1 text-[11.5px] text-[#7D766D]">
                <Droplets className="h-3.5 w-3.5 text-[#5E7E64]" />
                <span>물 양</span>
              </div>
              <p className="text-[14.5px] font-bold text-[#2C2A27]">
                {activePreset.waterMl || '-'}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE9DF] bg-[#FCFBF8] p-3 text-center">
              <div className="mb-1 flex items-center justify-center gap-1 text-[11.5px] text-[#7D766D]">
                <Thermometer className="h-3.5 w-3.5 text-[#5E7E64]" />
                <span>물 온도</span>
              </div>
              <p className="text-[14.5px] font-bold text-[#2C2A27]">
                {activePreset.tempC || '-'}
              </p>
            </div>
          </div>

          {activePreset.note && (
            <p className="mb-4 rounded-xl bg-[#F7F3EC] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#58524A]">
              {activePreset.note}
            </p>
          )}

          {/* Embedded Steep Timer */}
          <TeaTimer preset={activePreset} />
        </section>
      )}

      {/* General Tea Notes */}
      {tea.notes.trim() && (
        <section className="mb-4 rounded-2xl border border-dashed border-[#DFCEB2] bg-[#FCF8EE] p-5">
          <div className="mb-2 flex items-center gap-2 text-[#8C6526]">
            <Lightbulb className="h-4 w-4" />
            <h3 className="text-[15px] font-bold">차 메모 및 보관 팁</h3>
          </div>
          <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#4C4438]">
            {tea.notes}
          </p>
        </section>
      )}

      {/* Tasting Logs Section */}
      <section className="rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-[0_2px_12px_rgba(44,42,39,0.03)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Coffee className="h-4.5 w-4.5 text-[#5E7E64]" />
            <h3 className="text-[16.5px] font-bold text-[#2C2A27]">
              시음 일지
            </h3>
            <span className="rounded-full bg-[#EBF2EC] px-2.5 py-0.5 text-[12.5px] font-bold text-[#4B6851]">
              {tea.tastingLogs.length}건
            </span>
          </div>

          <button
            type="button"
            onClick={handleQuickAddLog}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#5E7E64] px-3.5 py-2 text-[13.5px] font-bold text-white transition-colors hover:bg-[#4B6851] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>오늘 시음 기록</span>
          </button>
        </div>

        {tea.tastingLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFD6C9] bg-[#FAF7F2] px-4 py-8 text-center">
            <p className="mb-1 text-[14.5px] font-semibold text-[#4C4741]">
              아직 시음 기록이 없습니다
            </p>
            <p className="mb-4 text-[13px] text-[#7D766D]">
              오늘 우린 물 온도와 향미, 느낌을 가볍게 남겨보세요.
            </p>
            <button
              type="button"
              onClick={handleQuickAddLog}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C6D8C9] bg-[#EBF2EC] px-4 py-2 text-[13.5px] font-bold text-[#3D5942] hover:bg-[#DFECE1]"
            >
              <Plus className="h-4 w-4" />
              <span>첫 시음 기록 남기기</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {tea.tastingLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-[#EFE9DF] bg-[#FCFBF8] p-4"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#3D3A35]">
                      <Calendar className="h-3.5 w-3.5 text-[#5E7E64]" />
                      {log.date}
                    </span>

                    <span
                      className="inline-flex items-center gap-0.5"
                      aria-label={`별점 ${log.rating}점`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= log.rating
                              ? 'fill-[#D69B3A] text-[#D69B3A]'
                              : 'text-[#DCD4C8]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditLog(log)}
                      aria-label="시음 기록 수정"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7D766D] hover:bg-[#EFE9DF] hover:text-[#2C2A27]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      aria-label="시음 기록 삭제"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9A7E79] hover:bg-[#FCEEEB] hover:text-[#C25B4B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {(log.vessel || log.brewingSummary) && (
                  <p className="mb-2 text-[12.5px] text-[#6C665E]">
                    {[log.vessel, log.brewingSummary].filter(Boolean).join(' / ')}
                  </p>
                )}

                {log.flavorTags.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {log.flavorTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#EBF2EC] px-2.5 py-0.5 text-[12px] font-medium text-[#4B6851]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {log.memo && (
                  <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#2C2A27]">
                    {log.memo}
                  </p>
                )}

                {log.photoId && (
                  <div className="mt-3">
                    <PhotoImage
                      photoId={log.photoId}
                      alt={`${tea.name} 시음 사진`}
                      className="h-44 w-full max-w-xs cursor-zoom-in rounded-xl border border-[#E7DFD3] object-cover"
                      onClick={(src) => setLightboxSrc(src)}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox Photo Preview */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="사진 닫기"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxSrc}
            alt={tea.name}
            className="max-h-[88dvh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Delete Tea Confirmation */}
      {confirmDeleteTea && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          onClick={() => setConfirmDeleteTea(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-2 text-[17px] font-bold text-[#2C2A27]">
              차 노트를 삭제할까요?
            </h3>
            <p className="mb-5 text-[14px] leading-relaxed text-[#6C665E]">
              <strong className="text-[#2C2A27]">{tea.name}</strong> 정보와
              시음 일지 {tea.tastingLogs.length}건이 함께 삭제됩니다.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTea(false)}
                className="min-h-[44px] rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-4 py-2 text-[14px] font-semibold text-[#4C4741] hover:bg-[#F1EAE0]"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => onDeleteTea(tea.id)}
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
