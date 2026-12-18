import { useState } from 'react';
import { Download, MonitorSmartphone, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { Language } from '../data/store';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

const PWA_COPY: Record<
  Language,
  {
    autoTitle: string;
    autoSubtitle: string;
    installBtn: string;
    laterBtn: string;
    footerBtn: string;
    iosModalTitle: string;
    iosStep1: string;
    iosStep2: string;
    guideModalTitle: string;
    guideSubtitle: string;
    guideChromeAndroid: string;
    guideChromeDesktop: string;
    guideEmbeddedNote: string;
    closeBtn: string;
    offlineBadge: string;
  }
> = {
  en: {
    autoTitle: 'Add Natural Organics Shortcut',
    autoSubtitle:
      'Install our app on your phone or desktop home screen for 1-tap ordering and instant access.',
    installBtn: 'Install & Add Shortcut',
    laterBtn: 'Not Now',
    footerBtn: 'Add Shortcut',
    iosModalTitle: 'Add Shortcut on iPhone / iPad',
    iosStep1: '1. Tap the Share button at the bottom or top bar in Safari.',
    iosStep2: '2. Scroll down and tap "Add to Home Screen", then tap Add.',
    guideModalTitle: 'Add App Shortcut to Your Device',
    guideSubtitle:
      'Save Natural Organics directly to your home screen or desktop for quick 1-tap access.',
    guideChromeAndroid:
      'Android (Chrome): Tap the top-right 3-dot menu (⋮) and choose "Add to Home screen" or "Install app".',
    guideChromeDesktop:
      'Desktop (Chrome / Edge): Click the Install icon in the address bar, or open menu (⋮) → "Save and share" → "Install page as app / Create shortcut".',
    guideEmbeddedNote:
      'If you are viewing inside an embedded preview, open the app directly in a browser tab first so the browser install prompt activates automatically.',
    closeBtn: 'Close',
    offlineBadge: 'Offline Mode — Showing saved products & orders.',
  },
  ta: {
    autoTitle: 'Natural Organics குறுக்குவழி (Shortcut) சேர்க்கவும்',
    autoSubtitle:
      'விரைவான ஆர்டருக்கும் உடனடி அணுகலுக்கும் உங்கள் மொபைல் அல்லது கணினி முகப்புத் திரையில் செயலியை நிறுவவும்.',
    installBtn: 'நிறுவவும் · Shortcut சேர்',
    laterBtn: 'பிறகு',
    footerBtn: 'Shortcut சேர்',
    iosModalTitle: 'iPhone / iPad-ல் Shortcut சேர்க்க',
    iosStep1: '1. Safari கீழ் அல்லது மேல் பட்டியில் உள்ள Share பொத்தானைத் தட்டவும்.',
    iosStep2: '2. கீழே சென்று "Add to Home Screen" என்பதைத் தேர்வு செய்து Add தட்டவும்.',
    guideModalTitle: 'உங்கள் சாதனத்தில் App Shortcut சேர்க்க',
    guideSubtitle:
      'Natural Organics கடையை உங்கள் முகப்புத் திரை அல்லது டெஸ்க்டாப்பில் எளிதாகச் சேர்க்கலாம்.',
    guideChromeAndroid:
      'Android (Chrome): மேல் வலது 3-புள்ளி மெனு (⋮) தட்டி "Add to Home screen" அல்லது "Install app" தேர்வு செய்யவும்.',
    guideChromeDesktop:
      'Desktop (Chrome / Edge): Address bar-ல் உள்ள Install ஐகானை கிளிக் செய்யவும் அல்லது மெனு (⋮) → "Save and share" → "Create shortcut" தேர்வு செய்யவும்.',
    guideEmbeddedNote:
      'நீங்கள் Preview சாளரத்தில் இருந்தால், நேரடி உலாவி தாவலில் (Browser Tab) திறக்கும்போது தானியங்கி நிறுவல் சாளரம் உடனே தோன்றும்.',
    closeBtn: 'மூடு',
    offlineBadge: 'ஆஃப்லைன் நிலை — சேமிக்கப்பட்ட தகவல்கள் காட்டப்படுகின்றன.',
  },
};

interface PWAProps {
  lang: Language;
}

function ShortcutGuideModal({
  lang,
  isIOS,
  isEmbedded,
  onClose,
}: {
  lang: Language;
  isIOS: boolean;
  isEmbedded: boolean;
  onClose: () => void;
}) {
  const copy = PWA_COPY[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#DCE2D4] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF2EA] text-[#1A4D2E]">
              {isIOS ? (
                <Share className="h-5 w-5" aria-hidden="true" />
              ) : (
                <MonitorSmartphone className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <h3 id="pwa-guide-title" className="font-display text-lg font-semibold text-[#141A15]">
              {isIOS ? copy.iosModalTitle : copy.guideModalTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#5B685C] hover:bg-[#EFF2EA] hover:text-[#141A15]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <div className="mt-4 space-y-2.5 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-4 text-sm text-[#465347]">
            <p>{copy.iosStep1}</p>
            <p>{copy.iosStep2}</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-xs leading-relaxed text-[#4E5B50]">{copy.guideSubtitle}</p>
            <div className="space-y-2.5 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-4 text-xs leading-relaxed text-[#141A15]">
              <p>{copy.guideChromeAndroid}</p>
              <p className="border-t border-[#DCE2D4] pt-2">{copy.guideChromeDesktop}</p>
            </div>
            {isEmbedded && (
              <p className="rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3 py-2 text-xs leading-relaxed text-[#143D24]">
                {copy.guideEmbeddedNote}
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#1A4D2E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
        >
          {copy.closeBtn}
        </button>
      </div>
    </div>
  );
}

export function PWAInstallAutoPrompt({ lang }: PWAProps) {
  const { isInstallable, isIOS, isEmbedded, autoPromptVisible, install, dismissPrompt } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const copy = PWA_COPY[lang];

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {autoPromptVisible && !showGuide && (
        <aside
          aria-label={copy.autoTitle}
          className="fixed right-4 bottom-14 left-4 z-40 mx-auto max-w-md rounded-2xl border border-[#1A4D2E]/25 bg-white p-4 shadow-xl md:right-6 md:bottom-6 md:left-auto"
        >
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Natural Organics App Icon"
              className="h-11 w-11 shrink-0 rounded-xl border border-[#DCE2D4] object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#141A15]">
                  {copy.autoTitle}
                </h3>
                <button
                  type="button"
                  onClick={dismissPrompt}
                  aria-label={copy.closeBtn}
                  className="-mt-1 -mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#5B685C] hover:bg-[#EFF2EA] hover:text-[#141A15]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#465347]">{copy.autoSubtitle}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#1A4D2E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.installBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissPrompt}
                  className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#465347] transition-colors hover:bg-[#EFF2EA]"
                >
                  {copy.laterBtn}
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {showGuide && (
        <ShortcutGuideModal
          lang={lang}
          isIOS={isIOS}
          isEmbedded={isEmbedded}
          onClose={() => {
            setShowGuide(false);
            dismissPrompt();
          }}
        />
      )}
    </>
  );
}

export function PWAInstallButton({ lang }: PWAProps) {
  const { isInstallable, isInstalled, isIOS, isEmbedded, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const copy = PWA_COPY[lang];

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] px-3 py-1.5 text-xs font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#DCE2D4]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
      >
        <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
        <span>{copy.footerBtn}</span>
      </button>

      {showGuide && (
        <ShortcutGuideModal
          lang={lang}
          isIOS={isIOS}
          isEmbedded={isEmbedded}
          onClose={() => setShowGuide(false)}
        />
      )}
    </>
  );
}

export function OfflineIndicator({ lang }: PWAProps) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-14 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-700/20 bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-lg md:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{PWA_COPY[lang].offlineBadge}</span>
    </div>
  );
}
