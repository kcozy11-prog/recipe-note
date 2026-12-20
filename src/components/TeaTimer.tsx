import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BrewingPreset } from '../types/tea';
import { formatSecondsDisplay, formatTimerClock } from '../utils/teaStorage';

interface TeaTimerProps {
  preset: BrewingPreset;
}

interface SteepOption {
  key: string;
  label: string;
  seconds: number;
  isRinse: boolean;
}

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Warm two-note ceramic bell chime (C5 -> G5)
    const notes = [
      { freq: 523.25, start: 0, duration: 0.75, gain: 0.14 },
      { freq: 783.99, start: 0.18, duration: 0.95, gain: 0.11 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gainNode.gain.setValueAtTime(0.0001, now + n.start);
      gainNode.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        now + n.start + n.duration
      );

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.duration + 0.05);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio errors when blocked by autoplay policies
  }
}

export function TeaTimer({ preset }: TeaTimerProps) {
  const steepOptions = useMemo<SteepOption[]>(() => {
    const list: SteepOption[] = [];
    if (preset.rinseSeconds > 0) {
      list.push({
        key: 'rinse',
        label: '세차',
        seconds: preset.rinseSeconds,
        isRinse: true,
      });
    }
    preset.steepSeconds.forEach((sec, idx) => {
      list.push({
        key: `steep-${idx}`,
        label: `${idx + 1}포`,
        seconds: sec,
        isRinse: false,
      });
    });
    return list;
  }, [preset]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(
    steepOptions[0]?.seconds ?? 45
  );
  const [remainingSeconds, setRemainingSeconds] = useState(
    steepOptions[0]?.seconds ?? 45
  );
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const endTimeRef = useRef<number | null>(null);

  // Reset timer when preset changes
  useEffect(() => {
    const first = steepOptions[0]?.seconds ?? 45;
    setSelectedIndex(0);
    setTotalSeconds(first);
    setRemainingSeconds(first);
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
  }, [preset.id, steepOptions]);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      if (!endTimeRef.current) return;
      const diffMs = endTimeRef.current - Date.now();
      const nextSec = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSeconds(nextSec);

      if (diffMs <= 0) {
        setIsRunning(false);
        setIsFinished(true);
        endTimeRef.current = null;
        if (soundEnabled) {
          playGentleChime();
        }
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([140, 80, 140]);
          } catch {
            // Ignore vibration permission issues
          }
        }
      }
    };

    const interval = window.setInterval(tick, 200);
    tick();
    return () => window.clearInterval(interval);
  }, [isRunning, soundEnabled]);

  const selectOption = (index: number) => {
    const target = steepOptions[index];
    if (!target) return;
    setSelectedIndex(index);
    setTotalSeconds(target.seconds);
    setRemainingSeconds(target.seconds);
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
  };

  const handleToggleStart = () => {
    if (isRunning) {
      setIsRunning(false);
      endTimeRef.current = null;
      return;
    }

    const startFrom = remainingSeconds <= 0 ? totalSeconds : remainingSeconds;
    setRemainingSeconds(startFrom);
    setIsFinished(false);
    endTimeRef.current = Date.now() + startFrom * 1000;
    setIsRunning(true);
  };

  const handleReset = () => {
    const currentBase = steepOptions[selectedIndex]?.seconds ?? 45;
    setTotalSeconds(currentBase);
    setRemainingSeconds(currentBase);
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
  };

  const handleAdjustSeconds = (delta: number) => {
    const nextRemaining = Math.max(5, remainingSeconds + delta);
    const nextTotal = Math.max(nextRemaining, totalSeconds + delta);
    setRemainingSeconds(nextRemaining);
    setTotalSeconds(nextTotal);
    setIsFinished(false);
    if (isRunning) {
      endTimeRef.current = Date.now() + nextRemaining * 1000;
    }
  };

  const currentOption = steepOptions[selectedIndex];
  const nextOption = steepOptions[selectedIndex + 1];
  const progress =
    totalSeconds > 0
      ? Math.min(100, Math.max(0, ((totalSeconds - remainingSeconds) / totalSeconds) * 100))
      : 0;

  return (
    <div className="rounded-2xl border border-[#DCE5DD] bg-[#F5F9F6] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Timer className="h-4.5 w-4.5 text-[#4B6851]" />
          <h4 className="text-[14.5px] font-bold text-[#2C2A27]">
            포수별 우림 타이머
          </h4>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-label={soundEnabled ? '완료 알림음 끄기' : '완료 알림음 켜기'}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-medium text-[#556B58] transition-colors hover:bg-[#E7F0E8]"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              <span>알림음 켜짐</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5" />
              <span>무음</span>
            </>
          )}
        </button>
      </div>

      {/* Infusion Selector Chips */}
      <div className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {steepOptions.map((opt, idx) => {
          const active = idx === selectedIndex;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => selectOption(idx)}
              className={`inline-flex min-h-[38px] shrink-0 flex-col items-center justify-center rounded-xl px-3 py-1.5 text-center transition-all ${
                active
                  ? 'bg-[#5E7E64] text-white shadow-xs'
                  : 'border border-[#D8E3DA] bg-[#FFFDF9] text-[#4C5B4E] hover:bg-[#EDF3EE]'
              }`}
            >
              <span className="text-[12.5px] font-bold leading-none">
                {opt.label}
              </span>
              <span
                className={`mt-1 text-[11px] tabular-nums leading-none ${
                  active ? 'text-[#E3EFE5]' : 'text-[#7C8B7E]'
                }`}
              >
                {formatSecondsDisplay(opt.seconds)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clock Display */}
      <div className="mb-3.5 rounded-2xl border border-[#E2E9E3] bg-[#FFFDF9] px-4 py-4 text-center">
        <div className="mb-1 flex items-center justify-center gap-2 text-[12.5px] font-semibold text-[#5E7E64]">
          <span>{currentOption?.label ?? '우림'}</span>
          {isFinished && (
            <span className="rounded-full bg-[#FDF5E6] px-2.5 py-0.5 text-[#A8741F]">
              우림 완료! 지금 따라내세요
            </span>
          )}
        </div>

        <div
          className={`text-[42px] font-bold tracking-tight tabular-nums leading-none ${
            isFinished ? 'text-[#C25B4B]' : 'text-[#2C2A27]'
          }`}
        >
          {formatTimerClock(remainingSeconds)}
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#EFE9DF]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isFinished ? 'bg-[#D69B3A]' : 'bg-[#5E7E64]'
            }`}
            style={{ width: `${isFinished ? 100 : progress}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleAdjustSeconds(-10)}
          aria-label="10초 줄이기"
          className="flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-[#D8E3DA] bg-[#FFFDF9] text-[#4B6851] hover:bg-[#EDF3EE] active:scale-95"
          title="-10초"
        >
          <Minus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleToggleStart}
          className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold text-white shadow-xs transition-colors active:scale-[0.98] ${
            isRunning
              ? 'bg-[#C48933] hover:bg-[#B27A29]'
              : 'bg-[#5E7E64] hover:bg-[#4B6851]'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="h-4.5 w-4.5" />
              <span>일시정지</span>
            </>
          ) : (
            <>
              <Play className="h-4.5 w-4.5" />
              <span>{isFinished ? '다시 시작' : '우림 시작'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleAdjustSeconds(10)}
          aria-label="10초 늘리기"
          className="flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-[#D8E3DA] bg-[#FFFDF9] text-[#4B6851] hover:bg-[#EDF3EE] active:scale-95"
          title="+10초"
        >
          <Plus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label="타이머 초기화"
          className="flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-[#D8E3DA] bg-[#FFFDF9] text-[#6C665E] hover:bg-[#F3EDE3] active:scale-95"
          title="초기화"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {isFinished && nextOption && (
        <button
          type="button"
          onClick={() => selectOption(selectedIndex + 1)}
          className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-1 rounded-xl border border-[#C6D8C9] bg-[#EBF2EC] px-3 text-[13.5px] font-bold text-[#3D5942] transition-colors hover:bg-[#DFECE1]"
        >
          <span>
            다음 포 준비 ({nextOption.label}, {formatSecondsDisplay(nextOption.seconds)})
          </span>
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
