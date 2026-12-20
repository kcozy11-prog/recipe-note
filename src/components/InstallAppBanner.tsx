import { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true
    );
  });

  useEffect(() => {
    if (isInstalled) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [isInstalled]);

  if (isInstalled || dismissed || !deferredPrompt) {
    return null;
  }

  const handleInstallClick = async () => {
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-3">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C8D8CB] bg-[#EDF4EE] px-4 py-3 shadow-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5E7E64] text-white">
            <Smartphone className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-[#2C3E2F]">
              홈 화면에 앱으로 설치하기
            </p>
            <p className="truncate text-[12px] text-[#556B58]">
              일반 앱처럼 전체 화면과 오프라인으로 사용할 수 있습니다
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleInstallClick}
            className="min-h-[38px] rounded-xl bg-[#5E7E64] px-3.5 py-1.5 text-[13px] font-bold text-white transition-colors hover:bg-[#4B6851] active:scale-95"
          >
            설치
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="설치 안내 닫기"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5F7462] hover:bg-[#DFECE1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
