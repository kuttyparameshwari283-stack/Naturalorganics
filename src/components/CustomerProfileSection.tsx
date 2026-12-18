import { useEffect } from 'react';
import {
  CreditCard,
  Mail,
  MapPin,
  Package,
  Phone,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { COPY, Language, STORE_INFO, UserProfile } from '../data/store';

interface CustomerProfileModalProps {
  open: boolean;
  lang: Language;
  isCustomerSignedIn: boolean;
  profile: UserProfile;
  orderCount: number;
  onClose: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenOrders: () => void;
  onOpenPayments: () => void;
}

export function CustomerProfileModal({
  open,
  lang,
  isCustomerSignedIn,
  profile,
  orderCount,
  onClose,
  onOpenProfile,
  onOpenSettings,
  onOpenOrders,
  onOpenPayments,
}: CustomerProfileModalProps) {
  const t = COPY[lang].customerProfileSection;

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

  const formattedAddress = [profile.address, profile.city, profile.pincode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-profile-modal-heading"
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
                {STORE_INFO.brandName} · {t.eyebrow}
              </p>
            </div>
            <h2
              id="customer-profile-modal-heading"
              className="font-display mt-1 text-lg font-semibold"
            >
              {isCustomerSignedIn ? profile.name : t.guestTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {isCustomerSignedIn ? (
            <>
              <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
                      {t.memberBadge}
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#141A15]">{profile.name}</p>
                    {profile.userId && (
                      <p className="mt-0.5 text-xs text-[#5B685C]">
                        {t.userIdLabel}:{' '}
                        <span className="font-semibold text-[#143D24]">{profile.userId}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] text-[#143D24]">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#DCE2D4] bg-white px-4 py-3">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                    <Phone className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                    <span>{t.phoneLabel}</span>
                  </dt>
                  <dd className="tabular-nums mt-1 text-sm font-semibold text-[#141A15]">
                    {profile.phone || t.notAdded}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#DCE2D4] bg-white px-4 py-3">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                    <Mail className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                    <span>{t.emailLabel}</span>
                  </dt>
                  <dd className="mt-1 truncate text-sm font-semibold text-[#141A15]">
                    {profile.email?.trim() || t.notAdded}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#DCE2D4] bg-white px-4 py-3 sm:col-span-2">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                    <MapPin className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                    <span>{t.addressLabel}</span>
                  </dt>
                  <dd className="mt-1 text-xs leading-relaxed font-medium text-[#141A15]">
                    {formattedAddress || t.noAddress}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#DCE2D4] bg-white px-4 py-3 sm:col-span-2">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                    <Package className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                    <span>{t.ordersLabel}</span>
                  </dt>
                  <dd className="mt-1 flex items-center justify-between gap-3">
                    <span className="tabular-nums font-display text-lg font-bold text-[#143D24]">
                      {orderCount}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenOrders();
                        }}
                        className="cursor-pointer text-xs font-semibold text-[#1A4D2E] hover:underline"
                      >
                        {t.viewOrdersBtn}
                      </button>
                      <span className="text-[#C6D0BD]" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenPayments();
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#1A4D2E] hover:underline"
                      >
                        <CreditCard className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{t.viewPaymentsBtn}</span>
                      </button>
                    </div>
                  </dd>
                </div>
              </dl>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfile();
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-3.5 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.viewFullProfileBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.editProfileBtn}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 rounded-xl border border-[#DCE2D4] bg-white p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] text-[#143D24]">
                  <User className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
                    {t.eyebrow}
                  </p>
                  <h3 className="font-display mt-0.5 text-base font-semibold text-[#141A15]">
                    {t.guestTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">{t.guestSubtitle}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProfile();
                }}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
              >
                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.signInBtn}</span>
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-[#DCE2D4] bg-white px-5 py-3.5 text-right">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-1.5 text-xs font-semibold text-[#141A15] hover:border-[#1A4D2E]"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
