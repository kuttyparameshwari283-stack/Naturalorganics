import { useEffect } from 'react';
import { PackageCheck, ShieldCheck, X } from 'lucide-react';
import { COPY, Language, OrderRecord, STORE_INFO } from '../data/store';
import { DeliveryProgressBar } from './DeliveryProgressBar';

interface OrderStatusModalProps {
  order: OrderRecord | null;
  lang: Language;
  onClose: () => void;
  onOpenFullHistory: () => void;
}

export function OrderStatusModal({
  order,
  lang,
  onClose,
  onOpenFullHistory,
}: OrderStatusModalProps) {
  const t = COPY[lang].orderSuccess;
  const pCopy = COPY[lang].account.payments;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && order) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [order, onClose]);

  if (!order) return null;

  const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-status-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#DCE2D4] bg-[#F7F8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#DCE2D4] bg-[#143D24] px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#C7E0CC]" aria-hidden="true" />
              <p className="text-[11px] font-semibold tracking-wider text-[#C7E0CC] uppercase">
                {STORE_INFO.brandName} · #{order.id}
              </p>
            </div>
            <h2 id="order-status-modal-title" className="font-display mt-1 text-lg font-semibold">
              {t.trackerModalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.trackerCloseBtn}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {/* Live Delivery & Product Status Progress Bar */}
          <DeliveryProgressBar
            status={order.orderStatus ?? 'Pending'}
            lang={lang}
            estimatedDelivery={order.estimatedDelivery}
          />

          {/* Ordered Products */}
          <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
            <div className="flex items-center gap-2 border-b border-[#EFF2EA] pb-2.5">
              <PackageCheck className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
              <h3 className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
                {t.trackerOrderedItems}
              </h3>
            </div>

            <ul className="mt-2 divide-y divide-[#EFF2EA] text-xs">
              {order.items.map((item) => (
                <li
                  key={`${order.id}-${item.productId}`}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#141A15]">
                      {lang === 'ta' ? item.nameTa : item.nameEn}
                    </p>
                    <p className="text-[11px] text-[#5B685C]">
                      {lang === 'ta' ? item.unitTa : item.unitEn} × {item.qty}
                    </p>
                  </div>
                  <span className="tabular-nums shrink-0 font-bold text-[#143D24]">
                    Rs {item.unitPrice * item.qty}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-2 divide-y divide-[#EFF2EA] border-t border-[#DCE2D4] pt-2 text-xs">
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#5B685C]">{t.trackerModeLabel}</dt>
                <dd className="font-semibold text-[#141A15]">{order.paymentMode}</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#5B685C]">{t.trackerPaymentLabel}</dt>
                <dd className={`font-semibold ${isPaid ? 'text-[#1A4D2E]' : 'text-[#B65B12]'}`}>
                  {isPaid ? pCopy.statusPaid : pCopy.statusPending}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="font-semibold text-[#141A15]">{t.trackerTotalLabel}</dt>
                <dd className="tabular-nums text-base font-bold text-[#143D24]">
                  Rs {order.payableTotal}
                </dd>
              </div>
            </dl>
          </div>

          {/* Delivery Details */}
          <div className="rounded-xl border border-[#DCE2D4] bg-white p-4 text-xs">
            <p className="font-semibold text-[#5B685C]">{t.trackerDeliveryTitle}</p>
            <p className="mt-1 font-semibold text-[#141A15]">
              {order.customerName} ·{' '}
              <span className="tabular-nums">{order.customerPhone}</span>
            </p>
            <p className="mt-0.5 leading-relaxed text-[#465347]">{order.customerAddress}</p>
          </div>
        </div>

        <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullHistory();
              }}
              className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
            >
              {t.trackerHistoryBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-2 text-xs font-semibold text-[#141A15] hover:border-[#1A4D2E]"
            >
              {t.trackerCloseBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
