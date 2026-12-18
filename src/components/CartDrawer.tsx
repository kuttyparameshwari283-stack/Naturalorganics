import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Landmark,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Receipt,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  COPY,
  GatewayChannel,
  Language,
  OrderRecord,
  OtherPaymentApp,
  PRODUCTS,
  PaymentAppMode,
  Product,
  STORE_INFO,
  StoreOfferDetails,
  UpiAppId,
  UserProfile,
} from '../data/store';
import {
  ShareReceiptImageResult,
  buildFormattedReceiptText,
  buildWhatsappCodOrderUrl,
  downloadReceiptPng,
  generateTrackingNumber,
  resolveTrackingNumber,
  shareReceiptImageToWhatsapp,
} from '../utils/receipt';
import {
  buildStandardUpiUrl,
  buildUpiAppDeepLink,
  generateUpiQrDataUrl,
} from '../utils/upi';
import { PaymentReceiptCard } from './PaymentReceiptCard';
import { OrderSuccessDispatchCard } from './OrderSuccessDispatchCard';

interface CartDrawerProps {
  open: boolean;
  lang: Language;
  products?: Product[];
  storeOffers?: StoreOfferDetails;
  bag: Record<string, number>;
  startInPaymentMode?: boolean;
  initialPaymentMode?: PaymentAppMode;
  initialOtherPaymentType?: OtherPaymentApp;
  externalReceiptOrder?: OrderRecord | null;
  isSignedIn: boolean;
  profile: UserProfile;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onClearBag: () => void;
  onOpenSettings: () => void;
  onOpenOrderHistory: () => void;
  onRecordOrder: (order: OrderRecord) => void;
  onMarkReceiptGenerated: (orderId: string) => void;
  onConsumeExternalReceipt?: () => void;
  onOpenGateway?: (prefill: {
    name: string;
    phone: string;
    address: string;
    channel: GatewayChannel;
    upiApp?: 'gpay' | 'phonepe' | 'paytm' | 'bhim';
  }) => void;
  onTrackOrder?: (order: OrderRecord) => void;
  onRequireLogin?: () => void;
}

const QR_STORAGE_KEY = 'natural_organics_gpay_qr';

