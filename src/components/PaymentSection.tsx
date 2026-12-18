import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Lock,
  MessageCircle,
  QrCode,
  Receipt,
  RotateCcw,
  ShoppingBag,
  Upload,
} from 'lucide-react';
import {
  COPY,
  GatewayChannel,
  Language,
  OtherPaymentApp,
  PaymentAppMode,
  STORE_INFO,
  UpiAppId,
} from '../data/store';
import {
  buildStandardUpiUrl,
  buildUpiAppDeepLink,
  generateUpiQrDataUrl,
} from '../utils/upi';

interface PaymentSectionProps {
  lang: Language;
  bagCount: number;
  bagTotal: number;
  selectedMode: PaymentAppMode;
  savedUpiId: string;
  onSelectMode: (mode: PaymentAppMode) => void;
  onSavePaymentPreference: (mode: PaymentAppMode, upiId: string) => void;
  onOpenOrderCheckout: () => void;
  onOpenPaymentReceipt: (mode: PaymentAppMode, otherType?: OtherPaymentApp) => void;
  onOpenGateway: (
    channel: GatewayChannel,
    upiApp?: 'gpay' | 'phonepe' | 'paytm' | 'bhim'
  ) => void;
}

const QR_STORAGE_KEY = 'natural_organics_gpay_qr';

