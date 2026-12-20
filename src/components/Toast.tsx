import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 sm:bottom-8">
      <div
        role="status"
        className={`flex max-w-md items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-medium shadow-lg ${
          isError
            ? 'bg-[#B94D3E] text-white'
            : 'bg-[#2F3B31] text-[#FAF7F2]'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#9EC6A5]" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
