import { ArrowRight, LogIn, ShoppingBag, X } from 'lucide-react';
import { COPY, Language, Product } from '../data/store';

interface LoginFirstPromptModalProps {
  open: boolean;
  lang: Language;
  product?: Product | null;
  onGoToLogin: () => void;
  onCancel: () => void;
}

export function LoginFirstPromptModal({
  open,
  lang,
  product,
  onGoToLogin,
  onCancel,
}: LoginFirstPromptModalProps) {
  if (!open) return null;

  const t = COPY[lang].loginFirstToOrder;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A15]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-first-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#DCE2D4] bg-white px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1A4D2E] text-white">
              <LogIn className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
                {t.eyebrow}
              </p>
              <h2
                id="login-first-modal-title"
                className="font-display mt-0.5 text-lg font-semibold text-[#141A15]"
              >
                {t.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.cancelBtn}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#4E5B50] transition-colors hover:bg-[#EFF2EA] hover:text-[#141A15]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="rounded-lg border border-[#DCE2D4] bg-white p-4">
            <p className="text-sm leading-relaxed font-medium text-[#141A15]">
              {t.message}
            </p>
          </div>

          {product && (
            <div className="flex items-center gap-3 rounded-lg border border-[#DCE2D4] bg-white p-3">
              <img
                src={product.image}
                alt={product.name[lang]}
                className="h-12 w-12 shrink-0 rounded-md border border-[#DCE2D4] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                  {t.selectedItemLabel}
                </p>
                <p className="truncate text-sm font-semibold text-[#141A15]">
                  {product.name[lang]}
                </p>
                <p className="text-xs font-medium text-[#1A4D2E] tabular-nums">
                  {product.unit[lang]} · Rs {product.newPrice}
                </p>
              </div>
              <ShoppingBag className="h-4 w-4 shrink-0 text-[#4E5B50]" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-[#DCE2D4] bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-white px-4 py-2 text-sm font-semibold text-[#4E5B50] transition-colors hover:bg-[#EFF2EA] hover:text-[#141A15]"
          >
            {t.cancelBtn}
          </button>
          <button
            type="button"
            onClick={onGoToLogin}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1A4D2E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.goToLoginBtn}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
