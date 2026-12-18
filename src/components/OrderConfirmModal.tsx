import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Lock, ShieldCheck, X } from 'lucide-react';
import { COPY, Language, Product, STORE_INFO } from '../data/store';

interface OrderConfirmModalProps {
  open: boolean;
  lang: Language;
  products: Product[];
  bag: Record<string, number>;
  onCancel: () => void;
  onProceedToPaymentGateway: () => void;
}

const WAIT_SECONDS = 5;

export function OrderConfirmModal({
  open,
  lang,
  products,
  bag,
  onCancel,
  onProceedToPaymentGateway,
}: OrderConfirmModalProps) {
  const t = COPY[lang].orderConfirm;
  const [confirmStep, setConfirmStep] = useState<1 | 2 | 'waiting'>(1);
  const [countdown, setCountdown] = useState<number>(WAIT_SECONDS);

  useEffect(() => {
    if (open) {
      setConfirmStep(1);
      setCountdown(WAIT_SECONDS);
    }
  }, [open]);

  useEffect(() => {
    if (!open || confirmStep !== 'waiting') return;
    if (countdown <= 0) {
      onProceedToPaymentGateway();
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, confirmStep, countdown, onProceedToPaymentGateway]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && confirmStep !== 'waiting') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, confirmStep, onCancel]);

  if (!open) return null;

  const selectedItems = products
    .filter((p) => (bag[p.id] ?? 0) > 0)
    .map((product) => ({ product, qty: bag[product.id] ?? 0 }));

  const totalPayable = selectedItems.reduce(
    (sum, item) => sum + item.product.newPrice * item.qty,
    0
  );

  const progressWidth =
    confirmStep !== 'waiting'
      ? 'w-0'
      : countdown >= 5
        ? 'w-1/5'
        : countdown === 4
          ? 'w-2/5'
          : countdown === 3
            ? 'w-3/5'
            : countdown === 2
              ? 'w-4/5'
              : 'w-full';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-confirm-title"
      onClick={() => {
        if (confirmStep !== 'waiting') onCancel();
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#DCE2D4] bg-[#F7F8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#DCE2D4] bg-[#143D24] px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#C7E0CC]" aria-hidden="true" />
              <p className="text-[11px] font-semibold tracking-wider text-[#C7E0CC] uppercase">
                {STORE_INFO.brandName} · {t.eyebrow}
              </p>
            </div>
            <h2 id="order-confirm-title" className="font-display mt-1 text-lg font-semibold">
              {t.title}
            </h2>
          </div>

          {confirmStep !== 'waiting' && (
            <button
              type="button"
              onClick={onCancel}
              aria-label={t.cancelBtn}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 border-b border-[#DCE2D4] bg-white text-center text-xs font-semibold">
          <div
            className={`border-b-2 px-2 py-2.5 whitespace-nowrap ${
              confirmStep === 1
                ? 'border-[#1A4D2E] text-[#143D24]'
                : 'border-[#1A4D2E]/40 text-[#1A4D2E]'
            }`}
          >
            {t.step1Label}
          </div>
          <div
            className={`border-b-2 px-2 py-2.5 whitespace-nowrap ${
              confirmStep === 2
                ? 'border-[#1A4D2E] text-[#143D24]'
                : confirmStep === 'waiting'
                  ? 'border-[#1A4D2E]/40 text-[#1A4D2E]'
                  : 'border-transparent text-[#7A877B]'
            }`}
          >
            {t.step2Label}
          </div>
          <div
            className={`border-b-2 px-2 py-2.5 whitespace-nowrap ${
              confirmStep === 'waiting'
                ? 'border-[#1A4D2E] text-[#143D24]'
                : 'border-transparent text-[#7A877B]'
            }`}
          >
            {t.step3Label}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {/* Selected Products Summary */}
          <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
            <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
              {t.selectedItemsHeading}
            </p>
            <ul className="mt-2.5 divide-y divide-[#EFF2EA] text-xs">
              {selectedItems.map(({ product, qty }) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <span className="truncate font-medium text-[#141A15]">
                    {product.name[lang]} ({product.unit[lang]}) × {qty}
                  </span>
                  <span className="tabular-nums shrink-0 font-semibold text-[#143D24]">
                    Rs {product.newPrice * qty}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t border-[#DCE2D4] pt-3 text-sm font-bold text-[#141A15]">
              <span>{t.totalPayableLabel}</span>
              <span className="tabular-nums font-display text-lg text-[#143D24]">
                Rs {totalPayable}
              </span>
            </div>
          </div>

          {confirmStep === 1 && (
            <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
              <p className="text-xs leading-relaxed text-[#465347]">{t.step1Prompt}</p>
            </div>
          )}

          {confirmStep === 2 && (
            <div className="rounded-xl border border-[#1A4D2E]/35 bg-[#EFF2EA] p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-[#143D24]">{t.step2NoticeTitle}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#465347]">{t.step2Prompt}</p>
                </div>
              </div>
            </div>
          )}

          {confirmStep === 'waiting' && (
            <div className="rounded-xl border border-[#1A4D2E]/35 bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#143D24]">{t.waitingTitle}</p>
                </div>
                <span className="tabular-nums text-sm font-bold text-[#143D24]">
                  {countdown} {t.secondsUnit}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-[#4E5B50]">{t.waitingSubtitle}</p>

              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={WAIT_SECONDS}
                aria-valuenow={WAIT_SECONDS - countdown}
                aria-label={t.waitingCountdownLabel}
                className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EFF2EA]"
              >
                <div
                  className={`h-full rounded-full bg-[#1A4D2E] transition-all duration-300 ${progressWidth}`}
                />
              </div>

              <p className="mt-2.5 text-center text-[11px] font-medium text-[#5B685C]">
                {t.waitingCountdownLabel}:{' '}
                <span className="tabular-nums font-bold text-[#143D24]">
                  {countdown} {t.secondsUnit}
                </span>
              </p>
            </div>
          )}
        </div>

        {confirmStep !== 'waiting' && (
          <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-2 text-xs font-semibold text-[#4E5B50] transition-colors hover:text-[#141A15]"
              >
                {t.cancelBtn}
              </button>

              {confirmStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setConfirmStep(2)}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.step1ConfirmBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCountdown(WAIT_SECONDS);
                    setConfirmStep('waiting');
                  }}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.step2ConfirmBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
