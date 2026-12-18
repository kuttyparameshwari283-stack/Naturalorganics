import { COPY, Language, OrderRecord, OrderStatus, STORE_INFO, UserProfile } from '../data/store';

export function resolveReceiptNo(order: OrderRecord): string {
  if (order.receiptNo && order.receiptNo.trim()) return order.receiptNo;
  const suffix = order.id.replace(/[^A-Z0-9]/gi, '').slice(-4) || '0001';
  return `RCP-${suffix}`;
}

export function resolvePaymentNo(order: OrderRecord): string {
  if (order.paymentNo && order.paymentNo.trim()) return order.paymentNo;
  if (order.transactionRef && order.transactionRef.trim()) return order.transactionRef;
  const suffix = order.id.replace(/[^A-Z0-9]/gi, '').slice(-4) || '0001';
  return `PAY-${suffix}`;
}

export function resolvePayerName(order: OrderRecord): string {
  return (order.payerName && order.payerName.trim()) || order.customerName;
}

export function generateTrackingNumber(seedCode?: string): string {
  const cleanSeed = (seedCode ?? '')
    .replace(/[^A-Z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 4);
  const base =
    cleanSeed.length === 4 ? cleanSeed : String(Math.floor(1000 + Math.random() * 9000));
  const suffix = String(Math.floor(10 + Math.random() * 90));
  return `TRK-${base}${suffix}`;
}

export function resolveTrackingNumber(order: OrderRecord): string {
  if (order.trackingNumber && order.trackingNumber.trim()) {
    return order.trackingNumber.trim();
  }
  const suffix = order.id.replace(/[^A-Z0-9]/gi, '').slice(-4) || '0001';
  return `TRK-${suffix}`;
}

export function formatReceiptDate(iso: string | undefined, lang: Language): string {
  const target = iso || new Date().toISOString();
  try {
    return new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(target));
  } catch {
    return target;
  }
}

