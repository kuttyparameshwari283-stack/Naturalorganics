import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  MessageCircle,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  COPY,
  GatewayChannel,
  Language,
  OrderRecord,
  PRODUCTS,
  Product,
  STORE_INFO,
  StoreOfferDetails,
  UpiAppId,
  UserProfile,
} from '../data/store';
import {
  buildWhatsappCodOrderUrl,
  generateTrackingNumber,
  resolveTrackingNumber,
} from '../utils/receipt';
import {
  buildStandardUpiUrl,
  buildUpiAppDeepLink,
  generateUpiQrDataUrl,
  triggerUpiDeepLink,
} from '../utils/upi';
import { OrderSuccessDispatchCard } from './OrderSuccessDispatchCard';

interface PaymentGatewayModalProps {
  open: boolean;
  lang: Language;
  products?: Product[];
  storeOffers?: StoreOfferDetails;
  bag: Record<string, number>;
  initialChannel?: GatewayChannel;
  initialUpiApp?: UpiAppId;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialCustomerAddress?: string;
  isSignedIn: boolean;
  profile: UserProfile;
  onClose: () => void;
  onAuthorized: (order: OrderRecord) => void;
  onPaidRecorded?: (order: OrderRecord) => void;
  onCodConfirmed?: (order: OrderRecord) => void;
  onViewHistory?: () => void;
  onTrackOrder?: (order: OrderRecord) => void;
}

