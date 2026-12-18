import { CheckCircle2, Clock, Truck } from 'lucide-react';
import { COPY, Language, OrderStatus } from '../data/store';

interface DeliveryProgressBarProps {
  status: OrderStatus;
  estimatedDelivery?: string;
  lang: Language;
}

const STEPS: OrderStatus[] = ['Pending', 'Shipped', 'Delivered'];

function formatEstimatedDate(raw: string | undefined, lang: Language): string {
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  try {
    return new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return raw;
  }
}

export function DeliveryProgressBar({
  status,
  estimatedDelivery,
  lang,
}: DeliveryProgressBarProps) {
  const t = COPY[lang].account.history;
  const activeIndex = Math.max(0, STEPS.indexOf(status));
  const formattedEta = formatEstimatedDate(estimatedDelivery, lang);

  return (
    <div className="mt-3 border-y border-[#EFF2EA] py-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[#5B685C]">{t.statusLabel}</span>
        {formattedEta && (
          <span className="tabular-nums text-[11px] font-medium text-[#465347]">
            {status === 'Delivered' ? t.deliveredOnLabel : t.estimatedDeliveryLabel}:{' '}
            <strong className="font-semibold text-[#141A15]">{formattedEta}</strong>
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={t.progressLabel}
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={activeIndex + 1}
        aria-valuetext={t.statuses[status]}
        className="mt-3"
      >
        <div className="flex items-center">
          {STEPS.map((step, idx) => {
            const reached = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            const StepIcon =
              step === 'Delivered'
                ? CheckCircle2
                : step === 'Shipped'
                  ? Truck
                  : Clock;

            return (
              <div
                key={step}
                className={`flex items-center ${idx < STEPS.length - 1 ? 'flex-1' : ''}`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
                    reached
                      ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                      : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#8E9B8F]'
                  } ${isCurrent ? 'ring-2 ring-[#1A4D2E]/20' : ''}`}
                >
                  <StepIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </div>

                {idx < STEPS.length - 1 && (
                  <div className="mx-1.5 h-1 flex-1 overflow-hidden rounded-full bg-[#EFF2EA]">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        idx < activeIndex ? 'w-full bg-[#1A4D2E]' : 'w-0 bg-[#1A4D2E]'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
          {STEPS.map((step, idx) => {
            const reached = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            return (
              <span
                key={step}
                className={`whitespace-nowrap ${
                  isCurrent
                    ? 'font-semibold text-[#143D24]'
                    : reached
                      ? 'font-medium text-[#465347]'
                      : 'text-[#7A877B]'
                }`}
              >
                {t.statuses[step]}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