export function buildFormattedReceiptText(order: OrderRecord): string {
  const receiptNo = resolveReceiptNo(order);
  const paymentNo = resolvePaymentNo(order);
  const trackingNo = resolveTrackingNumber(order);
  const payerName = resolvePayerName(order);
  const payerPhone = (order.payerPhone && order.payerPhone.trim()) || order.customerPhone;
  const paidDate = formatReceiptDate(order.paidAt || order.createdAt, 'en');

  const lines = order.items.map(
    (item) => `- ${item.nameEn} (${item.unitEn}) x ${item.qty} = Rs ${item.unitPrice * item.qty}`
  );

  const isCod = order.paymentMode.toLowerCase().includes('cod');
  const paidStatusText = isCod ? 'PAID (Cash on Delivery)' : 'PAID (Online Payment)';

  const parts = [
    `*${STORE_INFO.brandName} — PAYMENT RECEIPT*`,
    `Receipt No: ${receiptNo}`,
    `Payment No: ${paymentNo}`,
    `Order ID: #${order.id}`,
    `Tracking No: ${trackingNo}`,
    `Payment Date: ${paidDate}`,
    '',
    `Payed Name: ${payerName}`,
    payerPhone ? `Payed Mobile: ${payerPhone}` : '',
    `Payment Mode: ${order.paymentMode}`,
    `Paid To: ${STORE_INFO.ownerName} (${STORE_INFO.phoneDisplay})`,
    `Payment Status: ${paidStatusText}`,
    '',
    '*Items:*',
    ...lines,
    '',
    `Original Value: Rs ${order.originalTotal}`,
    `20% Savings: Rs ${order.savings}`,
    `Offer: 20% Off + Buy 1 Get 1 Free`,
    `*Total Amount Paid: Rs ${order.payableTotal}*`,
    '',
    '*Delivery Details:*',
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Address: ${order.customerAddress}`,
    '',
    isCod ? 'Cash collected on delivery.' : 'Payment screenshot attached for confirmation.',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  return parts.join('\n');
}

export function buildWhatsappReceiptUrl(order: OrderRecord): string {
  return `${STORE_INFO.whatsappBaseUrl}?text=${encodeURIComponent(
    buildFormattedReceiptText(order)
  )}`;
}

export function buildCodOrderWhatsappText(order: OrderRecord): string {
  const orderDate = formatReceiptDate(order.createdAt, 'en');
  const trackingNo = resolveTrackingNumber(order);
  const lines = order.items.map(
    (item) => `- ${item.nameEn} (${item.unitEn}) x ${item.qty} = Rs ${item.unitPrice * item.qty}`
  );

  return [
    `*${STORE_INFO.brandName} — NEW COD ORDER*`,
    `Order ID: #${order.id}`,
    `Tracking No: ${trackingNo}`,
    `Order Date: ${orderDate}`,
    `Payment Mode: Cash on Delivery (COD)`,
    `Payment Status: Cash Payable on Delivery`,
    '',
    '*Items:*',
    ...lines,
    '',
    `Original Value: Rs ${order.originalTotal}`,
    `20% Savings: Rs ${order.savings}`,
    `*Total Cash Payable on Delivery: Rs ${order.payableTotal}*`,
    '',
    '*Delivery Details:*',
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Address: ${order.customerAddress}`,
  ].join('\n');
}

export function buildWhatsappCodOrderUrl(order: OrderRecord): string {
  return `${STORE_INFO.whatsappBaseUrl}?text=${encodeURIComponent(
    buildCodOrderWhatsappText(order)
  )}`;
}

export function normalizeIndianPhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length > 10) return digits;
  return '';
}

export function buildOrderTrackingUrl(orderId: string): string {
  if (typeof window !== 'undefined' && window.location) {
    return `${window.location.origin}${window.location.pathname}?trackOrder=${encodeURIComponent(orderId)}`;
  }
  return `?trackOrder=${encodeURIComponent(orderId)}`;
}

export function buildCustomerOrderConfirmationMessage(
  order: OrderRecord,
  trackingUrl: string,
  lang: Language,
  registeredMobile?: string
): string {
  const itemsText = order.items
    .map(
      (item) =>
        `• ${lang === 'ta' ? item.nameTa : item.nameEn} (${lang === 'ta' ? item.unitTa : item.unitEn}) × ${item.qty} - Rs ${item.unitPrice * item.qty}`
    )
    .join('\n');

  const trackingNo = resolveTrackingNumber(order);
  const givenPhone = (order.customerPhone && order.customerPhone.trim()) || STORE_INFO.phoneDisplay;
  const regPhone = (registeredMobile && registeredMobile.trim()) || order.customerRegisteredPhone?.trim() || givenPhone;
  const addressText = (order.customerAddress && order.customerAddress.trim()) || STORE_INFO.location[lang];
  const estDelivery = formatReceiptDate(order.estimatedDelivery, lang);

  if (lang === 'ta') {
    const phoneLines =
      regPhone !== givenPhone
        ? [`பதிவு செய்த மொபைல்: ${regPhone}`, `கொடுத்த தொலைபேசி எண்: ${givenPhone}`]
        : [`கொடுத்த / பதிவு செய்த மொபைல் எண்: ${givenPhone}`];

    return [
      `*${STORE_INFO.brandName}* (${STORE_INFO.location.ta})`,
      '',
      'உங்கள் பொருட்கள் / ஆர்டர் உறுதி செய்யப்பட்டது! விரைவில் உங்களை வந்தடையும் — தொடர்ந்து கண்காணிக்கவும்!',
      `ஆர்டர் எண்: #${order.id}`,
      `டிராக்கிங் எண்: ${trackingNo}`,
      `அனுப்புதல் & டெலிவரி நிலை: ${COPY.ta.account.history.statuses[order.orderStatus]} (எதிர்பார்க்கப்படும் டெலிவரி: ${estDelivery})`,
      `கட்டண முறை: ${order.paymentMode}`,
      `மொத்தத் தொகை: Rs ${order.payableTotal}`,
      '',
      'ஆர்டர் செய்த பொருட்கள்:',
      itemsText,
      '',
      `டெலிவரி முகவரி: ${addressText}`,
      ...phoneLines,
      '',
      `நேரடி அனுப்புதல் & டெலிவரி நிலையைப் பார்க்க: ${trackingUrl}`,
    ].join('\n');
  }

  const phoneLines =
    regPhone !== givenPhone
      ? [`Registered Mobile: ${regPhone}`, `Given Phone Number: ${givenPhone}`]
      : [`Given / Registered Mobile: ${givenPhone}`];

  return [
    `*${STORE_INFO.brandName}* (${STORE_INFO.location.en})`,
    '',
    'Your items / products are ordered and confirmed! You will reach soon — keep going!',
    `Order Number: #${order.id}`,
    `Tracking Number: ${trackingNo}`,
    `Shipping & Delivery Status: ${COPY.en.account.history.statuses[order.orderStatus]} (Est. Delivery: ${estDelivery})`,
    `Payment Mode: ${order.paymentMode}`,
    `Total Amount: Rs ${order.payableTotal}`,
    '',
    'Ordered Items / Products:',
    itemsText,
    '',
    `Delivery Address: ${addressText}`,
    ...phoneLines,
    '',
    `Track Live Shipping & Delivery Status: ${trackingUrl}`,
  ].join('\n');
}

