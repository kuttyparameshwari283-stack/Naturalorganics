import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  PackageCheck,
  Smartphone,
} from 'lucide-react';
import { COPY, Language, OrderRecord, OrderStatus, STORE_INFO } from '../data/store';
import {
  buildCustomerOrderConfirmationMessage,
  buildCustomerSmsNotifyUrl,
  buildCustomerWhatsappNotifyUrl,
  buildOrderStatusNotificationMessage,
  buildOrderTrackingUrl,
  formatReceiptDate,
  resolveTrackingNumber,
} from '../utils/receipt';

interface OrderSuccessDispatchCardProps {
  order: OrderRecord;
  registeredPhone?: string;
  lang: Language;
  onTrackOrder?: (order: OrderRecord) => void;
}

const DISPATCH_STAGES: OrderStatus[] = ['Pending', 'Shipped', 'Delivered'];

export function OrderSuccessDispatchCard({
  order,
  registeredPhone,
  lang,
  onTrackOrder,
}: OrderSuccessDispatchCardProps) {
  const t = COPY[lang].orderSuccess;
  const statusNotifyCopy = COPY[lang].orderStatusNotify;
  const [selectedStage, setSelectedStage] = useState<OrderStatus>(order.orderStatus);
  const [useOtherPhone, setUseOtherPhone] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedTrackingNo, setCopiedTrackingNo] = useState(false);
  const trackingNumber = resolveTrackingNumber(order);

  const primaryRegisteredPhone =
    (registeredPhone && registeredPhone.trim()) ||
    order.customerRegisteredPhone?.trim() ||
    order.customerPhone?.trim() ||
    order.payerPhone?.trim() ||
    STORE_INFO.phoneDisplay;
  const givenPhone = order.customerPhone?.trim() || primaryRegisteredPhone;

  const customDigits = customPhone.replace(/\D/g, '');
  const targetPhone =
    useOtherPhone && customDigits.length >= 10 ? customPhone.trim() : primaryRegisteredPhone;

  const trackingUrl = buildOrderTrackingUrl(trackingNumber);
  const messageText =
    selectedStage === 'Pending'
      ? buildCustomerOrderConfirmationMessage(order, trackingUrl, lang, primaryRegisteredPhone)
      : buildOrderStatusNotificationMessage(
          order,
          selectedStage,
          trackingUrl,
          lang,
          primaryRegisteredPhone
        );
  const whatsappUrl = buildCustomerWhatsappNotifyUrl(targetPhone, messageText);
  const smsUrl = buildCustomerSmsNotifyUrl(targetPhone, messageText);

  const handleCopyTrackingNo = async () => {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopiedTrackingNo(true);
      window.setTimeout(() => setCopiedTrackingNo(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#1A4D2E]/35 bg-[#EFF2EA] p-4 text-xs">
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
            {STORE_INFO.brandName} · {t.companyBadge}
          </p>
          <p className="mt-1 text-sm font-bold text-[#143D24]">{t.headline}</p>
        </div>
      </div>

      <dl className="divide-y divide-[#DCE2D4] rounded-lg border border-[#DCE2D4] bg-white px-3.5 text-xs">
        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="text-[#5B685C]">{t.trackingNumberLabel}</dt>
          <dd className="flex items-center gap-2">
            <span className="tabular-nums font-bold text-[#143D24]">{trackingNumber}</span>
            <button
              type="button"
              onClick={handleCopyTrackingNo}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DCE2D4] bg-[#F7F8F4] px-2 py-0.5 text-[10px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
            >
              {copiedTrackingNo ? (
                <>
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{t.copiedTrackingBtn}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{t.copyTrackingBtn}</span>
                </>
              )}
            </button>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="text-[#5B685C]">{t.orderNumberLabel}</dt>
          <dd className="tabular-nums font-bold text-[#143D24]">#{order.id}</dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="text-[#5B685C]">{t.shippingDeliveryLabel}</dt>
          <dd className="text-right font-semibold text-[#143D24]">
            {COPY[lang].account.history.statuses[order.orderStatus]} ·{' '}
            <span className="tabular-nums text-[11px] font-medium text-[#5B685C]">
              {formatReceiptDate(order.estimatedDelivery, lang)}
            </span>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="text-[#5B685C]">{t.registeredPhoneLabel}</dt>
          <dd className="tabular-nums font-semibold text-[#141A15]">{primaryRegisteredPhone}</dd>
        </div>

        {givenPhone !== primaryRegisteredPhone && (
          <div className="flex items-center justify-between gap-2 py-2">
            <dt className="text-[#5B685C]">{t.givenPhoneLabel}</dt>
            <dd className="tabular-nums font-semibold text-[#141A15]">{givenPhone}</dd>
          </div>
        )}

        <div className="py-2">
          <dt className="text-[#5B685C]">{t.deliveryAddressLabel}</dt>
          <dd className="mt-0.5 leading-relaxed font-medium text-[#141A15]">
            {order.customerAddress}
          </dd>
        </div>

        <div className="py-2">
          <dt className="text-[#5B685C]">{t.trackingLinkLabel}</dt>
          <dd className="mt-1 flex items-center justify-between gap-2">
            {onTrackOrder ? (
              <button
                type="button"
                onClick={() => onTrackOrder(order)}
                className="cursor-pointer truncate text-left font-semibold text-[#1A4D2E] underline underline-offset-2 hover:text-[#143D24]"
              >
                {trackingUrl}
              </button>
            ) : (
              <a
                href={trackingUrl}
                className="truncate font-semibold text-[#1A4D2E] underline underline-offset-2 hover:text-[#143D24]"
              >
                {trackingUrl}
              </a>
            )}
          </dd>
        </div>
      </dl>

      {/* Stage Selector: Order Confirmed / Shipping / Delivery Status + Phone Switcher */}
      <div className="space-y-2 rounded-lg border border-[#DCE2D4] bg-white p-2.5">
        <p className="text-[11px] font-semibold text-[#5B685C]">{t.messageTypeLabel}</p>
        <div className="grid grid-cols-3 gap-1 rounded-md border border-[#DCE2D4] bg-[#F7F8F4] p-0.5">
          {DISPATCH_STAGES.map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setSelectedStage(stage)}
              className={`min-h-[30px] cursor-pointer rounded px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                selectedStage === stage
                  ? 'bg-[#1A4D2E] text-white'
                  : 'text-[#465347] hover:text-[#141A15]'
              }`}
            >
              {statusNotifyCopy.stageLabels[stage]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-md border border-[#DCE2D4] bg-[#F7F8F4] p-0.5">
          <button
            type="button"
            onClick={() => setUseOtherPhone(false)}
            className={`min-h-[28px] cursor-pointer rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
              !useOtherPhone ? 'bg-[#1A4D2E] text-white' : 'text-[#465347] hover:text-[#141A15]'
            }`}
          >
            {statusNotifyCopy.registeredMobileLabel}
          </button>
          <button
            type="button"
            onClick={() => setUseOtherPhone(true)}
            className={`min-h-[28px] cursor-pointer rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
              useOtherPhone ? 'bg-[#1A4D2E] text-white' : 'text-[#465347] hover:text-[#141A15]'
            }`}
          >
            {statusNotifyCopy.otherMobileLabel}
          </button>
        </div>

        {useOtherPhone && (
          <input
            type="tel"
            value={customPhone}
            onChange={(e) => setCustomPhone(e.target.value)}
            placeholder={statusNotifyCopy.customPhonePlaceholder}
            className="tabular-nums min-h-[34px] w-full rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
          />
        )}

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#5B685C]">{statusNotifyCopy.targetMobileLabel}</span>
          <span className="tabular-nums font-bold text-[#143D24]">{targetPhone}</span>
        </div>
      </div>

      {/* Live Message Sample Preview */}
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#465347]">
          <ExternalLink className="h-3 w-3 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
          <span>{t.messagePreviewLabel}</span>
        </p>
        <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#DCE2D4] bg-white p-2.5 font-sans text-[11px] leading-relaxed text-[#141A15]">
          {messageText}
        </pre>
      </div>

      <div className="space-y-2">
        {onTrackOrder && (
          <button
            type="button"
            onClick={() => onTrackOrder(order)}
            className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
          >
            <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.trackOrderBtn}</span>
          </button>
        )}

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.sendWhatsappBtn}</span>
        </a>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={smsUrl}
            className="inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
          >
            <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.sendSmsBtn}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <span>{t.copiedMsgBtn}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.copyMsgBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
