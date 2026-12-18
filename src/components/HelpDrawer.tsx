import { useEffect } from 'react';
import {
  CreditCard,
  HelpCircle,
  MessageCircle,
  Package,
  Phone,
  Settings,
  X,
} from 'lucide-react';
import { COPY, Language, STORE_INFO } from '../data/store';

interface HelpDrawerProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onOpenMyOrders: () => void;
  onOpenSettings: () => void;
  onOpenPayments: () => void;
}

export function HelpDrawer({
  open,
  lang,
  onClose,
  onOpenMyOrders,
  onOpenSettings,
  onOpenPayments,
}: HelpDrawerProps) {
  const t = COPY[lang].help;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#F7F8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#DCE2D4] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
            <div>
              <h2
                id="help-drawer-title"
                className="font-display text-lg font-semibold text-[#141A15]"
              >
                {t.title}
              </h2>
              <p className="text-xs text-[#5B685C]">{STORE_INFO.location[lang]}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help drawer"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#4E5B50] transition-colors hover:bg-[#EFF2EA] hover:text-[#141A15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <p className="text-xs leading-relaxed text-[#4E5B50]">{t.subtitle}</p>

          {/* Direct Support Card */}
          <div className="space-y-3 rounded-xl border border-[#DCE2D4] bg-white p-4">
            <p className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
              {t.directSupportHeading}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={`tel:+${STORE_INFO.phoneRaw}`}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-3 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{t.callStoreBtn}</span>
              </a>

              <a
                href={STORE_INFO.whatsappBaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.whatsappSupportBtn}</span>
              </a>
            </div>

            <div className="border-t border-[#EFF2EA] pt-2.5 text-xs">
              <p className="text-[11px] font-medium text-[#5B685C]">{t.storeTimingLabel}</p>
              <p className="mt-0.5 font-semibold text-[#141A15]">{t.storeTimingValue}</p>
            </div>
          </div>

          {/* Quick Account Links */}
          <div className="space-y-2.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
            <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
              {t.quickActionsHeading}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMyOrders();
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-3 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
              >
                <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.openOrdersBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-3 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
              >
                <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.openSettingsBtn}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPayments();
              }}
              className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
            >
              <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.openPaymentsBtn}</span>
            </button>
          </div>

          {/* Step-by-Step Guides */}
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
              {t.guidesHeading}
            </p>
            {t.guides.map((guide) => (
              <div
                key={guide.title}
                className="rounded-xl border border-[#DCE2D4] bg-white p-4"
              >
                <h3 className="text-sm font-semibold text-[#141A15]">{guide.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4E5B50]">{guide.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