export function buildCustomerWhatsappNotifyUrl(
  registeredPhone: string,
  message: string
): string {
  const digits = normalizeIndianPhoneDigits(registeredPhone);
  if (digits) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }
  return `${STORE_INFO.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerSmsNotifyUrl(
  registeredPhone: string,
  message: string
): string {
  const digits = normalizeIndianPhoneDigits(registeredPhone) || registeredPhone.replace(/\D/g, '');
  return `sms:${digits}?body=${encodeURIComponent(message)}`;
}

export function resolveOrderRegisteredMobile(
  order: OrderRecord,
  customerAccounts?: UserProfile[]
): string {
  if (customerAccounts && customerAccounts.length > 0) {
    const matchedAccount = customerAccounts.find((acc) => {
      if ((acc.role ?? 'customer') !== 'customer') return false;
      if (
        order.customerUserId &&
        acc.userId &&
        acc.userId.trim().toLowerCase() === order.customerUserId.trim().toLowerCase()
      ) {
        return true;
      }
      if (
        order.customerEmail &&
        acc.email &&
        acc.email.trim().toLowerCase() === order.customerEmail.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    });
    if (matchedAccount?.phone?.trim()) {
      return matchedAccount.phone.trim();
    }
  }
  return (
    order.customerRegisteredPhone?.trim() ||
    order.customerPhone?.trim() ||
    order.payerPhone?.trim() ||
    STORE_INFO.phoneDisplay
  );
}

export function buildOrderStatusNotificationMessage(
  order: OrderRecord,
  status: OrderStatus,
  trackingUrl: string,
  lang: Language,
  registeredMobile?: string
): string {
  const trackingNo = resolveTrackingNumber(order);
  const givenPhone = (order.customerPhone && order.customerPhone.trim()) || STORE_INFO.phoneDisplay;
  const regPhone = (registeredMobile && registeredMobile.trim()) || order.customerRegisteredPhone?.trim() || givenPhone;
  const addressText = (order.customerAddress && order.customerAddress.trim()) || STORE_INFO.location[lang];
  const itemsText = order.items
    .map(
      (item) =>
        `• ${lang === 'ta' ? item.nameTa : item.nameEn} (${lang === 'ta' ? item.unitTa : item.unitEn}) × ${item.qty}`
    )
    .join('\n');

  if (lang === 'ta') {
    const headlineByStatus: Record<OrderStatus, string> = {
      Pending:
        'உங்கள் பொருட்கள் / ஆர்டர் உறுதி செய்யப்பட்டது! விரைவில் உங்களை வந்தடையும் — தொடர்ந்து கண்காணிக்கவும்!',
      Shipped:
        'உங்கள் ஆர்டர் செய்த பொருட்கள் அனுப்பப்பட்டுவிட்டன (Shipped)! விரைவில் உங்களை வந்தடையும் — தொடர்ந்து கண்காணிக்கவும்!',
      Delivered:
        'உங்கள் ஆர்டர் செய்த பொருட்கள் வெற்றிகரமாக டெலிவரி செய்யப்பட்டது (Delivered)! நன்றி.',
    };
    const dateLine =
      status === 'Delivered' && order.deliveredAt
        ? `டெலிவரி தேதி: ${formatReceiptDate(order.deliveredAt, 'ta')}`
        : `எதிர்பார்க்கப்படும் டெலிவரி: ${formatReceiptDate(order.estimatedDelivery, 'ta')}`;
    const phoneLines =
      regPhone !== givenPhone
        ? [`பதிவு செய்த மொபைல்: ${regPhone}`, `கொடுத்த தொலைபேசி எண்: ${givenPhone}`]
        : [`கொடுத்த / பதிவு செய்த மொபைல் எண்: ${givenPhone}`];

    return [
      `*${STORE_INFO.brandName}* (${STORE_INFO.location.ta})`,
      '',
      headlineByStatus[status],
      `ஆர்டர் எண்: #${order.id}`,
      `டிராக்கிங் எண்: ${trackingNo}`,
      `அனுப்புதல் & டெலிவரி நிலை: ${COPY.ta.account.history.statuses[status]}`,
      dateLine,
      `மொத்தத் தொகை: Rs ${order.payableTotal} (${order.paymentMode})`,
      '',
      'ஆர்டர் செய்த பொருட்கள்:',
      itemsText,
      '',
      `டெலிவரி முகவரி: ${addressText}`,
      ...phoneLines,
      '',
      `நேரடி நிலை பார்க்க: ${trackingUrl}`,
    ].join('\n');
  }

  const headlineByStatus: Record<OrderStatus, string> = {
    Pending:
      'Your items / products are ordered and confirmed! You will reach soon — keep going!',
    Shipped:
      'Your ordered items / products are shipped and on the way! You will reach soon — keep going!',
    Delivered: `Your ordered items / products have been delivered! Thank you for choosing ${STORE_INFO.brandName}.`,
  };
  const dateLine =
    status === 'Delivered' && order.deliveredAt
      ? `Delivered On: ${formatReceiptDate(order.deliveredAt, 'en')}`
      : `Est. Delivery: ${formatReceiptDate(order.estimatedDelivery, 'en')}`;
  const phoneLines =
    regPhone !== givenPhone
      ? [`Registered Mobile: ${regPhone}`, `Given Phone Number: ${givenPhone}`]
      : [`Given / Registered Mobile: ${givenPhone}`];

  return [
    `*${STORE_INFO.brandName}* (${STORE_INFO.location.en})`,
    '',
    headlineByStatus[status],
    `Order Number: #${order.id}`,
    `Tracking Number: ${trackingNo}`,
    `Shipping & Delivery Status: ${COPY.en.account.history.statuses[status]}`,
    dateLine,
    `Total Amount: Rs ${order.payableTotal} (${order.paymentMode})`,
    '',
    'Ordered Items / Products:',
    itemsText,
    '',
    `Delivery Address: ${addressText}`,
    ...phoneLines,
    '',
    `Track Live Shipping & Delivery Status: ${trackingUrl}`,
  ].join('\n');
}

