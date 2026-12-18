import { useState } from 'react';
import { ArrowRight, MessageCircle, Sprout } from 'lucide-react';
import { COPY, DEFAULT_STORE_OFFERS, Language, STORE_INFO, StoreOfferDetails } from '../data/store';

interface HeroProps {
  lang: Language;
  storeOffers?: StoreOfferDetails;
}

export function Hero({ lang, storeOffers = DEFAULT_STORE_OFFERS }: HeroProps) {
  const t = COPY[lang].hero;
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const isOffersCancelled = Boolean(storeOffers.offersCancelled);

  const stats = isOffersCancelled
    ? [t.stats[0], t.stats[3]]
    : [
        t.stats[0],
        {
          label: storeOffers.firstPurchaseLabel[lang] || t.stats[1].label,
          value: storeOffers.firstPurchaseValue[lang] || t.stats[1].value,
        },
        {
          label: storeOffers.launchOfferLabel[lang] || t.stats[2].label,
          value: storeOffers.launchOfferValue[lang] || t.stats[2].value,
        },
        t.stats[3],
      ];

  const heroSubcopy =
    storeOffers.heroOfferNote[lang]?.trim() ||
    (isOffersCancelled ? t.noOfferSubcopy : t.subcopy);

  return (
    <section id="top" className="border-b border-[#DCE2D4] bg-[#F7F8F4]">
      <div className="mx-auto max-w-[1200px] px-4 pt-8 pb-10 sm:px-6 lg:px-8 lg:pt-12 lg:pb-14">
        <p className="mb-5 text-xs font-medium tracking-wide text-[#4E5B50] sm:text-sm">
          {t.kicker}
        </p>

        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <h1 className="font-display max-w-xl text-3xl leading-[1.12] font-semibold tracking-tight text-[#141A15] sm:text-4xl lg:text-[clamp(2.35rem,3.6vw,3.35rem)]">
              {t.headline}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#465347] sm:text-[17px]">
              {heroSubcopy}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#harvest"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
              >
                <span>{t.primaryCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={STORE_INFO.whatsappBaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-5 py-3 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <span className="tabular-nums">{t.secondaryCta}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] sm:min-h-[340px] lg:min-h-[390px]">
              {heroImgFailed ? (
                <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#EFF2EA] to-[#E2E8D8] p-8 text-center">
                  <Sprout className="h-10 w-10 text-[#1A4D2E]" aria-hidden="true" />
                  <p className="font-display text-xl font-semibold text-[#143D24]">
                    {STORE_INFO.brandName}
                  </p>
                  <p className="text-sm text-[#4E5B50]">{STORE_INFO.location[lang]}</p>
                </div>
              ) : (
                <img
                  src={STORE_INFO.heroImage}
                  alt="Fresh Yercaud organic harvest including wild forest honey, filter coffee, black pepper, hill bananas, tomatoes, and onions"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        </div>

        <div
          id="offers"
          className={`mt-10 grid grid-cols-2 divide-y divide-[#DCE2D4] rounded-xl border border-[#DCE2D4] bg-white sm:divide-x sm:divide-y-0 ${
            isOffersCancelled ? 'sm:grid-cols-2' : 'sm:grid-cols-4'
          }`}
        >
          {stats.map((stat, idx) => (
            <div key={`${idx}-${stat.label}`} className="px-5 py-4">
              <p className="text-xs font-medium text-[#5B685C]">{stat.label}</p>
              <p className="mt-1 text-sm font-semibold text-[#141A15] sm:text-base">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
