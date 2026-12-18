import { COPY, Language } from '../data/store';

interface EstateStoryProps {
  lang: Language;
}

export function EstateStory({ lang }: EstateStoryProps) {
  const t = COPY[lang].estate;

  return (
    <section id="estate" className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-wider text-[#B65B12] uppercase">
          {t.eyebrow}
        </p>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#141A15] sm:text-3xl">
          {t.heading}
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 divide-y divide-[#DCE2D4] border-y border-[#DCE2D4] md:grid-cols-3 md:divide-x md:divide-y-0">
        {t.steps.map((step) => (
          <div key={step.index} className="py-6 md:px-6 md:py-8 md:first:pl-0 md:last:pr-0">
            <p className="tabular-nums text-xs font-semibold text-[#1A4D2E]">{step.index}</p>
            <h3 className="mt-2 text-lg font-semibold text-[#141A15]">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5B50]">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