export function buildSellerLoginUrl(): string {
  if (typeof window === 'undefined') {
    return '?page=seller-login';
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('trackOrder');
  url.searchParams.set('page', 'seller-login');
  url.hash = '';
  return url.toString();
}

export function buildSellerCredentialsMessage(
  details: {
    userId: string;
    password: string;
    name: string;
    farmName?: string;
    loginUrl: string;
  },
  lang: Language
): string {
  const farmDisplay = details.farmName?.trim() || details.name.trim();
  if (lang === 'ta') {
    return [
      `${STORE_INFO.brandName} (${STORE_INFO.location.ta})`,
      'உங்கள் விற்பனையாளர் கணக்கு (Seller Account) வெற்றிகரமாக உருவாக்கப்பட்டது!',
      '',
      `பெயர்: ${details.name}`,
      `தோட்டம் / கடை: ${farmDisplay}`,
      `விற்பனையாளர் ஐடி (Seller ID): ${details.userId}`,
      `கடவுச்சொல் (Password): ${details.password}`,
      '',
      `விற்பனையாளர் உள்நுழைவு இணைப்பு: ${details.loginUrl}`,
    ].join('\n');
  }

  return [
    `${STORE_INFO.brandName} (${STORE_INFO.location.en})`,
    'Your Seller Account has been created by the Store Officer!',
    '',
    `Seller Name: ${details.name}`,
    `Farm / Store: ${farmDisplay}`,
    `Seller ID: ${details.userId}`,
    `Password: ${details.password}`,
    '',
    `Seller Login Link: ${details.loginUrl}`,
  ].join('\n');
}

export function renderReceiptCanvas(
  order: OrderRecord,
  _lang: Language
): HTMLCanvasElement | null {
  const receiptNo = resolveReceiptNo(order);
  const paymentNo = resolvePaymentNo(order);
  const trackingNo = resolveTrackingNumber(order);
  const payerName = resolvePayerName(order);
  const payerPhone = (order.payerPhone && order.payerPhone.trim()) || order.customerPhone;
  const paidDate = formatReceiptDate(order.paidAt || order.createdAt, 'en');

  const width = 760;
  const rowCount = 10 + (payerPhone ? 1 : 0);
  const height = 270 + rowCount * 36 + order.items.length * 32 + 160;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  // Clean off-white paper canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Border
  ctx.strokeStyle = '#DCE2D4';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, width - 32, height - 32);

  // Header Band
  ctx.fillStyle = '#143D24';
  ctx.fillRect(16, 16, width - 32, 112);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(STORE_INFO.brandName, 44, 62);

  ctx.fillStyle = '#D7E5DA';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${STORE_INFO.location.en} · WhatsApp: ${STORE_INFO.whatsappDisplay} · GPay: ${STORE_INFO.phoneDisplay}`,
    44,
    92
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PAYMENT RECEIPT', width - 44, 62);
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#D7E5DA';
  ctx.fillText(receiptNo, width - 44, 92);
  ctx.textAlign = 'left';

  let y = 166;
  const drawRow = (label: string, value: string, boldValue = false) => {
    ctx.fillStyle = '#5B685C';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 44, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#141A15';
    ctx.font = `${boldValue ? 'bold' : '600'} 15px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(value, width - 44, y);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#EFF2EA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(44, y + 12);
    ctx.lineTo(width - 44, y + 12);
    ctx.stroke();

    y += 36;
  };

  drawRow('Receipt No', receiptNo, true);
  drawRow('Payment No / UTR', paymentNo, true);
  drawRow('Order ID', `#${order.id}`);
  drawRow('Tracking No', trackingNo, true);
  drawRow('Payment Date', paidDate);
  drawRow('Payed Name', payerName, true);
  if (payerPhone) {
    drawRow('Payed Mobile', payerPhone);
  }
  const isCod = order.paymentMode.toLowerCase().includes('cod');
  drawRow('Payment Mode', order.paymentMode);
  drawRow('Paid To', `${STORE_INFO.ownerName} (${STORE_INFO.phoneDisplay})`);
  drawRow('Payment Status', isCod ? 'PAID · Cash on Delivery' : 'PAID · Online Payment', true);

  y += 8;
  ctx.fillStyle = '#143D24';
  ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Items Ordered', 44, y);
  y += 28;

  for (const item of order.items) {
    ctx.fillStyle = '#2A342B';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${item.nameEn} (${item.unitEn}) × ${item.qty}`, 44, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#141A15';
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Rs ${item.unitPrice * item.qty}`, width - 44, y);
    ctx.textAlign = 'left';
    y += 32;
  }

  y += 10;
  ctx.strokeStyle = '#DCE2D4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(44, y);
  ctx.lineTo(width - 44, y);
  ctx.stroke();
  y += 30;

  drawRow('Original Value', `Rs ${order.originalTotal}`);
  drawRow('20% Launch Savings', `- Rs ${order.savings}`);

  ctx.fillStyle = '#143D24';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Total Amount Paid', 44, y + 4);
  ctx.textAlign = 'right';
  ctx.fillText(`Rs ${order.payableTotal}`, width - 44, y + 4);
  ctx.textAlign = 'left';
  y += 42;

  ctx.fillStyle = '#5B685C';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Delivery: ${order.customerName} (${order.customerPhone}) · ${order.customerAddress}`.slice(
      0,
      92
    ),
    44,
    y
  );

  return canvas;
}

export function createReceiptPngBlob(
  order: OrderRecord,
  lang: Language
): Promise<Blob | null> {
  const canvas = renderReceiptCanvas(order, lang);
  if (!canvas) return Promise.resolve(null);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function downloadReceiptPng(order: OrderRecord, lang: Language): void {
  const canvas = renderReceiptCanvas(order, lang);
  if (!canvas) return;
  const receiptNo = resolveReceiptNo(order);
  const dataUrl = canvas.toDataURL('image/png');
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = `${receiptNo}-${order.id}.png`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export type ShareReceiptImageResult = 'shared' | 'downloaded_and_opened' | 'cancelled';

export async function shareReceiptImageToWhatsapp(
  order: OrderRecord,
  lang: Language
): Promise<ShareReceiptImageResult> {
  const receiptNo = resolveReceiptNo(order);
  const fileName = `${receiptNo}-${order.id}.png`;
  const blob = await createReceiptPngBlob(order, lang);

  if (blob && typeof navigator !== 'undefined' && typeof File !== 'undefined') {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: `${STORE_INFO.brandName} · ${receiptNo}`,
          text: buildFormattedReceiptText(order),
        });
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Fall through to PNG download + WhatsApp chat open when native share is blocked
      }
    }
  }

  if (blob) {
    // Copy PNG image to clipboard if browser supports ClipboardItem
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof ClipboardItem !== 'undefined'
      ) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      }
    } catch {
      // Ignore clipboard image write restrictions
    }

    const objectUrl = URL.createObjectURL(blob);
    const dlAnchor = document.createElement('a');
    dlAnchor.href = objectUrl;
    dlAnchor.download = fileName;
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    document.body.removeChild(dlAnchor);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } else {
    downloadReceiptPng(order, lang);
  }

  const waAnchor = document.createElement('a');
  waAnchor.href = buildWhatsappReceiptUrl(order);
  waAnchor.target = '_blank';
  waAnchor.rel = 'noopener noreferrer';
  document.body.appendChild(waAnchor);
  waAnchor.click();
  document.body.removeChild(waAnchor);

  return 'downloaded_and_opened';
}