export function CartDrawer({
  open,
  lang,
  products = PRODUCTS,
  storeOffers,
  bag,
  startInPaymentMode = false,
  initialPaymentMode = 'gpay',
  initialOtherPaymentType = 'paytm',
  externalReceiptOrder = null,
  isSignedIn,
  profile,
  onClose,
  onUpdateQty,
  onClearBag,
  onOpenSettings,
  onOpenOrderHistory,
  onRecordOrder,
  onMarkReceiptGenerated,
  onConsumeExternalReceipt,
  onOpenGateway,
  onTrackOrder,
  onRequireLogin,
}: CartDrawerProps) {
  const t = COPY[lang].drawer;
  const pCopy = COPY[lang].payment;

  const [step, setStep] = useState<'order' | 'payment' | 'receipt'>('order');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentAppMode>(initialPaymentMode);
  const [otherPaymentType, setOtherPaymentType] = useState<OtherPaymentApp>(
    initialOtherPaymentType
  );
  const [customPaymentName, setCustomPaymentName] = useState('');
  const [payerName, setPayerName] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [directAmount, setDirectAmount] = useState('');
  const [directAddress, setDirectAddress] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentConfirmedChecked, setPaymentConfirmedChecked] = useState(false);
  const [txnVerifyingStep, setTxnVerifyingStep] = useState<0 | 1 | 2 | 3>(0);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [payerError, setPayerError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [receiptCountdown, setReceiptCountdown] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedQr, setSavedQr] = useState<string | null>(null);
  const [liveQrUrl, setLiveQrUrl] = useState<string | null>(null);
  const [sharingWhatsappImage, setSharingWhatsappImage] = useState(false);
  const [whatsappImageStatus, setWhatsappImageStatus] = useState<Exclude<
    ShareReceiptImageResult,
    'cancelled'
  > | null>(null);

  const formattedProfileAddress = [profile.address, profile.city, profile.pincode]
    .filter((part) => part.trim().length > 0)
    .join(', ');

  useEffect(() => {
    if (open && isSignedIn && profile.autoFillCheckout) {
      setCustomerName((prev) => prev || profile.name);
      setCustomerPhone((prev) => prev || profile.phone);
      setCustomerAddress((prev) => prev || formattedProfileAddress);
    }
  }, [
    open,
    isSignedIn,
    profile.autoFillCheckout,
    profile.name,
    profile.phone,
    formattedProfileAddress,
  ]);

  useEffect(() => {
    if (open) {
      setPaymentMethod(initialPaymentMode);
      setOtherPaymentType(initialOtherPaymentType);
    }
  }, [open, initialPaymentMode, initialOtherPaymentType]);

  useEffect(() => {
    if (open && externalReceiptOrder) {
      setConfirmedOrder(externalReceiptOrder);
      setReceiptCountdown(5);
      setStep('receipt');
      onConsumeExternalReceipt?.();
    }
  }, [open, externalReceiptOrder, onConsumeExternalReceipt]);

  useEffect(() => {
    if (open) {
      if (externalReceiptOrder || confirmedOrder) return;

      try {
        const storedQr = window.localStorage.getItem(QR_STORAGE_KEY);
        setSavedQr(storedQr);
      } catch {
        setSavedQr(null);
      }

      const hasBagItems = Object.values(bag).some((count) => count > 0);
      if (startInPaymentMode) {
        if (!hasBagItems) {
          setStep('payment');
          if (isSignedIn && profile.name) {
            setPayerName((prev) => prev || profile.name);
            setPayerPhone((prev) => prev || profile.phone);
            setDirectAddress((prev) => prev || formattedProfileAddress);
          }
        } else if (
          (customerName.trim() || (isSignedIn && profile.autoFillCheckout && profile.name)) &&
          (customerPhone.trim() || (isSignedIn && profile.autoFillCheckout && profile.phone)) &&
          (customerAddress.trim() ||
            (isSignedIn && profile.autoFillCheckout && formattedProfileAddress))
        ) {
          setPayerName((prev) => prev || customerName.trim() || profile.name);
          setPayerPhone((prev) => prev || customerPhone.trim() || profile.phone);
          setStep('payment');
        }
      }
    } else {
      setStep('order');
      setDeliveryError(null);
      setPayerError(null);
      setConfirmedOrder(null);
      setPayerName('');
      setPayerPhone('');
      setDirectAmount('');
      setDirectAddress('');
      setTransactionRef('');
      setPaymentConfirmedChecked(false);
      setTxnVerifyingStep(0);
      setCustomPaymentName('');
      setPaymentMethod('gpay');
      setOtherPaymentType('paytm');
      setReceiptCountdown(0);
      setSharingWhatsappImage(false);
      setWhatsappImageStatus(null);
    }
  }, [
    open,
    startInPaymentMode,
    externalReceiptOrder,
    bag,
    isSignedIn,
    profile.autoFillCheckout,
    profile.name,
    profile.phone,
    formattedProfileAddress,
    customerName,
    customerPhone,
    customerAddress,
  ]);

  useEffect(() => {
    if (
      !open ||
      step !== 'receipt' ||
      !confirmedOrder ||
      confirmedOrder.receiptStatus !== 'Generating'
    ) {
      return;
    }

    if (receiptCountdown <= 0) {
      const completedOrder: OrderRecord = {
        ...confirmedOrder,
        receiptStatus: 'Generated',
        receiptGeneratedAt: new Date().toISOString(),
      };
      setConfirmedOrder(completedOrder);
      onMarkReceiptGenerated(confirmedOrder.id);
      return;
    }

    const timer = window.setTimeout(() => {
      setReceiptCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [open, step, confirmedOrder, receiptCountdown, onMarkReceiptGenerated]);

  useEffect(() => {
    if (!open || step !== 'payment') return;
    let active = true;
    const bagPayable = products.reduce(
      (sum, product) => sum + product.newPrice * (bag[product.id] ?? 0),
      0
    );
    const parsedDirect = Math.round(Number(directAmount));
    const qrAmount =
      bagPayable > 0
        ? bagPayable
        : Number.isFinite(parsedDirect) && parsedDirect > 0
          ? parsedDirect
          : undefined;
    const upiUrl = buildStandardUpiUrl({
      amount: qrAmount,
      note: `${STORE_INFO.brandName} Order`,
    });
    generateUpiQrDataUrl(upiUrl).then((dataUrl) => {
      if (active) setLiveQrUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [open, step, bag, directAmount, products]);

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

  const items = products.filter((p) => (bag[p.id] ?? 0) > 0).map((product) => ({
    product,
    qty: bag[product.id] ?? 0,
  }));

  const originalTotal = items.reduce(
    (sum, item) => sum + item.product.oldPrice * item.qty,
    0
  );
  const payableTotal = items.reduce(
    (sum, item) => sum + item.product.newPrice * item.qty,
    0
  );
  const totalSavings = originalTotal - payableTotal;

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const goToPaymentStep = () => {
    if (!isSignedIn && onRequireLogin) {
      onRequireLogin();
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setDeliveryError(t.deliveryRequiredError);
      setStep('order');
      return;
    }
    setDeliveryError(null);
    setPayerError(null);
    setPayerName((prev) => prev.trim() || customerName.trim());
    setPayerPhone((prev) => prev.trim() || customerPhone.trim());
    setStep('payment');
  };

  const handleNextToPayment = (e: FormEvent) => {
    e.preventDefault();
    goToPaymentStep();
  };

  const isDirectPayment = items.length === 0 && startInPaymentMode;

  const handleMarkPaidAndShowReceipt = () => {
    if (!isSignedIn && onRequireLogin) {
      onRequireLogin();
      return;
    }
    if (txnVerifyingStep > 0) return;
    if (items.length === 0 && !isDirectPayment) return;

    const parsedDirectAmount = Math.round(Number(directAmount));
    if (isDirectPayment && (!Number.isFinite(parsedDirectAmount) || parsedDirectAmount <= 0)) {
      setPayerError(t.amountPayedError);
      return;
    }

    if (!payerName.trim()) {
      setPayerError(t.payerRequiredError);
      return;
    }

    const cleanedRef = transactionRef.trim();
    const normalizedRef = cleanedRef.replace(/[\s-]+/g, '');
    if (!/^[A-Za-z0-9]{8,28}$/.test(normalizedRef)) {
      setPayerError(t.paymentRefRequiredError);
      return;
    }

    if (!paymentConfirmedChecked) {
      setPayerError(t.paymentConfirmRequiredError);
      return;
    }
    setPayerError(null);
    setTxnVerifyingStep(1);

    const code = String(Math.floor(1000 + Math.random() * 9000));
    const orderId = `NO-${code}`;
    const receiptNo = `RCP-${code}`;
    const paymentNo = cleanedRef;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    let methodLabel: string = t.paymentMethods[paymentMethod];
    if (paymentMethod === 'others') {
      methodLabel =
        otherPaymentType === 'custom'
          ? customPaymentName.trim() || t.otherMethods.custom
          : t.otherMethods[otherPaymentType];
    }

    const effectivePayable = isDirectPayment ? parsedDirectAmount : payableTotal;
    const effectiveOriginal = isDirectPayment ? parsedDirectAmount : originalTotal;
    const effectiveSavings = isDirectPayment ? 0 : totalSavings;
    const effectiveItems = isDirectPayment
      ? [
          {
            productId: 'direct-payment',
            nameEn: COPY.en.drawer.directItemLabel,
            nameTa: COPY.ta.drawer.directItemLabel,
            unitEn: 'Online Payment',
            unitTa: 'ஆன்லைன் கட்டணம்',
            qty: 1,
            unitPrice: parsedDirectAmount,
            oldPrice: parsedDirectAmount,
          },
        ]
      : items.map(({ product, qty }) => ({
          productId: product.id,
          nameEn: product.name.en,
          nameTa: product.name.ta,
          unitEn: product.unit.en,
          unitTa: product.unit.ta,
          qty,
          unitPrice: product.newPrice,
          oldPrice: product.oldPrice,
        }));

    window.setTimeout(() => setTxnVerifyingStep(2), 550);
    window.setTimeout(() => setTxnVerifyingStep(3), 1150);
    window.setTimeout(() => {
      const completedTimeIso = new Date().toISOString();
      const record: OrderRecord = {
        id: orderId,
        trackingNumber: generateTrackingNumber(code),
        customerUserId: isSignedIn && profile.userId.trim() ? profile.userId.trim() : undefined,
        customerEmail: isSignedIn && profile.email.trim() ? profile.email.trim() : undefined,
        receiptNo,
        paymentNo,
        payerName: payerName.trim(),
        payerPhone: payerPhone.trim() || customerPhone.trim() || profile.phone.trim(),
        paidAt: completedTimeIso,
        paymentStatus: 'Paid',
        receiptStatus: 'Generating',
        createdAt: nowIso,
        estimatedDelivery: new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString(),
        orderStatus: 'Pending',
        items: effectiveItems,
        originalTotal: effectiveOriginal,
        payableTotal: effectivePayable,
        savings: effectiveSavings,
        customerName: customerName.trim() || payerName.trim(),
        customerPhone: customerPhone.trim() || payerPhone.trim() || STORE_INFO.phoneDisplay,
        customerAddress:
          customerAddress.trim() || directAddress.trim() || STORE_INFO.location[lang],
        paymentMode: methodLabel,
        transactionRef: paymentNo,
      };

      setTxnVerifyingStep(0);
      onRecordOrder(record);
      setConfirmedOrder(record);
      setReceiptCountdown(5);
      setStep('receipt');
    }, 1700);
  };

  const handleConfirmCodOrder = () => {
    if (txnVerifyingStep > 0) return;
    if (items.length === 0 && !isDirectPayment) return;

    const parsedDirectAmount = Math.round(Number(directAmount));
    if (isDirectPayment && (!Number.isFinite(parsedDirectAmount) || parsedDirectAmount <= 0)) {
      setPayerError(t.amountPayedError);
      return;
    }

    const effectiveName = (customerName.trim() || payerName.trim()).trim();
    const effectivePhone = (customerPhone.trim() || payerPhone.trim()).trim();
    const effectiveAddress = (customerAddress.trim() || directAddress.trim()).trim();

    if (!effectiveName || !effectivePhone || !effectiveAddress) {
      setPayerError(t.deliveryRequiredError);
      return;
    }

    setPayerError(null);
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const orderId = `NO-${code}`;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    const effectivePayable = isDirectPayment ? parsedDirectAmount : payableTotal;
    const effectiveOriginal = isDirectPayment ? parsedDirectAmount : originalTotal;
    const effectiveSavings = isDirectPayment ? 0 : totalSavings;
    const effectiveItems = isDirectPayment
      ? [
          {
            productId: 'direct-cod-order',
            nameEn: COPY.en.drawer.directItemLabel,
            nameTa: COPY.ta.drawer.directItemLabel,
            unitEn: 'Cash on Delivery',
            unitTa: 'நேரில் பணம் (COD)',
            qty: 1,
            unitPrice: parsedDirectAmount,
            oldPrice: parsedDirectAmount,
          },
        ]
      : items.map(({ product, qty }) => ({
          productId: product.id,
          nameEn: product.name.en,
          nameTa: product.name.ta,
          unitEn: product.unit.en,
          unitTa: product.unit.ta,
          qty,
          unitPrice: product.newPrice,
          oldPrice: product.oldPrice,
        }));

    const codRecord: OrderRecord = {
      id: orderId,
      trackingNumber: generateTrackingNumber(code),
      customerUserId: isSignedIn && profile.userId.trim() ? profile.userId.trim() : undefined,
      customerEmail: isSignedIn && profile.email.trim() ? profile.email.trim() : undefined,
      paymentNo: `COD-${code}`,
      payerName: effectiveName,
      payerPhone: effectivePhone,
      paymentStatus: 'Pending',
      createdAt: nowIso,
      estimatedDelivery: new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString(),
      orderStatus: 'Pending',
      items: effectiveItems,
      originalTotal: effectiveOriginal,
      payableTotal: effectivePayable,
      savings: effectiveSavings,
      customerName: effectiveName,
      customerPhone: effectivePhone,
      customerAddress: effectiveAddress,
      paymentMode: 'Cash on Delivery (COD)',
      transactionRef: 'COD-PENDING',
    };

    onRecordOrder(codRecord);
    setConfirmedOrder(codRecord);
    setStep('receipt');
  };

  const handleGenerateReceiptNow = () => {
    if (!confirmedOrder) return;
    setReceiptCountdown(0);
    setConfirmedOrder({
      ...confirmedOrder,
      receiptStatus: 'Generated',
      receiptGeneratedAt: new Date().toISOString(),
    });
    onMarkReceiptGenerated(confirmedOrder.id);
  };

  const handleSendReceiptImage = async () => {
    if (!confirmedOrder || sharingWhatsappImage) return;
    setSharingWhatsappImage(true);
    try {
      const result = await shareReceiptImageToWhatsapp(confirmedOrder, lang);
      if (result !== 'cancelled') {
        setWhatsappImageStatus(result);
      }
    } finally {
      setSharingWhatsappImage(false);
    }
  };

  const handleDoneAndClear = () => {
    onClearBag();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-bag-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#F7F8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#DCE2D4] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'receipt' || isDirectPayment ? (
              <Receipt className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
            ) : (
              <ShoppingBag className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
            )}
            <h2 id="order-bag-title" className="font-display text-lg font-semibold text-[#141A15]">
              {step === 'receipt' || isDirectPayment ? t.receiptTitle : t.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#4E5B50] transition-colors hover:bg-[#EFF2EA] hover:text-[#141A15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 3-Step Checkout Progress Bar */}
        {(items.length > 0 || isDirectPayment || confirmedOrder) && (
          <div className="grid grid-cols-3 border-b border-[#DCE2D4] bg-white text-xs font-semibold">
            <button
              type="button"
              disabled={step === 'receipt' || isDirectPayment || txnVerifyingStep > 0}
              onClick={() => setStep('order')}
              className={`min-h-[40px] cursor-pointer border-b-2 px-2 py-2 whitespace-nowrap transition-colors disabled:cursor-default ${
                step === 'order' && !isDirectPayment
                  ? 'border-[#1A4D2E] text-[#143D24]'
                  : 'border-transparent text-[#5B685C] hover:text-[#141A15] disabled:text-[#8E9B8F]'
              }`}
            >
              {t.step1Label}
            </button>
            <button
              type="button"
              disabled={step === 'receipt' || txnVerifyingStep > 0}
              onClick={goToPaymentStep}
              className={`min-h-[40px] cursor-pointer border-b-2 px-2 py-2 whitespace-nowrap transition-colors disabled:cursor-default ${
                step === 'payment'
                  ? 'border-[#1A4D2E] text-[#143D24]'
                  : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
              }`}
            >
              {t.step2Label}
            </button>
            <div
              className={`flex min-h-[40px] items-center justify-center border-b-2 px-2 py-2 whitespace-nowrap ${
                step === 'receipt'
                  ? 'border-[#1A4D2E] text-[#143D24]'
                  : 'border-transparent text-[#8E9B8F]'
              }`}
            >
              {t.step3Label}
            </div>
          </div>
        )}

        {step === 'receipt' && confirmedOrder ? (
          (confirmedOrder.paymentStatus ?? 'Paid') !== 'Paid' ? (
            /* Step 3 COD: Order Confirmed -> Receipt Unlocks After Cash Collected on Delivery */
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#1A4D2E]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-base font-bold text-[#143D24]">
                        {t.codOrderConfirmedTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                        {t.codOrderConfirmedBody}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 divide-y divide-[#EFF2EA] border-t border-[#EFF2EA] text-xs">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#5B685C]">{t.receiptOrderId}</dt>
                      <dd className="tabular-nums font-bold text-[#141A15]">
                        #{confirmedOrder.id}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#5B685C]">{t.receiptTrackingNo}</dt>
                      <dd className="tabular-nums font-bold text-[#143D24]">
                        {resolveTrackingNumber(confirmedOrder)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#5B685C]">{t.receiptPaidVia}</dt>
                      <dd className="font-semibold text-[#141A15]">
                        {confirmedOrder.paymentMode}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#5B685C]">{t.codPayableOnDelivery}</dt>
                      <dd className="tabular-nums text-base font-bold text-[#143D24]">
                        Rs {confirmedOrder.payableTotal}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3 py-2 text-xs font-medium text-[#143D24]">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.codReceiptLockedBadge}</span>
                  </div>
                </div>

                <OrderSuccessDispatchCard
                  order={confirmedOrder}
                  registeredPhone={
                    confirmedOrder.customerRegisteredPhone ||
                    profile.phone ||
                    confirmedOrder.customerPhone
                  }
                  lang={lang}
                  onTrackOrder={(ord) => {
                    onClearBag();
                    onClose();
                    onTrackOrder?.(ord);
                  }}
                />

                <div className="rounded-xl border border-[#DCE2D4] bg-white p-4 text-xs">
                  <p className="font-semibold text-[#5B685C]">{t.receiptDeliveryTo}</p>
                  <p className="mt-1 font-semibold text-[#141A15]">
                    {confirmedOrder.customerName} ·{' '}
                    <span className="tabular-nums">{confirmedOrder.customerPhone}</span>
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#465347]">
                    {confirmedOrder.customerAddress}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
                <div className="flex flex-col gap-2">
                  <a
                    href={buildWhatsappCodOrderUrl(confirmedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.codWhatsappOrderBtn}</span>
                  </a>

                  <div className="mt-1 flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearBag();
                        onClose();
                        onOpenOrderHistory();
                      }}
                      className="cursor-pointer text-xs font-semibold text-[#1A4D2E] hover:underline"
                    >
                      {t.viewOrderHistory}
                    </button>

                    <button
                      type="button"
                      onClick={handleDoneAndClear}
                      className="cursor-pointer text-xs font-medium text-[#5B685C] hover:text-[#141A15] hover:underline"
                    >
                      {t.doneClearBagBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : confirmedOrder.receiptStatus === 'Generating' ? (
            /* Step 3A: Amount Payment Successfully Completed -> Generating Receipt */
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#1A4D2E]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-base font-bold text-[#143D24]">
                        {t.paymentCompletedTitle}
                      </p>
                      <p className="tabular-nums mt-1 text-xl font-bold text-[#141A15]">
                        Rs {confirmedOrder.payableTotal}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 divide-y divide-[#EFF2EA] border-t border-[#EFF2EA] text-xs">
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[#5B685C]">{t.receiptTrackingNo}</dt>
                      <dd className="tabular-nums font-bold text-[#143D24]">
                        {resolveTrackingNumber(confirmedOrder)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[#5B685C]">{t.receiptPaymentNoLabel}</dt>
                      <dd className="tabular-nums font-bold text-[#141A15]">
                        {confirmedOrder.paymentNo}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[#5B685C]">{t.receiptPayerName}</dt>
                      <dd className="font-semibold text-[#141A15]">
                        {confirmedOrder.payerName}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[#5B685C]">{t.receiptPaidVia}</dt>
                      <dd className="font-semibold text-[#141A15]">
                        {confirmedOrder.paymentMode}
                      </dd>
                    </div>
                  </dl>
                </div>

                <OrderSuccessDispatchCard
                  order={confirmedOrder}
                  registeredPhone={
                    confirmedOrder.customerRegisteredPhone ||
                    profile.phone ||
                    confirmedOrder.customerPhone
                  }
                  lang={lang}
                  onTrackOrder={(ord) => {
                    onClearBag();
                    onClose();
                    onTrackOrder?.(ord);
                  }}
                />

                <div className="rounded-xl border border-[#DCE2D4] bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                      <p className="text-sm font-semibold text-[#141A15]">
                        {t.generatingReceiptTitle}
                      </p>
                    </div>
                    <span className="tabular-nums text-xs font-bold text-[#143D24]">
                      {receiptCountdown}s
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#4E5B50]">
                    {t.generatingReceiptHint}
                  </p>

                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={5 - receiptCountdown}
                    aria-label={t.generatingReceiptTitle}
                    className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EFF2EA]"
                  >
                    <div
                      className={`h-full rounded-full bg-[#1A4D2E] transition-all duration-300 ${
                        receiptCountdown >= 5
                          ? 'w-1/5'
                          : receiptCountdown === 4
                            ? 'w-2/5'
                            : receiptCountdown === 3
                              ? 'w-3/5'
                              : receiptCountdown === 2
                                ? 'w-4/5'
                                : 'w-full'
                      }`}
                    />
                  </div>

                  <ul className="mt-4 space-y-2 text-xs">
                    <li className="flex items-center gap-2 font-medium text-[#143D24]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                      <span>{t.stepPaymentVerified}</span>
                    </li>
                    <li
                      className={`flex items-center gap-2 ${
                        receiptCountdown <= 3
                          ? 'font-medium text-[#143D24]'
                          : 'text-[#5B685C]'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          receiptCountdown <= 3 ? 'text-[#1A4D2E]' : 'text-[#B7C3AC]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{t.stepVerifyingRef}</span>
                    </li>
                    <li
                      className={`flex items-center gap-2 ${
                        receiptCountdown <= 1
                          ? 'font-medium text-[#143D24]'
                          : 'text-[#5B685C]'
                      }`}
                    >
                      <Receipt
                        className={`h-3.5 w-3.5 shrink-0 ${
                          receiptCountdown <= 1 ? 'text-[#1A4D2E]' : 'text-[#B7C3AC]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {t.stepIssuingReceipt} ({t.generatingCountdownLabel}{' '}
                        <span className="tabular-nums">{receiptCountdown}s</span>)
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
                <button
                  type="button"
                  onClick={handleGenerateReceiptNow}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.generateNowBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Step 3B: Official Receipt Generated -> Share WhatsApp & Download */
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                <div className="flex items-start gap-3 rounded-xl border border-[#1A4D2E]/30 bg-[#EFF2EA] p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#143D24]">
                      {t.receiptGeneratedNotice} · {t.savedToHistory}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#465347]">
                      {t.receiptSubtitle}
                    </p>
                  </div>
                </div>

                <OrderSuccessDispatchCard
                  order={confirmedOrder}
                  registeredPhone={
                    confirmedOrder.customerRegisteredPhone ||
                    profile.phone ||
                    confirmedOrder.customerPhone
                  }
                  lang={lang}
                  onTrackOrder={(ord) => {
                    onClearBag();
                    onClose();
                    onTrackOrder?.(ord);
                  }}
                />

                <PaymentReceiptCard order={confirmedOrder} lang={lang} storeOffers={storeOffers} />
              </div>

              <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={sharingWhatsappImage}
                    onClick={handleSendReceiptImage}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.shareWhatsappReceiptBtn}</span>
                  </button>

                  {whatsappImageStatus && (
                    <p className="rounded-lg border border-[#1A4D2E]/25 bg-[#EFF2EA] px-3 py-2 text-xs leading-relaxed font-medium text-[#143D24]">
                      {whatsappImageStatus === 'shared'
                        ? t.whatsappImageSharedNotice
                        : t.whatsappImageFallbackNotice}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => downloadReceiptPng(confirmedOrder, lang)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.downloadReceiptBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopy('receipt-text', buildFormattedReceiptText(confirmedOrder))
                      }
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      {copiedKey === 'receipt-text' ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.copiedReceiptBtn}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.copyReceiptBtn}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearBag();
                        onClose();
                        onOpenOrderHistory();
                      }}
                      className="cursor-pointer text-xs font-semibold text-[#1A4D2E] hover:underline"
                    >
                      {t.viewOrderHistory}
                    </button>

                    <button
                      type="button"
                      onClick={handleDoneAndClear}
                      className="cursor-pointer text-xs font-medium text-[#5B685C] hover:text-[#141A15] hover:underline"
                    >
                      {t.doneClearBagBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        ) : items.length === 0 && !isDirectPayment ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-[#8E9B8F]" aria-hidden="true" />
            <h3 className="mt-4 text-base font-semibold text-[#141A15]">{t.emptyTitle}</h3>
            <p className="mt-2 max-w-xs text-sm text-[#4E5B50]">{t.emptyBody}</p>
            <a
              href="#harvest"
              onClick={onClose}
              className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
            >
              {t.browseBtn}
            </a>
          </div>
        ) : step === 'order' && !isDirectPayment ? (
          /* Step 1: Review Selected Products & Delivery Details */
          <form onSubmit={handleNextToPayment} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4E5B50]">
                  {storeOffers?.offersCancelled
                    ? storeOffers.checkoutOfferSummary?.[lang]?.trim() || ''
                    : storeOffers?.checkoutOfferSummary?.[lang]?.trim() || t.bogoSummary}
                </span>
                <button
                  type="button"
                  onClick={onClearBag}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7A877B] transition-colors hover:text-[#9B3B1B]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.clearBag}</span>
                </button>
              </div>

              <ul className="divide-y divide-[#DCE2D4] rounded-xl border border-[#DCE2D4] bg-white">
                {items.map(({ product, qty }) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#141A15]">
                        {product.name[lang]}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5B685C]">
                        {product.unit[lang]} ·{' '}
                        <span className="tabular-nums font-medium text-[#141A15]">
                          Rs {product.newPrice}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-[#DCE2D4] bg-[#F7F8F4]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Remove one ${product.name[lang]}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#143D24] hover:bg-[#EFF2EA]"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-6 text-center text-xs font-semibold text-[#141A15]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label={`Add one ${product.name[lang]}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#143D24] hover:bg-[#EFF2EA]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="tabular-nums w-16 text-right text-sm font-semibold text-[#141A15]">
                        Rs {product.newPrice * qty}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-3 rounded-xl border border-[#DCE2D4] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                    {t.deliveryDetails}
                  </p>

                  {isSignedIn && profile.autoFillCheckout && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="cursor-pointer text-xs font-medium text-[#1A4D2E] hover:underline"
                    >
                      {t.editProfile}
                    </button>
                  )}
                </div>

                {isSignedIn && profile.autoFillCheckout && (
                  <p className="text-xs text-[#5B685C]">{t.filledFromProfile}</p>
                )}

                <div>
                  <label htmlFor="cust-name" className="sr-only">
                    {t.customerName}
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t.customerName}
                    className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cust-phone" className="sr-only">
                    {t.customerPhone}
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={t.customerPhone}
                    className="tabular-nums w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cust-address" className="sr-only">
                    {t.customerAddress}
                  </label>
                  <textarea
                    id="cust-address"
                    rows={2}
                    required
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder={t.customerAddress}
                    className="w-full resize-none rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                {deliveryError && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                    {deliveryError}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
              <div className="space-y-1.5 text-sm">
                {totalSavings > 0 && (
                  <>
                    <div className="flex items-center justify-between text-[#5B685C]">
                      <span>{t.originalTotal}</span>
                      <span className="tabular-nums line-through">Rs {originalTotal}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#B65B12]">
                      <span>{t.discountSavings}</span>
                      <span className="tabular-nums font-medium">- Rs {totalSavings}</span>
                    </div>
                  </>
                )}
                <div
                  className={`flex items-center justify-between text-base font-bold text-[#141A15] ${
                    totalSavings > 0 ? 'border-t border-[#EFF2EA] pt-2' : ''
                  }`}
                >
                  <span>{t.payableTotal}</span>
                  <span className="tabular-nums">Rs {payableTotal}</span>
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <span>{t.nextToPaymentBtn}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* Step 2: Payment Selection (COD / Google Pay / PhonePe / Others) */
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {!isDirectPayment && (
                <div className="rounded-xl border border-[#1A4D2E]/30 bg-white p-4">
                  <p className="text-xs font-medium text-[#5B685C]">{t.amountToPayLabel}</p>
                  <p className="tabular-nums mt-1 font-display text-2xl font-bold text-[#143D24]">
                    Rs {payableTotal}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4E5B50]">
                    {t.paymentStepSubtitle}
                  </p>
                </div>
              )}

              {/* Primary Payment Method Selector: COD | Google Pay | PhonePe | Others */}
              <div className="rounded-xl border border-[#DCE2D4] bg-white p-3.5">
                <p className="text-xs font-semibold text-[#465347]">{t.paymentMethodLabel}</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {(['cod', 'gpay', 'phonepe', 'others'] as const).map((methodKey) => (
                    <button
                      key={methodKey}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(methodKey);
                        setPayerError(null);
                      }}
                      className={`min-h-[36px] cursor-pointer rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                        paymentMethod === methodKey
                          ? 'border-[#1A4D2E] bg-[#EFF2EA] text-[#143D24]'
                          : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#5B685C] hover:text-[#141A15]'
                      }`}
                    >
                      {t.paymentMethods[methodKey]}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === 'cod' ? (
                /* Cash on Delivery (COD) Panel */
                <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <div className="flex items-start gap-3">
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-[#141A15]">{t.codBoxTitle}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">{t.codBoxBody}</p>
                    </div>
                  </div>

                  {isDirectPayment ? (
                    <div className="space-y-3 border-t border-[#EFF2EA] pt-3">
                      <p className="text-xs text-[#4E5B50]">{t.codDirectHint}</p>
                      <div>
                        <label
                          htmlFor="cod-direct-amount"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.codDirectAmountLabel}
                        </label>
                        <input
                          id="cod-direct-amount"
                          type="number"
                          min={1}
                          required
                          value={directAmount}
                          onChange={(e) => setDirectAmount(e.target.value)}
                          placeholder={t.amountPayedPlaceholder}
                          className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm font-semibold text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cod-name"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.customerName}
                        </label>
                        <input
                          id="cod-name"
                          type="text"
                          required
                          value={payerName}
                          onChange={(e) => setPayerName(e.target.value)}
                          placeholder={t.customerName}
                          className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cod-phone"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.customerPhone}
                        </label>
                        <input
                          id="cod-phone"
                          type="tel"
                          required
                          value={payerPhone}
                          onChange={(e) => setPayerPhone(e.target.value)}
                          placeholder={t.customerPhone}
                          className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cod-address"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.customerAddress}
                        </label>
                        <textarea
                          id="cod-address"
                          rows={2}
                          required
                          value={directAddress}
                          onChange={(e) => setDirectAddress(e.target.value)}
                          placeholder={t.customerAddress}
                          className="mt-1.5 w-full resize-none rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-[#EFF2EA] bg-[#F7F8F4] p-3 text-xs">
                      <p className="font-semibold text-[#5B685C]">{t.receiptDeliveryTo}</p>
                      <p className="mt-1 font-semibold text-[#141A15]">
                        {customerName} · <span className="tabular-nums">{customerPhone}</span>
                      </p>
                      <p className="mt-0.5 leading-relaxed text-[#465347]">{customerAddress}</p>
                    </div>
                  )}

                  {payerError && (
                    <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                      {payerError}
                    </p>
                  )}

                  <div className="flex items-start gap-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3 py-2 text-xs text-[#143D24]">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.codReceiptLockedBadge}</span>
                  </div>
                </div>
              ) : (
                <>
                  {onOpenGateway && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isSignedIn && onRequireLogin) {
                            onRequireLogin();
                            return;
                          }
                          const resolvedChannel: GatewayChannel =
                            paymentMethod === 'others' && otherPaymentType === 'bank'
                              ? 'netbanking'
                              : 'upi';
                          const resolvedUpiApp: 'gpay' | 'phonepe' | 'paytm' | 'bhim' =
                            paymentMethod === 'phonepe'
                              ? 'phonepe'
                              : paymentMethod === 'others' && otherPaymentType === 'paytm'
                                ? 'paytm'
                                : paymentMethod === 'others'
                                  ? 'bhim'
                                  : 'gpay';
                          onOpenGateway({
                            name: customerName.trim() || payerName.trim(),
                            phone: customerPhone.trim() || payerPhone.trim(),
                            address: customerAddress.trim() || directAddress.trim(),
                            channel: resolvedChannel,
                            upiApp: resolvedUpiApp,
                          });
                        }}
                        className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                      >
                        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {pCopy.launchGatewayBtn}
                          {!isDirectPayment && payableTotal > 0 ? ` · Rs ${payableTotal}` : ''}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 text-[11px] font-medium text-[#5B685C]">
                        <span className="h-px flex-1 bg-[#DCE2D4]" />
                        <span>{t.orManualDivider}</span>
                        <span className="h-px flex-1 bg-[#DCE2D4]" />
                      </div>
                    </div>
                  )}

                  {/* GPay / PhonePe / Others UPI Card */}
                  {(() => {
                    const parsedDirectAmt = Math.round(Number(directAmount));
                    const activePayAmount = isDirectPayment
                      ? Number.isFinite(parsedDirectAmt) && parsedDirectAmt > 0
                        ? parsedDirectAmt
                        : undefined
                      : payableTotal > 0
                        ? payableTotal
                        : undefined;
                    const activeUpiApp: UpiAppId =
                      paymentMethod === 'phonepe'
                        ? 'phonepe'
                        : paymentMethod === 'gpay'
                          ? 'gpay'
                          : otherPaymentType === 'paytm'
                            ? 'paytm'
                            : 'bhim';
                    const activeBtnKey: 'gpay' | 'phonepe' | 'paytm' | 'others' =
                      paymentMethod === 'gpay'
                        ? 'gpay'
                        : paymentMethod === 'phonepe'
                          ? 'phonepe'
                          : otherPaymentType === 'paytm'
                            ? 'paytm'
                            : 'others';
                    const activeDeepLink = buildUpiAppDeepLink(activeUpiApp, {
                      amount: activePayAmount,
                      note: `${STORE_INFO.brandName} Order`,
                    });
                    const drawerQrSrc = savedQr || liveQrUrl;

                    return (
                      <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
                        <div className="flex items-center justify-between border-b border-[#EFF2EA] pb-3">
                          <div>
                            <h3 className="text-sm font-semibold text-[#141A15]">
                              {pCopy.modeDetails[paymentMethod].title}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-[#5B685C]">
                              {pCopy.modeDetails[paymentMethod].hint}
                            </p>
                          </div>
                          <QrCode className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                        </div>

                        {drawerQrSrc && (
                          <div className="mt-3 flex flex-col items-center">
                            <img
                              src={drawerQrSrc}
                              alt="Store UPI QR - NATURAL ORGANICS"
                              referrerPolicy="no-referrer"
                              className="h-40 w-40 rounded-lg border border-[#DCE2D4] bg-white object-contain p-1.5"
                            />
                            <p className="mt-1.5 text-[11px] font-medium text-[#5B685C]">
                              {STORE_INFO.upiId}
                            </p>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#5B685C]">
                              {pCopy.modeDetails[paymentMethod].numberLabel} · {STORE_INFO.ownerName}
                            </p>
                            <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
                              {STORE_INFO.phoneDisplay}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy('drawer-gpay', '9488127558')}
                            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                          >
                            {copiedKey === 'drawer-gpay' ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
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

                        {/* Direct Payment App Launchers */}
                        <div className="mt-3.5 space-y-2 border-t border-[#EFF2EA] pt-3.5">
                          <a
                            href={activeDeepLink}
                            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                          >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {pCopy.openAppPayBtn[activeBtnKey]}
                              {activePayAmount ? ` · Rs ${activePayAmount}` : ''}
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
                            ).map((appItem) => (
                              <a
                                key={appItem.id}
                                href={buildUpiAppDeepLink(appItem.id, {
                                  amount: activePayAmount,
                                  note: `${STORE_INFO.brandName} Order`,
                                })}
                                className="inline-flex min-h-[34px] items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2 py-1 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{appItem.label}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Indian Bank Details */}
                  <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
                    <div className="flex items-center justify-between border-b border-[#EFF2EA] pb-3">
                      <h3 className="text-sm font-semibold text-[#141A15]">{pCopy.bankTitle}</h3>
                      <Landmark className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
                    </div>

                    <dl className="mt-2 divide-y divide-[#EFF2EA] text-xs">
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-[#5B685C]">{pCopy.bankFields.bankName}</dt>
                        <dd className="font-semibold text-[#141A15]">{STORE_INFO.bank.name}</dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-[#5B685C]">{pCopy.bankFields.accountName}</dt>
                        <dd className="font-semibold text-[#141A15]">
                          {STORE_INFO.bank.accountName}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-[#5B685C]">{pCopy.bankFields.accountNo}</dt>
                        <dd className="flex items-center gap-2">
                          <span className="tabular-nums font-bold text-[#141A15]">
                            {STORE_INFO.bank.accountNo}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy('drawer-acct', STORE_INFO.bank.accountNo)}
                            className="cursor-pointer text-[11px] font-semibold text-[#1A4D2E] hover:underline"
                          >
                            {copiedKey === 'drawer-acct' ? 'Copied' : 'Copy'}
                          </button>
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-[#5B685C]">{pCopy.bankFields.ifsc}</dt>
                        <dd className="flex items-center gap-2">
                          <span className="tabular-nums font-bold text-[#141A15]">
                            {STORE_INFO.bank.ifsc}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy('drawer-ifsc', STORE_INFO.bank.ifsc)}
                            className="cursor-pointer text-[11px] font-semibold text-[#1A4D2E] hover:underline"
                          >
                            {copiedKey === 'drawer-ifsc' ? 'Copied' : 'Copy'}
                          </button>
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Payment Done Details (For Receipt — Only After Paying) */}
                  <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                    <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                      {t.paymentDoneHeading}
                    </p>

                    <div className="flex items-start gap-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3 py-2 text-xs leading-relaxed text-[#143D24]">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <p>{t.receiptLockedNotice}</p>
                    </div>

                    {paymentMethod === 'others' && (
                      <div className="space-y-2 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] p-3">
                        <p className="text-[11px] font-semibold text-[#465347]">
                          {t.otherMethodLabel}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(['paytm', 'bhim', 'amazonpay', 'bank', 'custom'] as const).map(
                            (subKey) => (
                              <button
                                key={subKey}
                                type="button"
                                onClick={() => setOtherPaymentType(subKey)}
                                className={`min-h-[30px] cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                                  otherPaymentType === subKey
                                    ? 'border-[#1A4D2E] bg-white text-[#143D24]'
                                    : 'border-[#DCE2D4] bg-transparent text-[#5B685C] hover:text-[#141A15]'
                                }`}
                              >
                                {t.otherMethods[subKey]}
                              </button>
                            )
                          )}
                        </div>

                        {otherPaymentType === 'custom' && (
                          <input
                            type="text"
                            value={customPaymentName}
                            onChange={(e) => setCustomPaymentName(e.target.value)}
                            placeholder={t.customMethodPlaceholder}
                            className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-2 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                          />
                        )}
                      </div>
                    )}

                {isDirectPayment && (
                  <div>
                    <label
                      htmlFor="direct-paid-amount"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.amountPayedLabel}
                    </label>
                    <input
                      id="direct-paid-amount"
                      type="number"
                      min={1}
                      required
                      value={directAmount}
                      onChange={(e) => setDirectAmount(e.target.value)}
                      placeholder={t.amountPayedPlaceholder}
                      className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm font-semibold text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="payer-name"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.payerNameLabel}
                  </label>
                  <input
                    id="payer-name"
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
                    htmlFor="txn-ref"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.paymentNoLabel}
                  </label>
                  <input
                    id="txn-ref"
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder={t.paymentNoPlaceholder}
                    className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="payer-phone"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.payerPhoneLabel}
                  </label>
                  <input
                    id="payer-phone"
                    type="tel"
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    placeholder={t.payerPhonePlaceholder}
                    className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                {isDirectPayment && (
                  <div>
                    <label
                      htmlFor="direct-address"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.directAddressLabel}
                    </label>
                    <input
                      id="direct-address"
                      type="text"
                      value={directAddress}
                      onChange={(e) => setDirectAddress(e.target.value)}
                      placeholder={t.directAddressPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] p-3 text-xs leading-relaxed text-[#141A15]">
                  <input
                    type="checkbox"
                    checked={paymentConfirmedChecked}
                    onChange={(e) => {
                      setPaymentConfirmedChecked(e.target.checked);
                      if (e.target.checked) setPayerError(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#1A4D2E]"
                  />
                  <span className="font-medium">{t.paymentConfirmCheckboxLabel}</span>
                </label>

                {payerError && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                    {payerError}
                  </p>
                )}

                    {txnVerifyingStep > 0 && (
                      <div className="rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] p-3.5 text-xs">
                        <p className="font-semibold text-[#143D24]">{t.verifyingTxnTitle}</p>
                        <ul className="mt-2 space-y-1.5">
                          <li className="flex items-center gap-2 font-medium text-[#143D24]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                            <span>{t.verifyingTxnStep1}</span>
                          </li>
                          <li
                            className={`flex items-center gap-2 ${
                              txnVerifyingStep >= 2 ? 'font-medium text-[#143D24]' : 'text-[#5B685C]'
                            }`}
                          >
                            <CheckCircle2
                              className={`h-3.5 w-3.5 shrink-0 ${
                                txnVerifyingStep >= 2 ? 'text-[#1A4D2E]' : 'text-[#B7C3AC]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{t.verifyingTxnStep2}</span>
                          </li>
                          <li
                            className={`flex items-center gap-2 ${
                              txnVerifyingStep >= 3 ? 'font-medium text-[#143D24]' : 'text-[#5B685C]'
                            }`}
                          >
                            <Receipt
                              className={`h-3.5 w-3.5 shrink-0 ${
                                txnVerifyingStep >= 3 ? 'text-[#1A4D2E]' : 'text-[#B7C3AC]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{t.verifyingTxnStep3}</span>
                          </li>
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2 text-xs font-medium text-[#9B3B1B]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>{pCopy.screenshotWarning}</p>
                  </div>
                </>
              )}
            </div>

            <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
              <div className="flex flex-col gap-2">
                {paymentMethod === 'cod' ? (
                  <button
                    type="button"
                    onClick={handleConfirmCodOrder}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                  >
                    <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.codPlaceOrderBtn}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={txnVerifyingStep > 0}
                    onClick={handleMarkPaidAndShowReceipt}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-4 py-2.5 text-sm font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white disabled:cursor-wait disabled:opacity-70"
                  >
                    <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{txnVerifyingStep > 0 ? t.verifyingTxnTitle : t.confirmWhatsAppBtn}</span>
                  </button>
                )}

                {!isDirectPayment && (
                  <button
                    type="button"
                    disabled={txnVerifyingStep > 0}
                    onClick={() => setStep('order')}
                    className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA] disabled:opacity-60"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.backToOrderBtn}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