export function PaymentSection({
  lang,
  bagCount,
  bagTotal,
  selectedMode,
  savedUpiId,
  onSelectMode,
  onSavePaymentPreference,
  onOpenOrderCheckout,
  onOpenPaymentReceipt,
  onOpenGateway,
}: PaymentSectionProps) {
  const t = COPY[lang].payment;
  const drawerCopy = COPY[lang].drawer;
  const modeNames = COPY[lang].account.paymentModes;
  const [selectedOtherApp, setSelectedOtherApp] = useState<OtherPaymentApp>('paytm');
  const [upiDraft, setUpiDraft] = useState(savedUpiId);
  const [optionSavedNotice, setOptionSavedNotice] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [customQr, setCustomQr] = useState<string | null>(null);
  const [staticQrAvailable, setStaticQrAvailable] = useState<boolean>(false);
  const [liveQrUrl, setLiveQrUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUpiDraft(savedUpiId);
  }, [savedUpiId]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(QR_STORAGE_KEY);
      if (saved) {
        setCustomQr(saved);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  useEffect(() => {
    let active = true;
    const upiUrl = buildStandardUpiUrl({
      amount: bagTotal > 0 ? bagTotal : undefined,
      note: `${STORE_INFO.brandName} Order`,
    });
    generateUpiQrDataUrl(upiUrl).then((dataUrl) => {
      if (active) setLiveQrUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [bagTotal]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSavePreference = () => {
    onSavePaymentPreference(selectedMode, upiDraft.trim());
    setOptionSavedNotice(true);
    window.setTimeout(() => setOptionSavedNotice(false), 2500);
  };

  const handleQrUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomQr(reader.result);
        try {
          window.localStorage.setItem(QR_STORAGE_KEY, reader.result);
        } catch {
          // Ignore quota error
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetQr = () => {
    setCustomQr(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      window.localStorage.removeItem(QR_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const screenshotWhatsappHref = `${STORE_INFO.whatsappBaseUrl}?text=${encodeURIComponent(
    bagTotal > 0
      ? `Hi! Payment Done (Rs ${bagTotal}), Screenshot Attached`
      : 'Hi! Payment Done, Screenshot Attached'
  )}`;

  const activeQrSrc = customQr ?? '/gpay-qr.jpg';
  const showQrImage = Boolean(customQr) || staticQrAvailable;
  const displayQrSrc = showQrImage ? activeQrSrc : liveQrUrl;
  const activeModeInfo = t.modeDetails[selectedMode];

  const activeUpiApp: UpiAppId =
    selectedMode === 'phonepe'
      ? 'phonepe'
      : selectedMode === 'gpay'
        ? 'gpay'
        : selectedOtherApp === 'paytm'
          ? 'paytm'
          : 'bhim';

  const activeAppBtnKey: 'gpay' | 'phonepe' | 'paytm' | 'others' =
    selectedMode === 'gpay'
      ? 'gpay'
      : selectedMode === 'phonepe'
        ? 'phonepe'
        : selectedOtherApp === 'paytm'
          ? 'paytm'
          : 'others';

  const activeAppDeepLink = buildUpiAppDeepLink(activeUpiApp, {
    amount: bagTotal > 0 ? bagTotal : undefined,
    note: `${STORE_INFO.brandName} Order`,
  });

  const resolveGatewayArgs = (): [
    GatewayChannel,
    ('gpay' | 'phonepe' | 'paytm' | 'bhim')?,
  ] => {
    if (selectedMode === 'cod') return ['cod'];
    if (selectedMode === 'phonepe') return ['upi', 'phonepe'];
    if (selectedMode === 'gpay') return ['upi', 'gpay'];
    if (selectedOtherApp === 'bank') return ['netbanking'];
    if (selectedOtherApp === 'paytm') return ['upi', 'paytm'];
    return ['upi', 'bhim'];
  };

  return (
    <section id="payment" className="border-y border-[#DCE2D4] bg-[#EFF2EA]">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#B65B12] uppercase">
              {t.eyebrow}
            </p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#141A15] sm:text-3xl">
              {t.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5B50] sm:text-base">
              {t.subheading}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenGateway(...resolveGatewayArgs())}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
          >
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {t.launchGatewayBtn}
              {bagTotal > 0 ? ` · Rs ${bagTotal}` : ''}
            </span>
          </button>
        </div>

        {bagCount > 0 && (
          <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#1A4D2E]/30 bg-white px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <ShoppingBag className="h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#5B685C]">{t.bagSummaryLabel}</p>
                <p className="tabular-nums text-sm font-bold text-[#141A15]">
                  {bagCount} {bagCount === 1 ? 'item' : 'items'} · Rs {bagTotal} ·{' '}
                  <span className="font-semibold text-[#1A4D2E]">{modeNames[selectedMode]}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenOrderCheckout}
              className="inline-flex min-h-[40px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24] sm:w-auto"
            >
              <span>{t.proceedBagCheckoutBtn}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* UPI / GPay / PhonePe / Others Column */}
          <div className="flex flex-col justify-between rounded-xl border border-[#DCE2D4] bg-white p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-[#EFF2EA] pb-5">
                <div>
                  <h3 className="text-lg font-semibold text-[#141A15]">{t.upiTitle}</h3>
                  <p className="mt-1 text-sm text-[#4E5B50]">{t.upiSubtitle}</p>
                </div>
                <QrCode className="h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
              </div>

              {/* Payment App Selector: COD | Google Pay | PhonePe | Others */}
              <div
                role="tablist"
                aria-label="Payment methods"
                className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-1 sm:grid-cols-4"
              >
                {(['cod', 'gpay', 'phonepe', 'others'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={selectedMode === mode}
                    onClick={() => onSelectMode(mode)}
                    className={`min-h-[38px] cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      selectedMode === mode
                        ? 'bg-white text-[#143D24] shadow-xs'
                        : 'text-[#4E5B50] hover:text-[#141A15]'
                    }`}
                  >
                    {t.modeTabs[mode]}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#143D24]">{activeModeInfo.title}</p>
                  <span className="text-[11px] font-semibold text-[#1A4D2E]">
                    {t.activeOptionBadge}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#465347]">{activeModeInfo.hint}</p>
                {selectedMode === 'others' && (
                  <div className="mt-2.5 border-t border-[#DCE2D4] pt-2.5">
                    <p className="text-[11px] font-medium text-[#5B685C]">
                      {drawerCopy.otherMethodLabel}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(['paytm', 'bhim', 'amazonpay', 'bank', 'custom'] as const).map(
                        (subKey) => (
                          <button
                            key={subKey}
                            type="button"
                            onClick={() => setSelectedOtherApp(subKey)}
                            className={`min-h-[30px] cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                              selectedOtherApp === subKey
                                ? 'border-[#1A4D2E] bg-white text-[#143D24]'
                                : 'border-[#DCE2D4] bg-transparent text-[#5B685C] hover:text-[#141A15]'
                            }`}
                          >
                            {drawerCopy.otherMethods[subKey]}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Save Default Payment Option & Optional UPI ID */}
              <div className="mt-4 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#143D24]">{t.savedPrefHeading}</p>
                  <span className="text-xs font-semibold text-[#141A15]">
                    {modeNames[selectedMode]}
                  </span>
                </div>
                <div className="mt-2.5">
                  <label
                    htmlFor="payment-section-upi-id"
                    className="block text-[11px] font-medium text-[#5B685C]"
                  >
                    {t.savedUpiLabel}
                  </label>
                  <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="payment-section-upi-id"
                      type="text"
                      value={upiDraft}
                      onChange={(e) => setUpiDraft(e.target.value)}
                      placeholder={t.savedUpiPlaceholder}
                      className="min-h-[38px] flex-1 rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSavePreference}
                      className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.saveOptionBtn}</span>
                    </button>
                  </div>
                </div>
                {optionSavedNotice && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#143D24]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                    <span>{t.optionSavedNotice}</span>
                  </p>
                )}
              </div>

              {selectedMode === 'cod' ? (
                <div className="mt-6 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-5">
                  <div className="flex items-start gap-3">
                    <Banknote className="mt-0.5 h-6 w-6 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#141A15]">
                        {activeModeInfo.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                        {activeModeInfo.hint}
                      </p>
                      <p className="tabular-nums mt-3 text-xs font-semibold text-[#143D24]">
                        {activeModeInfo.numberLabel}: {STORE_INFO.phoneDisplay} ({STORE_INFO.ownerName})
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                  <div className="flex w-48 shrink-0 flex-col items-center">
                    {/* Probe /gpay-qr.jpg silently without displaying broken img */}
                    {!customQr && (
                      <img
                        src="/gpay-qr.jpg"
                        alt=""
                        referrerPolicy="no-referrer"
                        onLoad={() => setStaticQrAvailable(true)}
                        onError={() => setStaticQrAvailable(false)}
                        className="hidden"
                      />
                    )}

                    {displayQrSrc ? (
                      <div className="aspect-square w-48 overflow-hidden rounded-lg border border-[#DCE2D4] bg-white p-2">
                        <img
                          src={displayQrSrc}
                          alt="Store UPI QR - NATURAL ORGANICS"
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded object-contain"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-square w-48 flex-col items-center justify-center rounded-lg border border-dashed border-[#B7C3AC] bg-[#F7F8F4] p-4 text-center">
                        <QrCode className="h-10 w-10 text-[#1A4D2E]" aria-hidden="true" />
                        <p className="mt-2.5 text-xs font-semibold text-[#141A15]">
                          {activeModeInfo.title}
                        </p>
                        <p className="tabular-nums mt-1 text-sm font-bold text-[#1A4D2E]">
                          {STORE_INFO.phoneDisplay}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-[#5B685C]">
                          {STORE_INFO.ownerName}
                        </p>
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleQrUpload}
                        className="hidden"
                        id="gpay-qr-upload"
                      />
                      <label
                        htmlFor="gpay-qr-upload"
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1 text-xs font-medium text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                      >
                        <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{customQr ? t.qrReplaceLabel : t.qrUploadLabel}</span>
                      </label>
                      {customQr && (
                        <button
                          type="button"
                          onClick={handleResetQr}
                          aria-label={t.qrRemoveLabel}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1 text-xs font-medium text-[#5B685C] transition-colors hover:text-[#141A15]"
                        >
                          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.qrRemoveLabel}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="w-full flex-1 divide-y divide-[#EFF2EA]">
                    <div className="pb-4">
                      <p className="text-xs font-medium text-[#5B685C]">
                        {activeModeInfo.numberLabel}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-3">
                        <span className="tabular-nums text-lg font-bold text-[#141A15]">
                          {STORE_INFO.phoneDisplay}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy('gpay', '9488127558')}
                          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                        >
                          {copiedField === 'gpay' ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#1A4D2E]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="py-4">
                      <p className="text-xs font-medium text-[#5B685C]">{t.nameLabel}</p>
                      <p className="mt-1 text-base font-semibold text-[#141A15]">
                        {STORE_INFO.ownerName}
                      </p>
                    </div>

                    <div className="pt-4">
                      <p className="text-xs font-medium text-[#5B685C]">UPI ID</p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="tabular-nums text-sm font-semibold text-[#143D24]">
                          {STORE_INFO.upiId}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy('upi-id', STORE_INFO.upiId)}
                          className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
                        >
                          {copiedField === 'upi-id' ? (
                            <>
                              <Check className="h-3 w-3 text-[#1A4D2E]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {selectedMode === 'cod' ? (
              <div className="mt-6 space-y-3 border-t border-[#EFF2EA] pt-5">
                <button
                  type="button"
                  onClick={() => onOpenGateway('cod')}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                >
                  <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {t.codGatewayBtn}
                    {bagTotal > 0 ? ` · Rs ${bagTotal}` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPaymentReceipt('cod')}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                >
                  <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{activeModeInfo.receiptBtn}</span>
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-3 border-t border-[#EFF2EA] pt-5">
                <a
                  href={activeAppDeepLink}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {t.openAppPayBtn[activeAppBtnKey]}
                    {bagTotal > 0 ? ` · Rs ${bagTotal}` : ''}
                  </span>
                </a>

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'gpay', label: 'GPay' },
                      { id: 'phonepe', label: 'PhonePe' },
                      { id: 'paytm', label: 'Paytm' },
                      { id: 'bhim', label: 'Other UPI' },
                    ] as const
                  ).map((item) => (
                    <a
                      key={item.id}
                      href={buildUpiAppDeepLink(item.id, {
                        amount: bagTotal > 0 ? bagTotal : undefined,
                        note: `${STORE_INFO.brandName} Order`,
                      })}
                      className="inline-flex min-h-[36px] items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2 py-1 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenGateway(...resolveGatewayArgs())}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-white px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                >
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.launchGatewayBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenPaymentReceipt(
                      selectedMode,
                      selectedMode === 'others' ? selectedOtherApp : undefined
                    )
                  }
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
                >
                  <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{activeModeInfo.receiptBtn}</span>
                </button>

                <div className="flex items-start gap-2.5 pt-1 text-xs font-medium text-[#9B3B1B] sm:text-sm">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>{t.screenshotWarning}</p>
                </div>
              </div>
            )}
          </div>

          {/* Bank Transfer Column */}
          <div className="flex flex-col justify-between rounded-xl border border-[#DCE2D4] bg-white p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-[#EFF2EA] pb-5">
                <div>
                  <h3 className="text-lg font-semibold text-[#141A15]">{t.bankTitle}</h3>
                  <p className="mt-1 text-sm text-[#4E5B50]">{t.noCodNotice}</p>
                </div>
                <Landmark className="h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
              </div>

              <dl className="mt-4 divide-y divide-[#EFF2EA]">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-sm text-[#5B685C]">{t.bankFields.bankName}</dt>
                  <dd className="text-sm font-semibold text-[#141A15]">{STORE_INFO.bank.name}</dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-sm text-[#5B685C]">{t.bankFields.accountName}</dt>
                  <dd className="text-sm font-semibold text-[#141A15]">
                    {STORE_INFO.bank.accountName}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-sm text-[#5B685C]">{t.bankFields.accountNo}</dt>
                  <dd className="flex items-center gap-3">
                    <span className="tabular-nums text-sm font-bold text-[#141A15]">
                      {STORE_INFO.bank.accountNo}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('acct', STORE_INFO.bank.accountNo)}
                      className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      {copiedField === 'acct' ? (
                        <>
                          <Check className="h-3 w-3 text-[#1A4D2E]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-sm text-[#5B685C]">{t.bankFields.ifsc}</dt>
                  <dd className="flex items-center gap-3">
                    <span className="tabular-nums text-sm font-bold text-[#141A15]">
                      {STORE_INFO.bank.ifsc}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('ifsc', STORE_INFO.bank.ifsc)}
                      className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      {copiedField === 'ifsc' ? (
                        <>
                          <Check className="h-3 w-3 text-[#1A4D2E]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-sm text-[#5B685C]">{t.bankFields.branch}</dt>
                  <dd className="text-sm font-semibold text-[#141A15]">
                    {STORE_INFO.bank.branch}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onOpenGateway('netbanking')}
                className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#143D24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
              >
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.launchGatewayBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenGateway('card')}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-white px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
              >
                <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {t.payCardBtn}
                  {bagTotal > 0 ? ` · Rs ${bagTotal}` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenPaymentReceipt('others', 'bank')}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
              >
                <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.amountPayedReceiptBtn}</span>
              </button>

              <a
                href={screenshotWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-5 py-2.5 text-sm font-semibold text-[#143D24] transition-colors duration-150 hover:border-[#1A4D2E] hover:bg-[#EFF2EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4D2E]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.sendScreenshotCta}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
