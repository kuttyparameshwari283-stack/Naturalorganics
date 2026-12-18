import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { COPY, Language, OrderRecord, STORE_INFO } from '../data/store';
import { resolveOrderRegisteredMobile, resolveTrackingNumber } from '../utils/receipt';
import { DeliveryProgressBar } from './DeliveryProgressBar';
import { OrderStatusDispatchCard } from './OrderStatusDispatchCard';

interface OrderStatusModalProps {
  open: boolean;
  order: OrderRecord | null;
  recentOrders: OrderRecord[];
  lang: Language;
  registeredPhone?: string;
  onTrackOrderByQuery: (query: string) => OrderRecord | null;
  onSelectOrder: (order: OrderRecord) => void;
  onClose: () => void;
  onOpenFullHistory: () => void;
}

export function OrderStatusModal({
  open,
  order,
  recentOrders,
  lang,
  registeredPhone,
  onTrackOrderByQuery,
  onSelectOrder,
  onClose,
  onOpenFullHistory,
}: OrderStatusModalProps) {
  const t = COPY[lang].orderSuccess;
  const searchCopy = COPY[lang].customerProfileSection;
  const pCopy = COPY[lang].account.payments;
  const statuses = COPY[lang].account.history.statuses;

  const [copiedTracking, setCopiedTracking] = useState(false);
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  useEffect(() => {
    setCopiedTracking(false);
  }, [order?.id]);

  useEffect(() => {
    if (!open) {
      setTrackingQuery('');
      setTrackingError(null);
    }
  }, [open]);

  if (!open) return null;

  const isPaid = order ? (order.paymentStatus ?? 'Paid') === 'Paid' : false;
  const trackingNumber = order ? resolveTrackingNumber(order) : '';
  const recentTrackedOrders = recentOrders.slice(0, 3);

  const handleCopyTracking = async () => {
    if (!trackingNumber) return;
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopiedTracking(true);
      window.setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleTrackingSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = trackingQuery.trim();
    if (!cleaned) {
      setTrackingError(searchCopy.trackEmptyInput);
      return;
    }
    const matched = onTrackOrderByQuery(cleaned);
    if (!matched) {
      setTrackingError(searchCopy.trackNotFound);
      return;
    }
    setTrackingError(null);
  };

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
                {STORE_INFO.brandName}
                {order ? ` · #${order.id}` : ''}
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
          {/* Tracking Number & Order ID Search Box */}
          <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
            <div className="flex items-center gap-2">
              <PackageSearch className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
              <p className="text-xs font-semibold text-[#143D24]">
                {searchCopy.trackOrderTitle}
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#5B685C]">
              {searchCopy.trackOrderSubtitle}
            </p>

            <form onSubmit={handleTrackingSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={trackingQuery}
                  onChange={(e) => {
                    setTrackingQuery(e.target.value);
                    if (trackingError) setTrackingError(null);
                  }}
                  placeholder={searchCopy.trackSearchPlaceholder}
                  aria-label={searchCopy.trackSearchPlaceholder}
                  className="tabular-nums min-h-[38px] w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-1.5 pr-3 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
              >
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{searchCopy.trackSearchBtn}</span>
              </button>
            </form>

            {trackingError && (
              <p role="alert" className="mt-2.5 text-xs font-medium text-[#9B3B1B]">
                {trackingError}
              </p>
            )}

            {recentTrackedOrders.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#EFF2EA] pt-2.5">
                <span className="text-[11px] font-semibold text-[#5B685C]">
                  {searchCopy.recentTrackingLabel}:
                </span>
                {recentTrackedOrders.map((itemOrder) => {
                  const trk = resolveTrackingNumber(itemOrder);
                  const statusText = statuses[itemOrder.orderStatus ?? 'Pending'];
                  const isActive = order?.id === itemOrder.id;
                  return (
                    <button
                      key={itemOrder.id}
                      type="button"
                      onClick={() => {
                        setTrackingQuery(trk);
                        setTrackingError(null);
                        onSelectOrder(itemOrder);
                      }}
                      className={`tabular-nums inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        isActive
                          ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                          : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#143D24] hover:border-[#1A4D2E] hover:bg-[#EFF2EA]'
                      }`}
                    >
                      <span>{trk}</span>
                      <span className="opacity-65" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-medium opacity-90">{statusText}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {order ? (
            <>
              {/* Tracking Number & Order ID Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1A4D2E]/30 bg-white px-4 py-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                    {t.trackingNumberLabel}
                  </p>
                  <p className="tabular-nums font-display mt-0.5 text-base font-bold text-[#143D24]">
                    {trackingNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyTracking}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  {copiedTracking ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                      <span>{t.copiedTrackingBtn}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.copyTrackingBtn}</span>
                    </>
                  )}
                </button>
              </div>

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
                    <dd
                      className={`font-semibold ${isPaid ? 'text-[#1A4D2E]' : 'text-[#B65B12]'}`}
                    >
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

              {/* Send Current Order / Shipping / Delivery Status to Registered Mobile */}
              <OrderStatusDispatchCard
                order={order}
                status={order.orderStatus ?? 'Pending'}
                registeredMobile={registeredPhone || resolveOrderRegisteredMobile(order)}
                lang={lang}
              />

              {/* Delivery Details */}
              <div className="rounded-xl border border-[#DCE2D4] bg-white p-4 text-xs">
                <p className="font-semibold text-[#5B685C]">{t.trackerDeliveryTitle}</p>
                <p className="mt-1 font-semibold text-[#141A15]">
                  {order.customerName} ·{' '}
                  <span className="tabular-nums">{order.customerPhone}</span>
                </p>
                <p className="mt-0.5 leading-relaxed text-[#465347]">{order.customerAddress}</p>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[#C6D0BD] bg-white px-5 py-8 text-center">
              <PackageSearch className="mx-auto h-7 w-7 text-[#8E9B8F]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-[#141A15]">
                {COPY[lang].account.history.emptyTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5B685C]">
                {searchCopy.trackOrderSubtitle}
              </p>
            </div>
          )}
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
