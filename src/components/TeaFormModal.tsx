import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Camera, Plus, Star, Trash2, X } from 'lucide-react';
import type {
  BrewingPreset,
  RepurchaseIntent,
  TeaNote,
  TeaNoteInput,
} from '../types/tea';
import { REPURCHASE_LABELS, TEA_TYPES } from '../types/tea';
import {
  compressImageFile,
  generatePhotoId,
  loadPhotoDataUrl,
  savePhotoDataUrl,
} from '../utils/mediaStore';

interface TeaFormModalProps {
  initialTea?: TeaNote | null;
  onClose: () => void;
  onSave: (input: TeaNoteInput, editingId?: string) => void;
}

interface EditablePreset {
  id: string;
  name: string;
  leafGrams: string;
  waterMl: string;
  tempC: string;
  rinseSeconds: string;
  steepSecondsText: string;
  note: string;
}

function toEditablePresets(presets?: BrewingPreset[]): EditablePreset[] {
  if (!presets || presets.length === 0) {
    return [
      {
        id: `preset-${Date.now()}`,
        name: '개완 / 다관',
        leafGrams: '5g',
        waterMl: '110ml',
        tempC: '95℃',
        rinseSeconds: '5',
        steepSecondsText: '45, 40, 50, 65, 80',
        note: '',
      },
    ];
  }
  return presets.map((p) => ({
    id: p.id,
    name: p.name,
    leafGrams: p.leafGrams,
    waterMl: p.waterMl,
    tempC: p.tempC,
    rinseSeconds: String(p.rinseSeconds || 0),
    steepSecondsText: p.steepSeconds.join(', '),
    note: p.note ?? '',
  }));
}

function parseSteepSeconds(text: string): number[] {
  const nums = text
    .split(/[,\s/]+/)
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isFinite(n) && n > 0)
    .map((n) => Math.max(5, Math.round(n)));
  return nums.length > 0 ? nums : [45, 40, 50];
}

