import { useState } from 'react';
import { ArrowRight, Check, CreditCard, Lock, Minus, Plus, Search, Sprout } from 'lucide-react';
import {
  COPY,
  Language,
  PRODUCTS,
  Product,
  ProductCategory,
  StoreOfferDetails,
} from '../data/store';

interface ProductGridProps {
  lang: Language;
  products?: Product[];
  storeOffers?: StoreOfferDetails;
  bag: Record<string, number>;
  bagCount: number;
  bagTotal: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAdd: (productId: string) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onOrderNow: (productId: string) => void;
  onProceedToPayment: () => void;
}

export function ProductGrid({
  lang,
  products = PRODUCTS,
  storeOffers,
  bag,
  bagCount,
  bagTotal,
  searchQuery,
  onSearchChange,
  onAdd,
  onUpdateQty,
  onOrderNow,
  onProceedToPayment,
}: ProductGridProps) {
  const [filter, setFilter] = useState<ProductCategory>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const t = COPY[lang].catalog;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProducts = products.filter((p) => {
    const matchesCategory = filter === 'all' || p.category === filter;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;

    return (
      p.name.en.toLowerCase().includes(normalizedQuery) ||
      p.name.ta.toLowerCase().includes(normalizedQuery) ||
      p.category.toLowerCase().includes(normalizedQuery) ||
      p.categoryLabel.en.toLowerCase().includes(normalizedQuery) ||
      p.categoryLabel.ta.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleImageError = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section id="harvest" className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-col justify-between gap-6 border-b border-[#DCE2D4] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#B65B12] uppercase">
            {t.eyebrow}
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#141A15] sm:text-3xl">
            {t.heading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4E5B50] sm:text-base">
            {t.subheading}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter products by category"
          className="inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-1"
        >
          {(['all', 'produce', 'pantry'] as const).map((tabKey) => {
            const active = filter === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tabKey)}
                className={`min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 sm:text-sm ${
                  active
                    ? 'bg-white text-[#143D24] shadow-xs'
                    : 'text-[#4E5B50] hover:text-[#141A15]'
                }`}
              >
                {t.filters[tabKey]}
              </button>
            );
          })}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-[#DCE2D4] bg-white px-6 py-12 text-center">
          <Search className="h-9 w-9 text-[#8E9B8F]" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-[#141A15]">{t.noResultsTitle}</h3>
          <p className="mt-1.5 max-w-md text-sm text-[#4E5B50]">{t.noResultsBody}</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setFilter('all');
            }}
            className="mt-5 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg bg-[#1A4D2E] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
          >
            {t.resetFiltersBtn}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {filteredProducts.map((product) => {
          const qty = bag[product.id] ?? 0;
          const savings = product.oldPrice - product.newPrice;
          const imgBroken = failedImages[product.id];
          const isAvailable = product.inStock !== false;
          const productBadgeText =
            product.offerNote?.[lang]?.trim() ||
            (!storeOffers?.offersCancelled && product.newPrice < product.oldPrice
              ? storeOffers?.productOfferBadge?.[lang]?.trim() || t.bogoBadge
              : '');

          return (
            <article
              key={product.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#DCE2D4] bg-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFF2EA]">
                {!product.image || imgBroken ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EFF2EA] to-[#E2E8D8] p-6 text-center">
                    <Sprout className="h-8 w-8 text-[#1A4D2E]" aria-hidden="true" />
                    <span className="font-display text-base font-semibold text-[#143D24]">
                      {product.name[lang]}
                    </span>
                  </div>
                ) : (
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => handleImageError(product.id)}
                    className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                      !isAvailable ? 'opacity-60 grayscale-[35%]' : ''
                    }`}
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#5B685C]">
                  <span>
                    {product.categoryLabel[lang]} · {product.unit[lang]}
                  </span>
                  <span
                    className={`font-semibold whitespace-nowrap ${
                      isAvailable ? 'text-[#1A4D2E]' : 'text-[#9B3B1B]'
                    }`}
                  >
                    {isAvailable ? t.availableLabel : t.outOfStockLabel}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-[#141A15]">
                    {product.name[lang]}
                  </h3>
                  {isAvailable && productBadgeText.length > 0 && (
                    <span className="shrink-0 text-[11px] font-medium text-[#1A4D2E]">
                      {productBadgeText}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-sm leading-relaxed text-[#4E5B50]">
                  {product.description[lang]}
                </p>

                <div className="mt-auto pt-5">
                  <div className="flex items-baseline justify-between gap-2 border-t border-[#EFF2EA] pt-4">
                    <div className="flex items-baseline gap-2.5">
                      <span className="tabular-nums text-xl font-bold text-[#141A15]">
                        Rs {product.newPrice}
                      </span>
                      {product.oldPrice > product.newPrice && (
                        <span className="tabular-nums text-sm text-[#7A877B] line-through">
                          Rs {product.oldPrice}
                        </span>
                      )}
                    </div>
                    {savings > 0 && (
                      <span className="tabular-nums text-xs font-semibold text-[#B65B12]">
                        Save Rs {savings}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2.5">
                    {!isAvailable ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex min-h-[42px] flex-1 cursor-not-allowed items-center justify-center whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-4 py-2 text-sm font-semibold text-[#9B3B1B]"
                      >
                        {t.outOfStockBtn}
                      </button>
                    ) : qty > 0 ? (
                      <div className="flex min-h-[42px] flex-1 items-center justify-between rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-2">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Decrease ${product.name[lang]} quantity`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#143D24] transition-colors hover:bg-white"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums inline-flex items-center gap-1.5 text-sm font-semibold text-[#143D24]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label={`Increase ${product.name[lang]} quantity`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#143D24] transition-colors hover:bg-white"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAdd(product.id)}
                        className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                      >
                        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t.addToBag}</span>
                      </button>
                    )}

                    {isAvailable && (
                      <button
                        type="button"
                        onClick={() => onOrderNow(product.id)}
                        className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-3.5 py-2 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                      >
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                        <span>{t.quickOrder}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
        </div>
      )}

      {bagCount > 0 && (
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#1A4D2E]/30 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-[#5B685C]">{t.selectedItemsLabel}</p>
            <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
              {bagCount} {bagCount === 1 ? 'item' : 'items'} · Rs {bagTotal}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#1A4D2E]">{t.paymentUnlockedHint}</p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                document.getElementById('payment')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] sm:w-auto"
            >
              <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.viewPaymentOptionsBtn}</span>
            </button>

            <button
              type="button"
              onClick={onProceedToPayment}
              className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] sm:w-auto"
            >
              <span>{t.nextStepPaymentBtn}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
