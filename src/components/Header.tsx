import { FormEvent } from 'react';
import {
  HelpCircle,
  Home,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { COPY, Language, STORE_INFO } from '../data/store';

interface HeaderProps {
  lang: Language;
  bagCount: number;
  orderCount?: number;
  isSignedIn: boolean;
  isOfficer?: boolean;
  isSeller?: boolean;
  userName?: string;
  userId?: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onChangeLang: (lang: Language) => void;
  onGoHome: () => void;
  onOpenMyOrders: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenCustomerLogin: () => void;
  onOpenOfficerLogin: () => void;
  onOpenSellerLogin: () => void;
  onOpenBag: () => void;
}

export function Header({
  lang,
  bagCount,
  orderCount = 0,
  isSignedIn,
  isOfficer = false,
  isSeller = false,
  userName,
  userId,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onChangeLang,
  onGoHome,
  onOpenMyOrders,
  onOpenProfile,
  onOpenSettings,
  onOpenHelp,
  onOpenCustomerLogin,
  onOpenOfficerLogin,
  onOpenSellerLogin,
  onOpenBag,
}: HeaderProps) {
  const t = COPY[lang];
  const roleCopy = t.account.roleTabs;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <header className="relative z-30 border-b border-[#DCE2D4] bg-[#F7F8F4]/95 backdrop-blur-sm md:sticky md:top-0">
      {/* Top-right utility bar: Customer Login, Officer Login & Language */}
      <div className="border-b border-[#DCE2D4]/80 bg-[#EFF2EA]/75">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-1.5 sm:px-6 lg:px-8">
          <p className="hidden text-xs font-medium text-[#4E5B50] md:block">
            {STORE_INFO.location[lang]} · {t.hero.stats[3].value}
          </p>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {isSignedIn && userName ? (
              <>
                <button
                  type="button"
                  onClick={
                    isSeller
                      ? onOpenSellerLogin
                      : isOfficer
                        ? onOpenOfficerLogin
                        : onOpenCustomerLogin
                  }
                  className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1 text-xs font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  {isSeller ? (
                    <Store className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  ) : isOfficer ? (
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  ) : (
                    <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="max-w-[230px] truncate">
                    {isSeller
                      ? `${t.nav.sellerLogin}: ${userName}${userId ? ` (${userId})` : ''}`
                      : isOfficer
                        ? `${t.nav.officer}: ${userName}${userId ? ` (${userId})` : ''}`
                        : userName}
                  </span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenCustomerLogin}
                  className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1 text-xs font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{roleCopy.customer}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSellerLogin}
                  className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1 text-xs font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  <Store className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.nav.sellerLogin}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenOfficerLogin}
                  className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1 text-xs font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{roleCopy.officer}</span>
                </button>
              </>
            )}

            <div
              role="group"
              aria-label="Language selection"
              className="inline-flex items-center rounded-md border border-[#DCE2D4] bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[26px] shrink-0 cursor-pointer whitespace-nowrap rounded px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150 ${
                  lang === 'en'
                    ? 'bg-[#1A4D2E] text-white'
                    : 'text-[#4E5B50] hover:text-[#141A15]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ta')}
                className={`min-h-[26px] shrink-0 cursor-pointer whitespace-nowrap rounded px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150 ${
                  lang === 'ta'
                    ? 'bg-[#1A4D2E] text-white'
                    : 'text-[#4E5B50] hover:text-[#141A15]'
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:gap-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onGoHome();
          }}
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[#143D24] sm:text-xl"
        >
          {STORE_INFO.brandName}
        </a>

        <div className="flex shrink-0 items-center gap-3">
          <form onSubmit={handleSubmit} className="relative hidden w-56 md:block lg:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label={t.catalog.searchLabel}
              placeholder={t.catalog.searchPlaceholder}
              className="min-h-[38px] w-full rounded-lg border border-[#DCE2D4] bg-white py-1.5 pr-8 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] transition-colors focus:border-[#1A4D2E] focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t.catalog.clearSearchLabel}
                className="absolute top-1/2 right-1.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:bg-[#EFF2EA] hover:text-[#141A15]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.nav.orderBag}</span>
            <span className="tabular-nums">({bagCount})</span>
          </button>
        </div>
      </div>

      {/* Front Page Horizontal Menu Bar: Home, My Orders, Settings, Help + Section Anchors */}
      <div className="border-t border-[#DCE2D4]/80 bg-white/90">
        <nav
          aria-label="Front page menu bar"
          className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="flex items-center gap-1 sm:gap-2">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onGoHome();
              }}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-[#1A4D2E] px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-[#143D24] transition-colors duration-150 sm:text-[13px]"
            >
              <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.home}</span>
            </a>

            <button
              type="button"
              onClick={onOpenMyOrders}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-[#465347] transition-colors duration-150 hover:border-[#C6D0BD] hover:text-[#143D24] sm:text-[13px]"
            >
              <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isOfficer ? t.account.officer.menuOrders : t.nav.myOrders}</span>
              {orderCount > 0 && (
                <span className="tabular-nums text-[11px] font-semibold text-[#1A4D2E]">
                  ({orderCount})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-[#465347] transition-colors duration-150 hover:border-[#C6D0BD] hover:text-[#143D24] sm:text-[13px]"
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.profile}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-[#465347] transition-colors duration-150 hover:border-[#C6D0BD] hover:text-[#143D24] sm:text-[13px]"
            >
              <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.settings}</span>
            </button>

            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-[#465347] transition-colors duration-150 hover:border-[#C6D0BD] hover:text-[#143D24] sm:text-[13px]"
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.help}</span>
            </button>
          </div>

          <div className="hidden items-center gap-5 border-l border-[#DCE2D4] pl-5 text-xs font-medium text-[#5B685C] md:flex lg:gap-6">
            <a
              href="#harvest"
              className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-[#143D24] hover:underline hover:underline-offset-4"
            >
              {t.nav.harvest}
            </a>
            <a
              href="#offers"
              className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-[#143D24] hover:underline hover:underline-offset-4"
            >
              {t.nav.offers}
            </a>
            {bagCount > 0 && (
              <a
                href="#payment"
                className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-[#143D24] hover:underline hover:underline-offset-4"
              >
                {t.nav.payment}
              </a>
            )}
            <a
              href="#estate"
              className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-[#143D24] hover:underline hover:underline-offset-4"
            >
              {t.nav.estate}
            </a>
          </div>
        </nav>
      </div>

      {/* Compact search row for mobile so search stays visible at the top */}
      <div className="border-t border-[#DCE2D4]/80 px-4 py-2 sm:px-6 md:hidden">
        <form onSubmit={handleSubmit} className="relative mx-auto max-w-[1200px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={t.catalog.searchLabel}
            placeholder={t.catalog.searchPlaceholder}
            className="min-h-[38px] w-full rounded-lg border border-[#DCE2D4] bg-white py-1.5 pr-9 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] transition-colors focus:border-[#1A4D2E] focus:outline-none"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t.catalog.clearSearchLabel}
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:bg-[#EFF2EA] hover:text-[#141A15]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </form>
      </div>
    </header>
  );
}
