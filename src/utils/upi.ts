import QRCode from 'qrcode';
import { STORE_INFO, UpiAppId } from '../data/store';

export interface UpiPaymentOptions {
  amount?: number;
  txnRef?: string;
  note?: string;
  vpa?: string;
}

function buildUpiQueryString({
  amount,
  txnRef,
  note = `${STORE_INFO.brandName} Order`,
  vpa = STORE_INFO.upiId,
}: UpiPaymentOptions): string {
  const params = new URLSearchParams();
  params.set('pa', vpa);
  params.set('pn', STORE_INFO.ownerName);
  params.set('cu', 'INR');
  if (amount && Number.isFinite(amount) && amount > 0) {
    params.set('am', amount.toFixed(2));
  }
  if (txnRef && txnRef.trim()) {
    params.set('tr', txnRef.trim());
  }
  if (note && note.trim()) {
    params.set('tn', note.trim());
  }
  return params.toString();
}

export function buildStandardUpiUrl(options: UpiPaymentOptions): string {
  return `upi://pay?${buildUpiQueryString(options)}`;
}

export function buildUpiAppDeepLink(
  app: UpiAppId | 'other',
  options: UpiPaymentOptions
): string {
  const query = buildUpiQueryString(options);
  switch (app) {
    case 'gpay':
      return `tez://upi/pay?${query}`;
    case 'phonepe':
      return `phonepe://pay?${query}`;
    case 'paytm':
      return `paytmmp://pay?${query}`;
    case 'bhim':
    case 'other':
    default:
      return `upi://pay?${query}`;
  }
}

export async function generateUpiQrDataUrl(upiUrl: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(upiUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#143D24',
        light: '#FFFFFF',
      },
    });
  } catch {
    return null;
  }
}

export function triggerUpiDeepLink(deepLinkUrl: string): void {
  try {
    const anchor = document.createElement('a');
    anchor.href = deepLinkUrl;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } catch {
    // Fallback ignored in restricted desktop environments; QR & Copy remain available
  }
}
