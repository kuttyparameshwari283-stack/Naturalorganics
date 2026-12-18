import { CheckCircle2 } from 'lucide-react';
import { COPY, Language, OrderRecord, STORE_INFO, StoreOfferDetails } from '../data/store';
import {
  formatReceiptDate,
  resolvePayerName,
  resolvePaymentNo,
  resolveReceiptNo,
  resolveTrackingNumber,
} from '../utils/receipt';

interface PaymentReceiptCardProps {
  order: OrderRecord;
  lang: Language;
  storeOffers?: StoreOfferDetails;
}

export function PaymentReceiptCard({ order, lang, storeOffers }: PaymentReceiptCardProps) {
  const t = COPY[lang].drawer;
  const receiptNo = resolveReceiptNo(order);
  const paymentNo = resolvePaymentNo(order);
  const trackingNo = resolveTrackingNumber(order);
  const payerName = resolvePayerName(order);
  const payerPhone = (order.payerPhone && order.payerPhone.trim()) || order.customerPhone;
  const paidDate = formatReceiptDate(order.paidAt || order.createdAt, lang);

  return (
    <div className="rounded-xl border border-[#DCE2D4] bg-white p-5">
      <div className="flex items-start justify-between gap-3 border-b border-[#EFF2EA] pb-3.5">
        <div>
          <p className="font-display text-base font-bold text-[#143D24]">
            {STORE_INFO.brandName}
          </p>
          <p className="text-xs text-[#5B685C]">
            {STORE_INFO.location[lang]} · <span className="tabular-nums">{STORE_INFO.phoneDisplay}</span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium text-[#5B685C]">{t.receiptNoLabel}</p>
          <p className="tabular-nums text-sm font-bold text-[#141A15]">{receiptNo}</p>
        </div>
      </div>

      <dl className="mt-3 divide-y divide-[#EFF2EA] text-xs">
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptPaymentNoLabel}</dt>
          <dd className="tabular-nums font-bold text-[#143D24]">{paymentNo}</dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptPayerName}</dt>
          <dd className="font-semibold text-[#141A15]">{payerName}</dd>
        </div>

        {payerPhone && (
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-[#5B685C]">{t.receiptPayerPhone}</dt>
            <dd className="tabular-nums font-medium text-[#141A15]">{payerPhone}</dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptOrderId}</dt>
          <dd className="tabular-nums font-semibold text-[#141A15]">#{order.id}</dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptTrackingNo}</dt>
          <dd className="tabular-nums font-bold text-[#143D24]">{trackingNo}</dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptDateLabel}</dt>
          <dd className="tabular-nums text-right font-medium text-[#141A15]">{paidDate}</dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptPaidVia}</dt>
          <dd className="font-semibold text-[#141A15]">{order.paymentMode}</dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptPaidTo}</dt>
          <dd className="font-medium text-[#141A15]">
            {STORE_INFO.ownerName} · <span className="tabular-nums">{STORE_INFO.phoneDisplay}</span>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-[#5B685C]">{t.receiptStatusLabel}</dt>
          <dd className="inline-flex items-center gap-1 font-semibold text-[#143D24]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
            <span>{t.receiptStatusPaid}</span>
          </dd>
        </div>
      </dl>

      <div className="mt-3 border-t border-[#EFF2EA] pt-3">
        <p className="text-[11px] font-semibold text-[#5B685C]">{t.receiptDeliveryTo}</p>
        <p className="mt-1 text-xs font-medium text-[#141A15]">
          {order.customerName} · <span className="tabular-nums">{order.customerPhone}</span>
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-[#465347]">{order.customerAddress}</p>
      </div>

      <ul className="mt-3 space-y-1.5 border-t border-[#EFF2EA] pt-3 text-xs text-[#465347]">
        {order.items.map((item) => (
          <li
            key={`${order.id}-${item.productId}`}
            className="flex items-center justify-between gap-2"
          >
            <span className="truncate">
              {lang === 'ta' ? item.nameTa : item.nameEn} (
              {lang === 'ta' ? item.unitTa : item.unitEn}) ×{' '}
              <span className="tabular-nums font-medium">{item.qty}</span>
            </span>
            <span className="tabular-nums shrink-0 font-medium text-[#141A15]">
              Rs {item.unitPrice * item.qty}
            </span>
          </li>
        ))}
      </ul>

      {order.savings > 0 && (
        <div className="mt-3 space-y-1 border-t border-[#EFF2EA] pt-3 text-xs">
          <div className="flex items-center justify-between text-[#5B685C]">
            <span>{t.originalTotal}</span>
            <span className="tabular-nums line-through">Rs {order.originalTotal}</span>
          </div>
          {(storeOffers?.offersCancelled
            ? storeOffers.checkoutOfferSummary?.[lang]?.trim()
            : storeOffers?.checkoutOfferSummary?.[lang]?.trim() || t.receiptOfferValue) && (
            <div className="flex items-center justify-between text-[#B65B12]">
              <span>{t.receiptOfferLabel}</span>
              <span className="font-medium">
                {storeOffers?.offersCancelled
                  ? storeOffers.checkoutOfferSummary?.[lang]?.trim()
                  : storeOffers?.checkoutOfferSummary?.[lang]?.trim() || t.receiptOfferValue}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-[#B65B12]">
            <span>{t.discountSavings}</span>
            <span className="tabular-nums font-medium">- Rs {order.savings}</span>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-[#DCE2D4] pt-3 text-sm font-bold text-[#143D24]">
        <span>{t.receiptAmountPaid}</span>
        <span className="tabular-nums text-base">Rs {order.payableTotal}</span>
      </div>
    </div>
  );
}