const QR_STORAGE_KEY = 'natural_organics_gpay_qr';

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function detectCardNetwork(digits: string): string {
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return 'Card';
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function PaymentGatewayModal({
  open,
  lang,
  products = PRODUCTS,
  storeOffers,
  bag,
  initialChannel = 'upi',
  initialUpiApp = 'gpay',
  initialCustomerName = '',
  initialCustomerPhone = '',
  initialCustomerAddress = '',
  isSignedIn,
  profile,
  onClose,
  onAuthorized,
  onPaidRecorded,
  onCodConfirmed,
  onViewHistory,
  onTrackOrder,
}: PaymentGatewayModalProps) {
  const t = COPY[lang].gateway;
  const drawerCopy = COPY[lang].drawer;

  const [channel, setChannel] = useState<GatewayChannel>(initialChannel);
  const [upiApp, setUpiApp] = useState<UpiAppId>(initialUpiApp);
  const [upiId, setUpiId] = useState('');
  const [selectedBank, setSelectedBank] = useState<string>(t.banks[0]);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [customAmount, setCustomAmount] = useState('');
  const [payerName, setPayerName] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [payerAddress, setPayerAddress] = useState('');

  const [sessionId, setSessionId] = useState('GW-482910');
  const [savedQr, setSavedQr] = useState<string | null>(null);
  const [liveQrUrl, setLiveQrUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [awaitingExternalApp, setAwaitingExternalApp] = useState(false);
  const [externalAppUtr, setExternalAppUtr] = useState('');
  const [authorizingStep, setAuthorizingStep] = useState<0 | 1 | 2 | 3>(0);
  const [completedTxnOrder, setCompletedTxnOrder] = useState<OrderRecord | null>(null);
  const [codConfirmedOrder, setCodConfirmedOrder] = useState<OrderRecord | null>(null);

  const formattedProfileAddress = [profile.address, profile.city, profile.pincode]
    .filter((part) => part.trim().length > 0)
    .join(', ');

  useEffect(() => {
    if (open) {
      setChannel(initialChannel);
      setUpiApp(initialUpiApp);
      setSelectedBank(COPY[lang].gateway.banks[0]);
      setSessionId(`GW-${Math.floor(100000 + Math.random() * 900000)}`);
      setErrorMsg(null);
      setAuthorizingStep(0);

      if (profile.savedUpiId?.trim()) {
        setUpiId((prev) => prev || profile.savedUpiId!.trim());
      }

      if (initialCustomerName || initialCustomerPhone || initialCustomerAddress) {
        setPayerName((prev) => prev || initialCustomerName);
        setPayerPhone((prev) => prev || initialCustomerPhone);
        setPayerAddress((prev) => prev || initialCustomerAddress);
      } else if (isSignedIn && profile.name) {
        setPayerName((prev) => prev || profile.name);
        setPayerPhone((prev) => prev || profile.phone);
        setPayerAddress((prev) => prev || formattedProfileAddress);
      }

      try {
        setSavedQr(window.localStorage.getItem(QR_STORAGE_KEY));
      } catch {
        setSavedQr(null);
      }
    } else {
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setUpiId('');
      setCustomAmount('');
      setErrorMsg(null);
      setAwaitingExternalApp(false);
      setExternalAppUtr('');
      setAuthorizingStep(0);
      setCompletedTxnOrder(null);
      setCodConfirmedOrder(null);
    }
  }, [
    open,
    initialChannel,
    initialUpiApp,
    initialCustomerName,
    initialCustomerPhone,
    initialCustomerAddress,
    lang,
    isSignedIn,
    profile.name,
    profile.phone,
    formattedProfileAddress,
  ]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        open &&
        (authorizingStep === 0 || Boolean(completedTxnOrder) || Boolean(codConfirmedOrder))
      ) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, authorizingStep, completedTxnOrder, codConfirmedOrder, onClose]);

  const bagItems = products.filter((p) => (bag[p.id] ?? 0) > 0).map((product) => ({
    product,
    qty: bag[product.id] ?? 0,
  }));

  const hasBagItems = bagItems.length > 0;
  const bagOriginalTotal = bagItems.reduce(
    (sum, item) => sum + item.product.oldPrice * item.qty,
    0
  );
  const bagPayableTotal = bagItems.reduce(
    (sum, item) => sum + item.product.newPrice * item.qty,
    0
  );
  const bagSavings = bagOriginalTotal - bagPayableTotal;

  const parsedCustomAmount = Math.round(Number(customAmount));
  const effectivePayable = hasBagItems
    ? bagPayableTotal
    : Number.isFinite(parsedCustomAmount) && parsedCustomAmount > 0
      ? parsedCustomAmount
      : 0;

  useEffect(() => {
    if (!open) return;
    let active = true;
    const upiUrl = buildStandardUpiUrl({
      amount: effectivePayable > 0 ? effectivePayable : undefined,
      txnRef: sessionId,
      note: `${STORE_INFO.brandName} ${sessionId}`,
    });
    void generateUpiQrDataUrl(upiUrl).then((dataUrl) => {
      if (active) setLiveQrUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [open, effectivePayable, sessionId]);

  if (!open) return null;

  const handleGatewaySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (authorizingStep > 0) return;

    if (!hasBagItems && (!Number.isFinite(parsedCustomAmount) || parsedCustomAmount <= 0)) {
      setErrorMsg(t.amountError);
      return;
    }

    if (!payerName.trim()) {
      setErrorMsg(t.payerNameError);
      return;
    }

    if (channel === 'cod') {
      if (!payerPhone.trim() || !payerAddress.trim()) {
        setErrorMsg(t.codAddressError);
        return;
      }

      const code = String(Math.floor(1000 + Math.random() * 9000));
      const now = Date.now();
      const nowIso = new Date(now).toISOString();

      const codOrder: OrderRecord = {
        id: `NO-${code}`,
        trackingNumber: generateTrackingNumber(code),
        customerUserId: isSignedIn && profile.userId.trim() ? profile.userId.trim() : undefined,
        customerEmail: isSignedIn && profile.email.trim() ? profile.email.trim() : undefined,
        paymentNo: `COD-${code}`,
        payerName: payerName.trim(),
        payerPhone: payerPhone.trim(),
        paymentStatus: 'Pending',
        createdAt: nowIso,
        estimatedDelivery: new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString(),
        orderStatus: 'Pending',
        items: hasBagItems
          ? bagItems.map(({ product, qty }) => ({
              productId: product.id,
              nameEn: product.name.en,
              nameTa: product.name.ta,
              unitEn: product.unit.en,
              unitTa: product.unit.ta,
              qty,
              unitPrice: product.newPrice,
              oldPrice: product.oldPrice,
            }))
          : [
              {
                productId: 'direct-cod-order',
                nameEn: COPY.en.drawer.directItemLabel,
                nameTa: COPY.ta.drawer.directItemLabel,
                unitEn: 'Cash on Delivery',
                unitTa: 'நேரில் பணம் (COD)',
                qty: 1,
                unitPrice: effectivePayable,
                oldPrice: effectivePayable,
              },
            ],
        originalTotal: hasBagItems ? bagOriginalTotal : effectivePayable,
        payableTotal: effectivePayable,
        savings: hasBagItems ? bagSavings : 0,
        customerName: payerName.trim(),
        customerPhone: payerPhone.trim(),
        customerAddress: payerAddress.trim(),
        paymentMode: 'Cash on Delivery (COD)',
        transactionRef: 'COD-PENDING',
      };

      setErrorMsg(null);
      setCodConfirmedOrder(codOrder);
      onCodConfirmed?.(codOrder);
      return;
    }

    if (channel === 'upi' && upiId.trim().length > 0) {
      const cleanedUpi = upiId.trim();
      const upiDigits = cleanedUpi.replace(/\D/g, '');
      const isValidUpiHandle = /^[^\s@]+@[^\s@]{2,}$/.test(cleanedUpi);
      if (!isValidUpiHandle && upiDigits.length < 10) {
        setErrorMsg(t.upiIdError);
        return;
      }
    }

    if (channel === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      const expiryParts = cardExpiry.split('/');
      const month = Number(expiryParts[0]);
      const validExpiry =
        expiryParts.length === 2 &&
        expiryParts[0].length === 2 &&
        expiryParts[1].length === 2 &&
        month >= 1 &&
        month <= 12;
      const cvvDigits = cardCvv.replace(/\D/g, '');

      if (digits.length < 13 || digits.length > 19 || !validExpiry || cvvDigits.length < 3) {
        setErrorMsg(t.cardError);
        return;
      }
    }

    const startTransactionCompletion = (confirmedRef?: string) => {
      setErrorMsg(null);
      setAwaitingExternalApp(false);
      setAuthorizingStep(1);

      const code = String(Math.floor(1000 + Math.random() * 9000));
      const orderId = `NO-${code}`;
      const paymentNo = confirmedRef?.trim() || `${sessionId}-${code}`;

      let modeLabel = '';
      if (channel === 'upi') {
        const appLabel = t.upiApps[upiApp];
        modeLabel = upiId.trim()
          ? `${appLabel} (${upiId.trim()})`
          : `${appLabel} App`;
      } else if (channel === 'card') {
        const digits = cardNumber.replace(/\D/g, '');
        const network = detectCardNetwork(digits);
        const last4 = digits.slice(-4);
        modeLabel = `${network} •••• ${last4}`;
      } else {
        modeLabel = `Net Banking · ${selectedBank}`;
      }

      const now = Date.now();
      const nowIso = new Date(now).toISOString();

      const completedTxn: OrderRecord = {
        id: orderId,
        trackingNumber: generateTrackingNumber(code),
        customerUserId: isSignedIn && profile.userId.trim() ? profile.userId.trim() : undefined,
        customerEmail: isSignedIn && profile.email.trim() ? profile.email.trim() : undefined,
        paymentNo,
        payerName: payerName.trim(),
        payerPhone: payerPhone.trim() || profile.phone.trim(),
        paidAt: nowIso,
        paymentStatus: 'Paid',
        receiptStatus: 'Generating',
        createdAt: nowIso,
        estimatedDelivery: new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString(),
        orderStatus: 'Pending',
        items: hasBagItems
          ? bagItems.map(({ product, qty }) => ({
              productId: product.id,
              nameEn: product.name.en,
              nameTa: product.name.ta,
              unitEn: product.unit.en,
              unitTa: product.unit.ta,
              qty,
              unitPrice: product.newPrice,
              oldPrice: product.oldPrice,
            }))
          : [
              {
                productId: 'direct-payment',
                nameEn: COPY.en.drawer.directItemLabel,
                nameTa: COPY.ta.drawer.directItemLabel,
                unitEn: 'Online Gateway',
                unitTa: 'ஆன்லைன் கேட்வே',
                qty: 1,
                unitPrice: effectivePayable,
                oldPrice: effectivePayable,
              },
            ],
        originalTotal: hasBagItems ? bagOriginalTotal : effectivePayable,
        payableTotal: effectivePayable,
        savings: hasBagItems ? bagSavings : 0,
        customerName: payerName.trim(),
        customerPhone: payerPhone.trim() || STORE_INFO.phoneDisplay,
        customerAddress: payerAddress.trim() || STORE_INFO.location[lang],
        paymentMode: modeLabel,
        transactionRef: paymentNo,
      };

      window.setTimeout(() => setAuthorizingStep(2), 750);
      window.setTimeout(() => setAuthorizingStep(3), 1500);
      window.setTimeout(() => {
        onPaidRecorded?.(completedTxn);
        setCompletedTxnOrder(completedTxn);
      }, 2200);
    };

    if (channel === 'upi') {
      setErrorMsg(null);
      setAwaitingExternalApp(true);
      const deepLink = buildUpiAppDeepLink(upiApp, {
        amount: effectivePayable,
        txnRef: sessionId,
        note: `${STORE_INFO.brandName} ${sessionId}`,
      });
      triggerUpiDeepLink(deepLink);
      return;
    }

    startTransactionCompletion();
  };

  const handleConfirmExternalAppPaid = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = externalAppUtr.trim();
    const normalized = cleaned.replace(/[\s-]+/g, '');
    if (!/^[A-Za-z0-9]{8,28}$/.test(normalized)) {
      setErrorMsg(t.appUtrError);
      return;
    }

    setErrorMsg(null);
    setAwaitingExternalApp(false);
    setAuthorizingStep(1);

    const code = String(Math.floor(1000 + Math.random() * 9000));
    const orderId = `NO-${code}`;
    const appLabel = t.upiApps[upiApp];
    const modeLabel = upiId.trim() ? `${appLabel} (${upiId.trim()})` : `${appLabel} App`;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    const completedTxn: OrderRecord = {
      id: orderId,
      customerUserId: isSignedIn && profile.userId.trim() ? profile.userId.trim() : undefined,
      customerEmail: isSignedIn && profile.email.trim() ? profile.email.trim() : undefined,
      paymentNo: cleaned,
      payerName: payerName.trim(),
      payerPhone: payerPhone.trim() || profile.phone.trim(),
      paidAt: nowIso,
      paymentStatus: 'Paid',
      receiptStatus: 'Generating',
      createdAt: nowIso,
      estimatedDelivery: new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString(),
      orderStatus: 'Pending',
      items: hasBagItems
        ? bagItems.map(({ product, qty }) => ({
            productId: product.id,
            nameEn: product.name.en,
            nameTa: product.name.ta,
            unitEn: product.unit.en,
            unitTa: product.unit.ta,
            qty,
            unitPrice: product.newPrice,
            oldPrice: product.oldPrice,
          }))
        : [
            {
              productId: 'direct-payment',
              nameEn: COPY.en.drawer.directItemLabel,
              nameTa: COPY.ta.drawer.directItemLabel,
              unitEn: 'Online Gateway',
              unitTa: 'ஆன்லைன் கேட்வே',
              qty: 1,
              unitPrice: effectivePayable,
              oldPrice: effectivePayable,
            },
          ],
      originalTotal: hasBagItems ? bagOriginalTotal : effectivePayable,
      payableTotal: effectivePayable,
      savings: hasBagItems ? bagSavings : 0,
      customerName: payerName.trim(),
      customerPhone: payerPhone.trim() || STORE_INFO.phoneDisplay,
      customerAddress: payerAddress.trim() || STORE_INFO.location[lang],
      paymentMode: modeLabel,
      transactionRef: cleaned,
    };

    window.setTimeout(() => setAuthorizingStep(2), 750);
    window.setTimeout(() => setAuthorizingStep(3), 1500);
    window.setTimeout(() => {
      onPaidRecorded?.(completedTxn);
      setCompletedTxnOrder(completedTxn);
    }, 2200);
  };

  const handleGenerateReceiptAfterTxn = () => {
    if (!completedTxnOrder) return;
    const suffix =
      completedTxnOrder.id.replace(/[^A-Z0-9]/gi, '').slice(-4) ||
      String(Math.floor(1000 + Math.random() * 9000));
    const receiptOrder: OrderRecord = {
      ...completedTxnOrder,
      receiptNo: `RCP-${suffix}`,
      receiptStatus: 'Generated',
      receiptGeneratedAt: new Date().toISOString(),
    };
    onAuthorized(receiptOrder);
  };

  const cardDigits = cardNumber.replace(/\D/g, '');
  const detectedNetwork = cardDigits.length >= 4 ? detectCardNetwork(cardDigits) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-gateway-title"
      onClick={() => {
        if (authorizingStep === 0) onClose();
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#DCE2D4] bg-[#F7F8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gateway Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DCE2D4] bg-[#143D24] px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#C7E0CC]" aria-hidden="true" />
              <p className="text-[11px] font-semibold tracking-wider text-[#C7E0CC] uppercase">
                {STORE_INFO.brandName} · {t.sessionLabel} {sessionId}
              </p>
            </div>
            <h2 id="payment-gateway-title" className="font-display mt-1 text-lg font-semibold">
              {t.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#D7E5DA]">{t.subtitle}</p>
          </div>

          {(authorizingStep === 0 || Boolean(completedTxnOrder) || Boolean(codConfirmedOrder)) && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment gateway"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {codConfirmedOrder ? (
          /* COD Order Confirmed View (Receipt Unlocks After Cash Collected on Delivery) */
          <div className="space-y-4 overflow-y-auto px-6 py-6">
            <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#143D24]">
                    {t.codConfirmedTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                    {t.codConfirmedSubtitle}
                  </p>
                </div>
              </div>

              <dl className="mt-4 divide-y divide-[#EFF2EA] border-t border-[#EFF2EA] text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.receiptOrderId}</dt>
                  <dd className="tabular-nums font-bold text-[#141A15]">#{codConfirmedOrder.id}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.receiptTrackingNo}</dt>
                  <dd className="tabular-nums font-bold text-[#143D24]">
                    {resolveTrackingNumber(codConfirmedOrder)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.receiptPaidVia}</dt>
                  <dd className="font-semibold text-[#141A15]">{codConfirmedOrder.paymentMode}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.codPayableOnDelivery}</dt>
                  <dd className="tabular-nums text-base font-bold text-[#143D24]">
                    Rs {codConfirmedOrder.payableTotal}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3 py-2 text-xs font-medium text-[#143D24]">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{drawerCopy.codReceiptLockedBadge}</span>
              </div>
            </div>

            <OrderSuccessDispatchCard
              order={codConfirmedOrder}
              registeredPhone={
                codConfirmedOrder.customerRegisteredPhone ||
                profile.phone ||
                codConfirmedOrder.customerPhone
              }
              lang={lang}
              onTrackOrder={(ord) => {
                onClose();
                onTrackOrder?.(ord);
              }}
            />

            <a
              href={buildWhatsappCodOrderUrl(codConfirmedOrder)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.codSendWhatsappBtn}</span>
            </a>

            {onViewHistory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewHistory();
                }}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-white px-4 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
              >
                {t.codDoneBtn}
              </button>
            )}
          </div>
        ) : completedTxnOrder ? (
          /* Post-Transaction Completed Screen -> Order Success Dispatch & Official Receipt */
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
            <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#143D24]">
                    {t.txnCompletedTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                    {t.txnCompletedSubtitle}
                  </p>
                </div>
              </div>

              <dl className="mt-4 divide-y divide-[#EFF2EA] border-t border-[#EFF2EA] text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.receiptTrackingNo}</dt>
                  <dd className="tabular-nums font-bold text-[#143D24]">
                    {resolveTrackingNumber(completedTxnOrder)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{t.txnIdLabel}</dt>
                  <dd className="tabular-nums font-bold text-[#141A15]">
                    {completedTxnOrder.paymentNo}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{t.payerNameLabel}</dt>
                  <dd className="font-semibold text-[#141A15]">{completedTxnOrder.payerName}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.receiptPaidVia}</dt>
                  <dd className="font-semibold text-[#141A15]">
                    {completedTxnOrder.paymentMode}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5B685C]">{drawerCopy.receiptAmountPaid}</dt>
                  <dd className="tabular-nums text-base font-bold text-[#143D24]">
                    Rs {completedTxnOrder.payableTotal}
                  </dd>
                </div>
              </dl>
            </div>

            <OrderSuccessDispatchCard
              order={completedTxnOrder}
              registeredPhone={
                completedTxnOrder.customerRegisteredPhone ||
                profile.phone ||
                completedTxnOrder.customerPhone
              }
              lang={lang}
              onTrackOrder={(ord) => {
                onClose();
                onTrackOrder?.(ord);
              }}
            />

            <button
              type="button"
              onClick={handleGenerateReceiptAfterTxn}
              className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
            >
              <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.generateReceiptAfterTxnBtn}</span>
            </button>
          </div>
        ) : awaitingExternalApp ? (
          /* Hand-off to Google Pay / PhonePe / Paytm / Other UPI App */
          <form
            onSubmit={handleConfirmExternalAppPaid}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#143D24]">
                      {t.awaitingAppTitle} {t.upiApps[upiApp]}
                    </p>
                    <p className="tabular-nums mt-0.5 font-display text-2xl font-bold text-[#143D24]">
                      Rs {effectivePayable}
                    </p>
                  </div>
                  <Smartphone className="h-6 w-6 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#4E5B50]">
                  {t.awaitingAppHint}
                </p>

                <a
                  href={buildUpiAppDeepLink(upiApp, {
                    amount: effectivePayable,
                    txnRef: sessionId,
                    note: `${STORE_INFO.brandName} ${sessionId}`,
                  })}
                  className="mt-3.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {upiApp === 'gpay'
                      ? t.openGpayAppBtn
                      : upiApp === 'phonepe'
                        ? t.openPhonepeAppBtn
                        : upiApp === 'paytm'
                          ? t.openPaytmAppBtn
                          : t.openOtherUpiAppBtn}
                  </span>
                </a>

                <div className="mt-3 border-t border-[#EFF2EA] pt-3">
                  <p className="text-[11px] font-medium text-[#5B685C]">{t.switchAppLabel}</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {(['gpay', 'phonepe', 'paytm', 'bhim'] as const).map((appKey) => (
                      <a
                        key={appKey}
                        href={buildUpiAppDeepLink(appKey, {
                          amount: effectivePayable,
                          txnRef: sessionId,
                          note: `${STORE_INFO.brandName} ${sessionId}`,
                        })}
                        onClick={() => setUpiApp(appKey)}
                        className={`inline-flex min-h-[34px] items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          upiApp === appKey
                            ? 'border-[#1A4D2E] bg-[#EFF2EA] text-[#143D24]'
                            : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#4E5B50] hover:border-[#1A4D2E] hover:text-[#141A15]'
                        }`}
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{t.upiApps[appKey]}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Scannable Live QR & Pay-to Details */}
              <div className="flex flex-col items-center gap-3 rounded-xl border border-[#DCE2D4] bg-white p-4 sm:flex-row">
                {(savedQr || liveQrUrl) && (
                  <img
                    src={savedQr || liveQrUrl || ''}
                    alt="UPI Payment QR Code"
                    referrerPolicy="no-referrer"
                    className="h-28 w-28 shrink-0 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] object-contain p-1"
                  />
                )}
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <p className="text-xs font-semibold text-[#141A15]">{t.liveQrLabel}</p>
                  <p className="tabular-nums mt-1 text-sm font-bold text-[#143D24]">
                    {STORE_INFO.phoneDisplay} · {STORE_INFO.ownerName}
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs text-[#5B685C]">{STORE_INFO.upiId}</p>
                </div>
              </div>

              {/* Post-Payment UTR Entry */}
              <div className="space-y-3 rounded-xl border border-[#DCE2D4] bg-white p-4">
                <div>
                  <label
                    htmlFor="gw-app-utr"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.appUtrLabel}
                  </label>
                  <input
                    id="gw-app-utr"
                    type="text"
                    required
                    value={externalAppUtr}
                    onChange={(e) => {
                      setExternalAppUtr(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder={t.appUtrPlaceholder}
                    className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                    {errorMsg}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAwaitingExternalApp(false);
                    setErrorMsg(null);
                  }}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-xs font-semibold text-[#4E5B50] transition-colors hover:text-[#141A15]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.backToMethodsBtn}</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.verifyCompleteTxnBtn}</span>
                </button>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-[#5B685C]">{t.secureFooterNote}</p>
            </div>
          </form>
        ) : authorizingStep > 0 ? (
          /* Gateway Authorization Processing View */
          <div className="space-y-5 px-6 py-8">
            <div className="rounded-xl border border-[#DCE2D4] bg-white p-6 text-center">
              <Lock className="mx-auto h-9 w-9 text-[#1A4D2E]" aria-hidden="true" />
              <h3 className="font-display mt-3 text-lg font-semibold text-[#141A15]">
                {t.authorizingTitle}
              </h3>
              <p className="tabular-nums mt-1 text-2xl font-bold text-[#143D24]">
                Rs {effectivePayable}
              </p>

              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={3}
                aria-valuenow={authorizingStep}
                aria-label={t.authorizingTitle}
                className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#EFF2EA]"
              >
                <div
                  className={`h-full rounded-full bg-[#1A4D2E] transition-all duration-300 ${
                    authorizingStep === 1
                      ? 'w-1/3'
                      : authorizingStep === 2
                        ? 'w-2/3'
                        : 'w-full'
                  }`}
                />
              </div>

              <ul className="mt-5 space-y-2.5 text-left text-xs">
                <li className="flex items-center gap-2 font-semibold text-[#143D24]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.authorizingStep1}</span>
                </li>
                <li
                  className={`flex items-center gap-2 ${
                    authorizingStep >= 2 ? 'font-semibold text-[#143D24]' : 'text-[#5B685C]'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      authorizingStep >= 2 ? 'text-[#1A4D2E]' : 'text-[#B7C3AC]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{t.authorizingStep2}</span>
                </li>
                <li
                  className={`flex items-center gap-2 ${
                    authorizingStep >= 3 ? 'font-semibold text-[#143D24]' : 'text-[#5B685C]'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      authorizingStep >= 3 ? 'text-[#1A4D2E]' : 'text-[#B7C3AC]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{t.authorizingStep3}</span>
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGatewaySubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {/* Payable Summary / Direct Amount */}
              <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
                {hasBagItems ? (
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#5B685C]">{t.amountLabel}</p>
                        <p className="mt-0.5 text-xs text-[#465347]">
                          {bagItems.length} {bagItems.length === 1 ? 'item' : 'items'}
                          {(storeOffers?.offersCancelled
                            ? storeOffers.checkoutOfferSummary?.[lang]?.trim()
                            : storeOffers?.checkoutOfferSummary?.[lang]?.trim() ||
                              drawerCopy.receiptOfferValue)
                            ? ` · ${
                                storeOffers?.offersCancelled
                                  ? storeOffers.checkoutOfferSummary?.[lang]?.trim()
                                  : storeOffers?.checkoutOfferSummary?.[lang]?.trim() ||
                                    drawerCopy.receiptOfferValue
                              }`
                            : ''}
                        </p>
                      </div>
                      <p className="tabular-nums font-display text-2xl font-bold text-[#143D24]">
                        Rs {bagPayableTotal}
                      </p>
                    </div>
                    <ul className="mt-3 divide-y divide-[#EFF2EA] border-t border-[#EFF2EA] pt-2 text-xs">
                      {bagItems.map(({ product, qty }) => (
                        <li
                          key={product.id}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <span className="truncate font-medium text-[#141A15]">
                            {product.name[lang]} × {qty}
                          </span>
                          <span className="tabular-nums shrink-0 font-semibold text-[#143D24]">
                            Rs {product.newPrice * qty}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="gw-custom-amount"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.customAmountLabel}
                    </label>
                    <input
                      id="gw-custom-amount"
                      type="number"
                      min={1}
                      required
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder={t.customAmountPlaceholder}
                      className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-base font-bold text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Channel Selector: UPI Apps | Card | Net Banking | COD */}
              <div
                role="tablist"
                aria-label="Payment gateway channels"
                className="grid grid-cols-2 gap-1 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-1 sm:grid-cols-4"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'upi'}
                  onClick={() => {
                    setChannel('upi');
                    setErrorMsg(null);
                  }}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                    channel === 'upi'
                      ? 'bg-white text-[#143D24] shadow-xs'
                      : 'text-[#4E5B50] hover:text-[#141A15]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.channels.upi}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'card'}
                  onClick={() => {
                    setChannel('card');
                    setErrorMsg(null);
                  }}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                    channel === 'card'
                      ? 'bg-white text-[#143D24] shadow-xs'
                      : 'text-[#4E5B50] hover:text-[#141A15]'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.channels.card}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'netbanking'}
                  onClick={() => {
                    setChannel('netbanking');
                    setErrorMsg(null);
                  }}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                    channel === 'netbanking'
                      ? 'bg-white text-[#143D24] shadow-xs'
                      : 'text-[#4E5B50] hover:text-[#141A15]'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.channels.netbanking}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'cod'}
                  onClick={() => {
                    setChannel('cod');
                    setErrorMsg(null);
                  }}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                    channel === 'cod'
                      ? 'bg-white text-[#143D24] shadow-xs'
                      : 'text-[#4E5B50] hover:text-[#141A15]'
                  }`}
                >
                  <Banknote className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.channels.cod}</span>
                </button>
              </div>

              {/* Channel Details */}
              {channel === 'upi' && (
                <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <p className="text-xs font-semibold text-[#465347]">{t.upiAppLabel}</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(['gpay', 'phonepe', 'paytm', 'bhim'] as const).map((appKey) => (
                      <button
                        key={appKey}
                        type="button"
                        onClick={() => setUpiApp(appKey)}
                        className={`min-h-[36px] cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          upiApp === appKey
                            ? 'border-[#1A4D2E] bg-[#EFF2EA] text-[#143D24]'
                            : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#5B685C] hover:text-[#141A15]'
                        }`}
                      >
                        {t.upiApps[appKey]}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[#EFF2EA] bg-[#F7F8F4] px-3.5 py-2.5">
                    <div>
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.storePayToLabel} · {STORE_INFO.ownerName}
                      </p>
                      <p className="tabular-nums text-sm font-bold text-[#141A15]">
                        {STORE_INFO.phoneDisplay}
                      </p>
                      <p className="tabular-nums text-[11px] text-[#5B685C]">
                        {STORE_INFO.upiId}
                      </p>
                    </div>
                    {savedQr || liveQrUrl ? (
                      <img
                        src={savedQr || liveQrUrl || ''}
                        alt="Store UPI QR"
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 rounded border border-[#DCE2D4] bg-white object-contain p-0.5"
                      />
                    ) : (
                      <QrCode className="h-6 w-6 text-[#1A4D2E]" aria-hidden="true" />
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="gw-upi-id"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.upiIdLabel}
                    </label>
                    <input
                      id="gw-upi-id"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder={t.upiIdPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {channel === 'card' && (
                <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="gw-card-number"
                        className="block text-xs font-semibold text-[#465347]"
                      >
                        {t.cardNumberLabel}
                      </label>
                      {detectedNetwork && (
                        <span className="text-[11px] font-semibold text-[#143D24]">
                          {detectedNetwork}
                        </span>
                      )}
                    </div>
                    <input
                      id="gw-card-number"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder={t.cardNumberPlaceholder}
                      className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm font-medium text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="gw-card-expiry"
                        className="block text-xs font-semibold text-[#465347]"
                      >
                        {t.cardExpiryLabel}
                      </label>
                      <input
                        id="gw-card-expiry"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                        placeholder={t.cardExpiryPlaceholder}
                        className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="gw-card-cvv"
                        className="block text-xs font-semibold text-[#465347]"
                      >
                        {t.cardCvvLabel}
                      </label>
                      <input
                        id="gw-card-cvv"
                        type="password"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder={t.cardCvvPlaceholder}
                        className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {channel === 'netbanking' && (
                <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <p className="text-xs font-semibold text-[#465347]">{t.bankSelectLabel}</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {t.banks.map((bankName) => (
                      <button
                        key={bankName}
                        type="button"
                        onClick={() => setSelectedBank(bankName)}
                        className={`min-h-[36px] cursor-pointer truncate rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          selectedBank === bankName
                            ? 'border-[#1A4D2E] bg-[#EFF2EA] text-[#143D24]'
                            : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#5B685C] hover:text-[#141A15]'
                        }`}
                      >
                        {bankName}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-lg border border-[#EFF2EA] bg-[#F7F8F4] px-3.5 py-2.5 text-xs text-[#465347]">
                    <p className="font-semibold text-[#141A15]">
                      {STORE_INFO.bank.name} · {STORE_INFO.bank.accountName}
                    </p>
                    <p className="tabular-nums mt-0.5 text-[#5B685C]">
                      A/C {STORE_INFO.bank.accountNo} · IFSC {STORE_INFO.bank.ifsc}
                    </p>
                  </div>
                </div>
              )}

              {channel === 'cod' && (
                <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-4">
                  <div className="flex items-start gap-3">
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#143D24]">{t.codTitle}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                        {t.codDescription}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Payer & Receipt Contact Details */}
              <div className="space-y-3 rounded-xl border border-[#DCE2D4] bg-white p-4">
                <div>
                  <label
                    htmlFor="gw-payer-name"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.payerNameLabel}
                  </label>
                  <input
                    id="gw-payer-name"
                    type="text"
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder={t.payerNamePlaceholder}
                    className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gw-payer-phone"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.payerPhoneLabel}
                  </label>
                  <input
                    id="gw-payer-phone"
                    type="tel"
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    placeholder={t.payerPhonePlaceholder}
                    className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gw-payer-address"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.payerAddressLabel}
                  </label>
                  <input
                    id="gw-payer-address"
                    type="text"
                    value={payerAddress}
                    onChange={(e) => setPayerAddress(e.target.value)}
                    placeholder={t.payerAddressPlaceholder}
                    className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                    {errorMsg}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-2.5 text-xs font-semibold text-[#4E5B50] transition-colors hover:text-[#141A15]"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  {channel === 'upi' ? (
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : channel === 'cod' ? (
                    <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="tabular-nums">
                    {channel === 'upi'
                      ? `${t.proceedToAppBtn} · ${t.upiApps[upiApp]}`
                      : channel === 'cod'
                        ? t.codConfirmBtn
                        : t.paySecurelyBtn}
                    {effectivePayable > 0 ? ` · Rs ${effectivePayable}` : ''}
                  </span>
                </button>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-[#5B685C]">{t.secureFooterNote}</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
