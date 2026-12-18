import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { COPY, Language, STORE_INFO } from '../data/store';
import { PWAInstallButton } from './PWAInstallPrompt';

interface FooterProps {
  lang: Language;
  hasSelectedProducts?: boolean;
  onOpenSellerLogin?: () => void;
}

export function Footer({ lang, hasSelectedProducts = false, onOpenSellerLogin }: FooterProps) {
  const t = COPY[lang].footer;
  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'copied'>('idle');

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: t.shareTitle,
      text: t.shareText,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        setShareStatus('shared');
        window.setTimeout(() => setShareStatus('idle'), 2500);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through to clipboard / WhatsApp fallback if Web Share is blocked (e.g. iframe policy)
      }
    }

    try {
      await navigator.clipboard.writeText(`${t.shareText}\n${shareUrl}`);
      setShareStatus('copied');
      window.setTimeout(() => setShareStatus('idle'), 2500);
    } catch {
      const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
        `${t.shareText}\n${shareUrl}`
      )}`;
      const link = document.createElement('a');
      link.href = whatsappShareUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  };

  return (
    <footer className="border-t border-[#DCE2D4] bg-white pb-16 md:pb-8">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#5B685C] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-semibold text-[#141A15]">{t.copyright}</p>
          <p className="mt-1">{t.terms}</p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <a
            href={`tel:+${STORE_INFO.phoneRaw}`}
            className="tabular-nums font-medium text-[#143D24] hover:underline"
          >
            {STORE_INFO.phoneDisplay}
          </a>
          <a
            href={STORE_INFO.whatsappBaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tabular-nums font-medium text-[#143D24] hover:underline"
          >
            WhatsApp · {STORE_INFO.whatsappDisplay}
          </a>
          {hasSelectedProducts && (
            <a href="#payment" className="font-medium text-[#143D24] hover:underline">
              GPay &amp; Indian Bank
            </a>
          )}
          {onOpenSellerLogin && (
            <button
              type="button"
              onClick={onOpenSellerLogin}
              className="cursor-pointer font-medium whitespace-nowrap text-[#143D24] hover:underline"
            >
              {t.sellerPortalBtn}
            </button>
          )}
          <PWAInstallButton lang={lang} />
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
          >
            {shareStatus === 'idle' ? (
              <>
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.shareBtn}</span>
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <span>{shareStatus === 'shared' ? t.sharedNotice : t.linkCopiedNotice}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