export function TeaFormModal({
  initialTea,
  onClose,
  onSave,
}: TeaFormModalProps) {
  const isEditing = Boolean(initialTea);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialTea?.name ?? '');
  const [teaType, setTeaType] = useState(initialTea?.teaType ?? '청차(우롱)');
  const [origin, setOrigin] = useState(initialTea?.origin ?? '');
  const [harvest, setHarvest] = useState(initialTea?.harvest ?? '');
  const [vendor, setVendor] = useState(initialTea?.vendor ?? '');
  const [weight, setWeight] = useState(initialTea?.weight ?? '');
  const [isFavorite, setIsFavorite] = useState(initialTea?.isFavorite ?? false);
  const [repurchase, setRepurchase] = useState<RepurchaseIntent>(
    initialTea?.repurchase ?? ''
  );
  const [notes, setNotes] = useState(initialTea?.notes ?? '');
  const [presets, setPresets] = useState<EditablePreset[]>(() =>
    toEditablePresets(initialTea?.presets)
  );

  const [existingPhotoId, setExistingPhotoId] = useState<string | undefined>(
    initialTea?.photoId
  );
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [pendingPhotoDataUrl, setPendingPhotoDataUrl] = useState<string | null>(
    null
  );
  const [photoLoading, setPhotoLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    setError('');
    try {
      const compressed = await compressImageFile(file, 900, 0.8);
      setPendingPhotoDataUrl(compressed);
      setPhotoPreviewUrl(compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '사진을 처리하는 중 오류가 발생했습니다.'
      );
    } finally {
      setPhotoLoading(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = () => {
    setExistingPhotoId(undefined);
    setPendingPhotoDataUrl(null);
    setPhotoPreviewUrl(null);
  };

  const updatePreset = (
    idx: number,
    field: keyof EditablePreset,
    value: string
  ) => {
    setPresets((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    );
  };

  const addPreset = () => {
    setPresets((prev) => [
      ...prev,
      {
        id: `preset-${Date.now()}-${prev.length}`,
        name: prev.length === 1 ? '머그 / 티팟' : `우림 ${prev.length + 1}`,
        leafGrams: '3~4g',
        waterMl: '300ml',
        tempC: '95℃',
        rinseSeconds: '0',
        steepSecondsText: '120, 150, 180',
        note: '',
      },
    ]);
  };

  const removePreset = (idx: number) => {
    setPresets((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('차 이름을 입력해 주세요.');
      return;
    }

    let finalPhotoId = existingPhotoId;
    if (pendingPhotoDataUrl) {
      finalPhotoId = generatePhotoId();
      try {
        await savePhotoDataUrl(finalPhotoId, pendingPhotoDataUrl);
      } catch {
        setError('사진 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }
    }

    const builtPresets: BrewingPreset[] = presets.map((p, idx) => ({
      id: p.id || `preset-${Date.now()}-${idx}`,
      name: p.name.trim() || `우림 ${idx + 1}`,
      leafGrams: p.leafGrams.trim(),
      waterMl: p.waterMl.trim(),
      tempC: p.tempC.trim(),
      rinseSeconds: Math.max(0, Math.round(Number(p.rinseSeconds) || 0)),
      steepSeconds: parseSteepSeconds(p.steepSecondsText),
      note: p.note.trim(),
    }));

    onSave(
      {
        name: trimmedName,
        teaType: teaType.trim() || '기타',
        origin: origin.trim(),
        harvest: harvest.trim(),
        vendor: vendor.trim(),
        weight: weight.trim(),
        isFavorite,
        repurchase,
        photoId: finalPhotoId,
        presets: builtPresets,
        notes: notes.trim(),
      },
      initialTea?.id
    );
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
        <div className="flex items-center justify-between border-b border-[#E7DFD3] bg-[#FFFDF9] px-5 py-4">
          <h2 className="text-[18px] font-bold text-[#2C2A27]">
            {isEditing ? '차 노트 수정' : '새 차 등록'}
          </h2>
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
          id="tea-editor-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          {error && (
            <div className="rounded-xl border border-[#E8C5BE] bg-[#FCEEEB] px-4 py-3 text-[13.5px] font-medium text-[#A94637]">
              {error}
            </div>
          )}

          {/* Photo Picker */}
          <div className="space-y-2">
            <label className="block text-[13.5px] font-bold text-[#3C3833]">
              차 패키지 또는 찻잎 사진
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
                  alt="차 미리보기"
                  className="h-20 w-20 rounded-xl object-cover"
                />
                <div className="flex flex-1 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] rounded-xl border border-[#D8E3DA] bg-[#EDF3EE] px-3 py-1.5 text-[13px] font-semibold text-[#3D5942]"
                  >
                    사진 바꾸기
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="min-h-[40px] rounded-xl border border-[#E8C5BE] bg-[#FCEEEB] px-3 py-1.5 text-[13px] font-semibold text-[#A94637]"
                  >
                    사진 삭제
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoLoading}
                className="flex min-h-[76px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C9D7CB] bg-[#FFFDF9] px-4 py-3 text-[14px] font-semibold text-[#4B6851] hover:border-[#5E7E64] hover:bg-[#F4F8F5]"
              >
                <Camera className="h-5 w-5" />
                <span>
                  {photoLoading ? '사진 압축 중...' : '사진 선택 또는 촬영 (자동 용량 압축)'}
                </span>
              </button>
            )}
          </div>

          {/* Name + Favorite */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="tea-name"
                className="text-[13.5px] font-bold text-[#3C3833]"
              >
                차 이름 <span className="text-[#C25B4B]">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsFavorite((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold ${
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
              id="tea-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="예) 리산오룡 (梨山)"
              className="min-h-[46px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2.5 text-[15px] text-[#2C2A27] placeholder:text-[#ABA49A] focus:border-[#5E7E64] focus:outline-none"
            />
          </div>

          {/* Tea Type */}
          <div className="space-y-2">
            <label className="block text-[13.5px] font-bold text-[#3C3833]">
              차 종류
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TEA_TYPES.map((t) => {
                const selected = teaType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTeaType(t)}
                    className={`min-h-[34px] rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                      selected
                        ? 'bg-[#5E7E64] text-white'
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#F2F6F3]'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Origin, Harvest, Weight, Vendor */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                산지 및 해발
              </label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="예) 대만 리산 (2,000~2,600m)"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14px] text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                수확 시기 또는 등급
              </label>
              <input
                type="text"
                value={harvest}
                onChange={(e) => setHarvest(e.target.value)}
                placeholder="예) 2026 춘차 / 동차"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14px] text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                용량
              </label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="예) 50g"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14px] text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-bold text-[#3C3833]">
                구매처
              </label>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="예) 티하우스 이름"
                className="min-h-[44px] w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2 text-[14px] text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
              />
            </div>
          </div>

          {/* Repurchase intent */}
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[#3C3833]">
              재구매 의사
            </label>
            <div className="flex flex-wrap gap-2">
              {(['', 'yes', 'maybe', 'no'] as RepurchaseIntent[]).map((val) => {
                const label = val === '' ? '미정' : REPURCHASE_LABELS[val];
                const active = repurchase === val;
                return (
                  <button
                    key={val || 'none'}
                    type="button"
                    onClick={() => setRepurchase(val)}
                    className={`min-h-[36px] rounded-full px-3.5 py-1 text-[13px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#5E7E64] text-white'
                        : 'border border-[#E2D9CB] bg-[#FFFDF9] text-[#5C564E] hover:bg-[#F2F6F3]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brewing Presets */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[13.5px] font-bold text-[#3C3833]">
                우림 레시피 (타이머 연동)
              </label>
              <button
                type="button"
                onClick={addPreset}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold text-[#4B6851] hover:bg-[#EBF2EC]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>다구 프리셋 추가</span>
              </button>
            </div>

            {presets.map((preset, idx) => (
              <div
                key={preset.id}
                className="space-y-3 rounded-2xl border border-[#E4DDD2] bg-[#FFFDF9] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={preset.name}
                    onChange={(e) => updatePreset(idx, 'name', e.target.value)}
                    placeholder="프리셋 이름 (예 개완 / 다관)"
                    className="min-h-[40px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-3 text-[14px] font-bold text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
                  />
                  {presets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePreset(idx)}
                      aria-label="프리셋 삭제"
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#9A9186] hover:bg-[#FCEEEB] hover:text-[#C25B4B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#6C665E]">
                      찻잎 양
                    </label>
                    <input
                      type="text"
                      value={preset.leafGrams}
                      onChange={(e) =>
                        updatePreset(idx, 'leafGrams', e.target.value)
                      }
                      placeholder="5~6g"
                      className="min-h-[40px] w-full rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-2.5 text-[13.5px] text-[#2C2A27]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#6C665E]">
                      물 양
                    </label>
                    <input
                      type="text"
                      value={preset.waterMl}
                      onChange={(e) =>
                        updatePreset(idx, 'waterMl', e.target.value)
                      }
                      placeholder="110ml"
                      className="min-h-[40px] w-full rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-2.5 text-[13.5px] text-[#2C2A27]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#6C665E]">
                      물 온도
                    </label>
                    <input
                      type="text"
                      value={preset.tempC}
                      onChange={(e) =>
                        updatePreset(idx, 'tempC', e.target.value)
                      }
                      placeholder="95~98℃"
                      className="min-h-[40px] w-full rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-2.5 text-[13.5px] text-[#2C2A27]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[110px_1fr]">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#6C665E]">
                      세차(초, 0=없음)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={preset.rinseSeconds}
                      onChange={(e) =>
                        updatePreset(idx, 'rinseSeconds', e.target.value)
                      }
                      className="min-h-[40px] w-full rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-2.5 text-[13.5px] text-[#2C2A27]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#6C665E]">
                      포수별 우림 시간(초, 쉼표로 구분)
                    </label>
                    <input
                      type="text"
                      value={preset.steepSecondsText}
                      onChange={(e) =>
                        updatePreset(idx, 'steepSecondsText', e.target.value)
                      }
                      placeholder="45, 40, 50, 65, 80"
                      className="min-h-[40px] w-full rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-3 text-[13.5px] text-[#2C2A27]"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={preset.note}
                  onChange={(e) => updatePreset(idx, 'note', e.target.value)}
                  placeholder="이 우림 방식에 대한 짧은 팁 (선택)"
                  className="min-h-[40px] w-full rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-3 text-[13px] text-[#2C2A27]"
                />
              </div>
            ))}
          </div>

          {/* General Notes */}
          <div className="space-y-1.5">
            <label
              htmlFor="tea-notes"
              className="block text-[13.5px] font-bold text-[#3C3833]"
            >
              차 메모 및 보관 팁
            </label>
            <textarea
              id="tea-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="냉침 비율, 보관법, 어울리는 다과 등을 적어 두세요."
              className="w-full rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-[#2C2A27] focus:border-[#5E7E64] focus:outline-none"
            />
          </div>
        </form>

        <div className="flex items-center gap-2.5 border-t border-[#E7DFD3] bg-[#FFFDF9] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FAF7F2] px-4 text-[15px] font-semibold text-[#4C4741] hover:bg-[#EFE8DD]"
          >
            취소
          </button>
          <button
            type="submit"
            form="tea-editor-form"
            className="min-h-[48px] flex-[1.6] rounded-xl bg-[#5E7E64] px-4 text-[15px] font-bold text-[#FFFDF9] shadow-xs hover:bg-[#4B6851]"
          >
            {isEditing ? '수정 내용 저장' : '차 노트 저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
