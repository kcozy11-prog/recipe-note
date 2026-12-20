import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  FileJson,
  FolderOpen,
  GitMerge,
  Loader2,
  RefreshCw,
  Replace,
  X,
} from 'lucide-react';
import { ParsedBackupResult, parseUnifiedBackupJson } from '../utils/storage';

export type ImportMode = 'merge' | 'overwrite';

interface ImportModalProps {
  currentRecipeCount: number;
  currentTeaCount: number;
  onClose: () => void;
  onImport: (data: ParsedBackupResult, mode: ImportMode) => Promise<void> | void;
  onRestoreSamples: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImportModal({
  currentRecipeCount,
  currentTeaCount,
  onClose,
  onImport,
  onRestoreSamples,
}: ImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [filename, setFilename] = useState('');
  const [fileSizeLabel, setFileSizeLabel] = useState('');
  const [parsedData, setParsedData] = useState<ParsedBackupResult | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState('');

  const isBusy = isParsing || isImporting;

  const mediaCount = useMemo(() => {
    if (!parsedData?.media) return 0;
    return Object.entries(parsedData.media).filter(
      ([id, val]) =>
        Boolean(id) && typeof val === 'string' && val.startsWith('data:image/')
    ).length;
  }, [parsedData]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setFilename(file.name);
    setFileSizeLabel(formatFileSize(file.size));
    setParsedData(null);
    setIsParsing(true);

    try {
      // Allow React to paint the loading state before reading/parsing large JSON files
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      const text = await file.text();
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      const parsed = parseUnifiedBackupJson(text);
      setParsedData(parsed);
    } catch (err) {
      setParsedData(null);
      setError(
        err instanceof Error
          ? err.message
          : 'JSON 파일을 읽는 중 문제가 발생했습니다.'
      );
    } finally {
      setIsParsing(false);
      e.target.value = '';
    }
  };

  const handleConfirm = async () => {
    if (!parsedData || isBusy) return;
    setError('');
    setIsImporting(true);
    try {
      await onImport(parsedData, mode);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '백업 데이터를 저장하는 중 문제가 발생했습니다.'
      );
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-t-3xl border border-[#E7DFD3] bg-[#FAF7F2] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7DFD3] bg-[#FFFDF9] px-5 py-4">
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-[#5E7E64]" />
            <h2 className="text-[17px] font-bold text-[#2C2A27]">
              JSON 백업 가져오기
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="닫기"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C665E] hover:bg-[#F3EDE3] disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[104px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C9D7CB] bg-[#FFFDF9] p-4 text-center transition-colors hover:border-[#5E7E64] hover:bg-[#F4F8F5] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isParsing ? (
              <Loader2 className="h-7 w-7 animate-spin text-[#5E7E64]" />
            ) : (
              <FolderOpen className="h-7 w-7 text-[#5E7E64]" />
            )}
            <div>
              <p className="text-[14.5px] font-semibold text-[#2C2A27]">
                {isParsing
                  ? '백업 파일을 분석하는 중...'
                  : filename || '백업 JSON 파일 선택하기'}
              </p>
              <p className="mt-0.5 text-[12.5px] text-[#7D766D]">
                {isParsing
                  ? `파일 크기 ${fileSizeLabel}, 대용량 파일은 잠시 걸릴 수 있습니다`
                  : fileSizeLabel
                    ? `선택된 파일 (${fileSizeLabel})`
                    : '요리 레시피와 차 노트, 사진까지 함께 복원됩니다'}
              </p>
            </div>
          </button>

          {error && (
            <div className="rounded-xl border border-[#E8C5BE] bg-[#FCEEEB] px-3.5 py-3 text-[13.5px] text-[#A94637]">
              {error}
            </div>
          )}

          {isImporting && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#D8E3DA] bg-[#F4F8F5] px-4 py-3 text-[13.5px] font-medium text-[#3D5942]">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <span>
                레시피와 사진을 저장하는 중입니다
                {mediaCount > 0 ? ` (사진 ${mediaCount}장)` : ''}... 창을 닫지 말고 잠시만 기다려 주세요.
              </span>
            </div>
          )}

          {parsedData && !isParsing && (
            <div className="rounded-2xl border border-[#D8E3DA] bg-[#F4F8F5] p-4">
              <p className="mb-1 text-[14px] font-bold text-[#3D5942]">
                요리 {parsedData.recipes.length}개, 차 노트 {parsedData.teas.length}개를
                불러올 준비가 되었습니다
              </p>
              {mediaCount > 0 && (
                <p className="mb-1.5 text-[13px] font-semibold text-[#4B6851]">
                  사진 {mediaCount}장 포함
                </p>
              )}
              <ul className="space-y-0.5 text-[13px] text-[#556B58]">
                {parsedData.recipes.slice(0, 2).map((r) => (
                  <li key={r.id} className="truncate">
                    - [요리] {r.title}
                  </li>
                ))}
                {parsedData.teas.slice(0, 2).map((t) => (
                  <li key={t.id} className="truncate">
                    - [차] {t.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[13px] font-bold text-[#4C4741]">가져오기 방식 선택</p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setMode('merge')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all disabled:opacity-60 ${
                  mode === 'merge'
                    ? 'border-[#5E7E64] bg-[#EDF3EE]'
                    : 'border-[#E5DDD0] bg-[#FFFDF9] hover:bg-[#F7F3EC]'
                }`}
              >
                <GitMerge
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    mode === 'merge' ? 'text-[#4B6851]' : 'text-[#8C857C]'
                  }`}
                />
                <div>
                  <p className="text-[14px] font-bold text-[#2C2A27]">
                    기존 데이터에 병합
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#6C665E]">
                    현재 저장된 요리 {currentRecipeCount}개, 차 {currentTeaCount}개를
                    유지하며 추가합니다.
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setMode('overwrite')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all disabled:opacity-60 ${
                  mode === 'overwrite'
                    ? 'border-[#C25B4B] bg-[#FCEEEB]'
                    : 'border-[#E5DDD0] bg-[#FFFDF9] hover:bg-[#F7F3EC]'
                }`}
              >
                <Replace
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    mode === 'overwrite' ? 'text-[#C25B4B]' : 'text-[#8C857C]'
                  }`}
                />
                <div>
                  <p className="text-[14px] font-bold text-[#2C2A27]">
                    기존 데이터 덮어쓰기
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#6C665E]">
                    파일에 포함된 항목을 현재 목록에 덮어씁니다.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-xl border border-[#E2D9CB] bg-[#FFFDF9] text-[14.5px] font-semibold text-[#4C4741] hover:bg-[#F3EDE3] disabled:opacity-50"
            >
              닫기
            </button>
            <button
              type="button"
              disabled={!parsedData || isBusy}
              onClick={handleConfirm}
              className={`inline-flex min-h-[46px] flex-[1.5] items-center justify-center gap-1.5 rounded-xl px-4 text-[14.5px] font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                mode === 'overwrite'
                  ? 'bg-[#C25B4B] hover:bg-[#AD4B3C]'
                  : 'bg-[#5E7E64] hover:bg-[#4B6851]'
              }`}
            >
              {isImporting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isImporting
                  ? '가져오는 중...'
                  : mode === 'overwrite'
                    ? '덮어쓰기 실행'
                    : '병합 실행'}
              </span>
            </button>
          </div>

          <div className="border-t border-[#E7DFD3] pt-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={onRestoreSamples}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-medium text-[#6C665E] transition-colors hover:bg-[#EFE9DF] hover:text-[#2C2A27] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>기본 샘플 (요리 3종, 리산오룡) 다시 추가하기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
