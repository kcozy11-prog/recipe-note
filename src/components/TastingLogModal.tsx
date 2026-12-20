import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Camera, Plus, Star, X } from 'lucide-react';
import type { TastingLog } from '../types/tea';
import { FLAVOR_TAG_SUGGESTIONS } from '../types/tea';
import {
  compressImageFile,
  generatePhotoId,
  loadPhotoDataUrl,
  savePhotoDataUrl,
} from '../utils/mediaStore';
import { getTodayDateString } from '../utils/teaStorage';

interface TastingLogModalProps {
  teaName: string;
  initialLog?: TastingLog | null;
  defaultVessel?: string;
  defaultSummary?: string;
  onClose: () => void;
  onSave: (log: Omit<TastingLog, 'id' | 'createdAt'>, editingId?: string) => void;
}

export function TastingLogModal({
  teaName,
  initialLog,
  defaultVessel = '',
  defaultSummary = '',
  onClose,
  onSave,
}: TastingLogModalProps) {
  const isEditing = Boolean(initialLog);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [date, setDate] = useState(initialLog?.date ?? getTodayDateString());
  const [vessel, setVessel] = useState(initialLog?.vessel ?? defaultVessel);
  const [brewingSummary, setBrewingSummary] = useState(
    initialLog?.brewingSummary ?? defaultSummary
  );
  const [rating, setRating] = useState(initialLog?.rating ?? 4);
  const [flavorTags, setFlavorTags] = useState<string[]>(
    initialLog?.flavorTags ?? []
  );
  const [customTag, setCustomTag] = useState('');
  const [memo, setMemo] = useState(initialLog?.memo ?? '');

  const [existingPhotoId, setExistingPhotoId] = useState<string | undefined>(
    initialLog?.photoId
  );
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [pendingPhotoDataUrl, setPendingPhotoDataUrl] = useState<string | null>(
    null
  );
  const [photoLoading, setPhotoLoading] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (existingPhotoId && !pendingPhotoDataUrl) {
      loadPhotoDataUrl(existingPhotoId).then((url) => {
        if (active) setPhotoPreviewUrl(url);
      });
    }
    return () => {
      active = false;
    };
  }, [existingPhotoId, pendingPhotoDataUrl]);

  const toggleTag = (tag: string) => {
    setFlavorTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const cleaned = customTag.trim().replace(/^#/, '');
    if (!cleaned) return;
    if (!flavorTags.includes(cleaned)) {
      setFlavorTags((prev) => [...prev, cleaned]);
    }
    setCustomTag('');
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.8);
      setPendingPhotoDataUrl(compressed);
      setPhotoPreviewUrl(compressed);
    } finally {
      setPhotoLoading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    let finalPhotoId = existingPhotoId;
    if (pendingPhotoDataUrl) {
      finalPhotoId = generatePhotoId();
      await savePhotoDataUrl(finalPhotoId, pendingPhotoDataUrl);
    }

    onSave(
      {
        date: date || getTodayDateString(),
        vessel: vessel.trim(),
        brewingSummary: brewingSummary.trim(),
        rating,
        flavorTags,
        memo: memo.trim(),
        photoId: finalPhotoId,
      },
      initialLog?.id
    );
  };

  const allDisplayTags = Array.from(
    new Set([...FLAVOR_TAG_SUGGESTIONS, ...flavorTags])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E7DFD3] bg-[#FAF7F2] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7DFD3] bg-[#FFFDF9] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-[#2C2A27]">
              {isEditing ? '시음 기록 수정' : '오늘의 시음 기록'}
            </h2>
            <p className="truncate text-[12.5px] text-[#7D766D]">{teaName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C665E] hover:bg-[#F3EDE3]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          id="tasting-log-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-5"
        >
          {/* Date & Star Rating */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                시음 날짜
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 text-[14px] text-[#2C2A27]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                오늘의 만족도
              </label>
              <div className="flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star}점`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#FDF5E6]"
                  >
                    <Star
                      className={`h-6 w-6 transition-transform active:scale-90 ${
                        star <= rating
                          ? 'fill-[#D69B3A] text-[#D69B3A]'
                          : 'text-[#D6CEC2]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Vessel & Brewing Summary */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                사용한 다구
              </label>
              <input
                type="text"
                value={vessel}
                onChange={(e) => setVessel(e.target.value)}
                placeholder="예) 백자 개완 110ml"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 text-[14px] text-[#2C2A27]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                우림 조건 메모
              </label>
              <input
                type="text"
                value={brewingSummary}
                onChange={(e) => setBrewingSummary(e.target.value)}
                placeholder="예) 5.5g / 96℃ / 5포까지"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 text-[14px] text-[#2C2A27]"
              />
            </div>
          </div>

          {/* Flavor Tags */}
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[#3C3833]">
              향미 키워드
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allDisplayTags.map((tag) => {
                const active = flavorTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`min-h-[34px] rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                      active
                        ? 'bg-[#5E7E64] text-white'
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#EDF3EE]'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTag();
                  }
                }}
                placeholder="직접 향미 태그 추가 (예 배꽃향, 복숭아)"
                className="min-h-[40px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3 text-[13.5px] text-[#2C2A27]"
              />
              <button
                type="button"
                onClick={handleAddCustomTag}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#C8D8CB] bg-[#EDF3EE] px-3 text-[13px] font-semibold text-[#3D5942]"
              >
                <Plus className="h-4 w-4" />
                <span>추가</span>
              </button>
            </div>
          </div>

          {/* Tasting Notes */}
          <div className="space-y-1.5">
            <label className="block text-[13px] font-bold text-[#3C3833]">
              시음 소감
            </label>
            <textarea
              rows={4}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="첫 향, 수색(탕색), 목넘김, 포수별 맛 변화나 다음에 조절할 점을 기록해 보세요."
              className="w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
            />
          </div>

          {/* Optional Cup / Tea Liquor Photo */}
          <div className="space-y-1.5">
            <label className="block text-[13px] font-bold text-[#3C3833]">
              찻물(탕색) 또는 찻자리 사진 (선택)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            {photoPreviewUrl ? (
              <div className="flex items-center gap-3 rounded-2xl border border-[#E2D9CB] bg-[#FFFDF9] p-3">
                <img
                  src={photoPreviewUrl}
                  alt="시음 사진 미리보기"
                  className="h-18 w-18 rounded-xl object-cover"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[38px] rounded-xl border border-[#D8E3DA] bg-[#EDF3EE] px-3 text-[12.5px] font-semibold text-[#3D5942]"
                  >
                    변경
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExistingPhotoId(undefined);
                      setPendingPhotoDataUrl(null);
                      setPhotoPreviewUrl(null);
                    }}
                    className="min-h-[38px] rounded-xl border border-[#E8C5BE] bg-[#FCEEEB] px-3 text-[12.5px] font-semibold text-[#A94637]"
                  >
                    제거
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={photoLoading}
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C9D7CB] bg-[#FFFDF9] text-[13.5px] font-semibold text-[#4B6851] hover:bg-[#F4F8F5]"
              >
                <Camera className="h-4.5 w-4.5" />
                <span>{photoLoading ? '사진 압축 중...' : '찻물 사진 첨부하기'}</span>
              </button>
            )}
          </div>
        </form>

        <div className="flex items-center gap-2.5 border-t border-[#E7DFD3] bg-[#FFFDF9] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] text-[14.5px] font-semibold text-[#4C4741]"
          >
            취소
          </button>
          <button
            type="submit"
            form="tasting-log-form"
            className="min-h-[46px] flex-[1.6] rounded-xl bg-[#5E7E64] text-[14.5px] font-bold text-white hover:bg-[#4B6851]"
          >
            {isEditing ? '기록 수정 완료' : '시음 기록 저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
