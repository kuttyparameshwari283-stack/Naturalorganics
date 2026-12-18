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
import { COPY, Language, OrderRecord, STORE_INFO } from '../data/store';
import {
  buildCustomerOrderConfirmationMessage,
  buildCustomerSmsNotifyUrl,
  buildCustomerWhatsappNotifyUrl,
  buildOrderTrackingUrl,
} from '../utils/receipt';

interface OrderSuccessDispatchCardProps {
  order: OrderRecord;
  registeredPhone?: string;
  lang: Language;
  onTrackOrder?: (order: OrderRecord) => void;
}

export function OrderSuccessDispatchCard({
  order,
  registeredPhone,
  lang,
  onTrackOrder,
}: OrderSuccessDispatchCardProps) {
  const t = COPY[lang].orderSuccess;
  const [copiedLink, setCopiedLink] = useState(false);

  const targetPhone =
    (registeredPhone && registeredPhone.trim()) ||
    order.customerPhone?.trim() ||
    order.payerPhone?.trim() ||
    STORE_INFO.phoneDisplay;

  const trackingUrl = buildOrderTrackingUrl(order.id);
  const messageText = buildCustomerOrderConfirmationMessage(order, trackingUrl, lang);
  const whatsappUrl = buildCustomerWhatsappNotifyUrl(targetPhone, messageText);
  const smsUrl = buildCustomerSmsNotifyUrl(targetPhone, messageText);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${messageText}`);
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
          <dt className="text-[#5B685C]">{t.orderNumberLabel}</dt>
          <dd className="tabular-nums font-bold text-[#143D24]">#{order.id}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="text-[#5B685C]">{t.registeredPhoneLabel}</dt>
          <dd className="tabular-nums font-semibold text-[#141A15]">{targetPhone}</dd>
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

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.sendWhatsappBtn}</span>
          </a>

          <div className="grid grid-cols-2 gap-1.5">
            <a
              href={smsUrl}
              className="inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.sendSmsBtn}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.copiedLinkBtn}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.copyLinkBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-[#465347]">
          <ExternalLink className="h-3 w-3 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
          <span className="truncate">{t.messagePreviewLabel}</span>
        </p>
      </div>
    </div>
  );
}
