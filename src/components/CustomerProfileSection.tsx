import { CreditCard, Mail, MapPin, Package, Phone, Settings, User } from 'lucide-react';
import { COPY, Language, UserProfile } from '../data/store';

interface CustomerProfileSectionProps {
  lang: Language;
  isCustomerSignedIn: boolean;
  profile: UserProfile;
  orderCount: number;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenOrders: () => void;
  onOpenPayments: () => void;
}

export function CustomerProfileSection({
  lang,
  isCustomerSignedIn,
  profile,
  orderCount,
  onOpenProfile,
  onOpenSettings,
  onOpenOrders,
  onOpenPayments,
}: CustomerProfileSectionProps) {
  const t = COPY[lang].customerProfileSection;

  const formattedAddress = [profile.address, profile.city, profile.pincode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');

  return (
    <section
      id="customer-profile"
      aria-labelledby="customer-profile-heading"
      className="border-b border-[#DCE2D4] bg-[#EFF2EA]/60"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 lg:px-8">
        {isCustomerSignedIn ? (
          <div className="rounded-2xl border border-[#DCE2D4] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFF2EA] pb-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] text-[#143D24]">
                  <User className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
                    {t.eyebrow} · {t.memberBadge}
                  </p>
                  <h2
                    id="customer-profile-heading"
                    className="font-display mt-0.5 text-xl font-semibold text-[#141A15]"
                  >
                    {profile.name}
                  </h2>
                  {profile.userId && (
                    <p className="mt-0.5 text-xs text-[#5B685C]">
                      {t.userIdLabel}:{' '}
                      <span className="font-semibold text-[#143D24]">{profile.userId}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-3.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.viewFullProfileBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.editProfileBtn}</span>
                </button>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#EFF2EA] bg-[#F7F8F4] px-4 py-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                  <Phone className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.phoneLabel}</span>
                </dt>
                <dd className="tabular-nums mt-1 text-sm font-semibold text-[#141A15]">
                  {profile.phone || t.notAdded}
                </dd>
              </div>

              <div className="rounded-xl border border-[#EFF2EA] bg-[#F7F8F4] px-4 py-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                  <Mail className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.emailLabel}</span>
                </dt>
                <dd className="mt-1 truncate text-sm font-semibold text-[#141A15]">
                  {profile.email?.trim() || t.notAdded}
                </dd>
              </div>

              <div className="rounded-xl border border-[#EFF2EA] bg-[#F7F8F4] px-4 py-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                  <MapPin className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.addressLabel}</span>
                </dt>
                <dd className="mt-1 line-clamp-2 text-xs leading-relaxed font-medium text-[#141A15]">
                  {formattedAddress || t.noAddress}
                </dd>
              </div>

              <div className="rounded-xl border border-[#EFF2EA] bg-[#F7F8F4] px-4 py-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5B685C] uppercase">
                  <Package className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.ordersLabel}</span>
                </dt>
                <dd className="mt-1 flex items-center justify-between gap-2">
                  <span className="tabular-nums font-display text-lg font-bold text-[#143D24]">
                    {orderCount}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenOrders}
                      className="cursor-pointer text-xs font-semibold text-[#1A4D2E] hover:underline"
                    >
                      {t.viewOrdersBtn}
                    </button>
                    <span className="text-[#C6D0BD]" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={onOpenPayments}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#1A4D2E] hover:underline"
                    >
                      <CreditCard className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{t.viewPaymentsBtn}</span>
                    </button>
                  </div>
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE2D4] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] text-[#143D24]">
                <User className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
                  {t.eyebrow}
                </p>
                <h2
                  id="customer-profile-heading"
                  className="font-display mt-0.5 text-lg font-semibold text-[#141A15]"
                >
                  {t.guestTitle}
                </h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#4E5B50]">
                  {t.guestSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.signInBtn}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
