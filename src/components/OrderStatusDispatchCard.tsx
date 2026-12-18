import { useState } from 'react';
import { Check, Copy, MessageCircle, Smartphone, Truck, X } from 'lucide-react';
import { COPY, Language, OrderRecord, OrderStatus, STORE_INFO } from '../data/store';
import {
  buildCustomerSmsNotifyUrl,
  buildCustomerWhatsappNotifyUrl,
  buildOrderStatusNotificationMessage,
  buildOrderTrackingUrl,
  resolveTrackingNumber,
} from '../utils/receipt';

interface OrderStatusDispatchCardProps {
  order: OrderRecord;
  status: OrderStatus;
  registeredMobile: string;
  lang: Language;
  onDismiss?: () => void;
}

export function OrderStatusDispatchCard({
  order,
  status,
  registeredMobile,
  lang,
  onDismiss,
}: OrderStatusDispatchCardProps) {
  const copy = COPY[lang].orderStatusNotify;
  const [useOtherPhone, setUseOtherPhone] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const normalizedRegistered = registeredMobile.trim() || order.customerPhone || STORE_INFO.phoneDisplay;
  const customDigits = customPhone.replace(/\D/g, '');
  const targetPhone =
    useOtherPhone && customDigits.length >= 10 ? customPhone.trim() : normalizedRegistered;

  const trackingNo = resolveTrackingNumber(order);
  const trackingUrl = buildOrderTrackingUrl(trackingNo);
  const statusMessage = buildOrderStatusNotificationMessage(
    order,
    status,
    trackingUrl,
    lang,
    normalizedRegistered
  );
  const whatsappUrl = buildCustomerWhatsappNotifyUrl(targetPhone, statusMessage);
  const smsUrl = buildCustomerSmsNotifyUrl(targetPhone, statusMessage);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(statusMessage);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#1A4D2E]/35 bg-[#EFF2EA] p-4 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-[#1A4D2E] uppercase">
              {copy.stageLabels[status]} · {trackingNo}
            </p>
            <p className="mt-0.5 font-bold text-[#143D24]">{copy.title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#465347]">{copy.subtitle}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={copy.dismissBtn}
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:bg-white hover:text-[#141A15]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Registered Mobile vs Other Mobile toggle */}
      <div className="space-y-2 rounded-lg border border-[#DCE2D4] bg-white p-2.5">
        <div className="grid grid-cols-2 gap-1 rounded-md border border-[#DCE2D4] bg-[#F7F8F4] p-0.5">
          <button
            type="button"
            onClick={() => setUseOtherPhone(false)}
            className={`min-h-[30px] cursor-pointer rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
              !useOtherPhone ? 'bg-[#1A4D2E] text-white' : 'text-[#465347] hover:text-[#141A15]'
            }`}
          >
            {copy.registeredMobileLabel}
          </button>
          <button
            type="button"
            onClick={() => setUseOtherPhone(true)}
            className={`min-h-[30px] cursor-pointer rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
              useOtherPhone ? 'bg-[#1A4D2E] text-white' : 'text-[#465347] hover:text-[#141A15]'
            }`}
          >
            {copy.otherMobileLabel}
          </button>
        </div>

        {useOtherPhone && (
          <input
            type="tel"
            value={customPhone}
            onChange={(e) => setCustomPhone(e.target.value)}
            placeholder={copy.customPhonePlaceholder}
            className="tabular-nums min-h-[36px] w-full rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
          />
        )}

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#5B685C]">{copy.targetMobileLabel}</span>
          <span className="tabular-nums font-bold text-[#143D24]">{targetPhone}</span>
        </div>
      </div>

      <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#DCE2D4] bg-white p-2.5 font-sans text-[11px] leading-relaxed text-[#141A15]">
        {statusMessage}
      </pre>

      <div className="space-y-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.sendWhatsappBtn}</span>
        </a>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={smsUrl}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
          >
            <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.sendSmsBtn}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
          >
            {copiedMsg ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <span>{copy.copiedMsgBtn}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.copyMsgBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
