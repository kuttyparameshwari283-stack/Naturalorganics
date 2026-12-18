import { OrderRecord, STORE_INFO, UserProfile } from '../data/store';

function normalizeLast10Digits(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

export function doesOrderBelongToCustomer(
  order: OrderRecord,
  options: {
    isSignedIn: boolean;
    profile: UserProfile;
    guestSessionId: string;
  }
): boolean {
  const { isSignedIn, profile, guestSessionId } = options;

  if (!isSignedIn) {
    if (order.customerUserId && order.customerUserId.trim().length > 0) {
      return false;
    }
    return Boolean(
      guestSessionId &&
        order.guestSessionId &&
        order.guestSessionId === guestSessionId
    );
  }

  const profileUserId = profile.userId.trim().toLowerCase();
  if (order.customerUserId && order.customerUserId.trim().length > 0) {
    return Boolean(profileUserId) && order.customerUserId.trim().toLowerCase() === profileUserId;
  }

  // Fallback matching only for unattributed / legacy or pre-login guest orders:
  // match strictly on this customer's registered email or phone number (excluding default store phone fallback).
  const profileEmail = profile.email.trim().toLowerCase();
  const orderEmail = order.customerEmail?.trim().toLowerCase() ?? '';
  if (profileEmail && orderEmail && profileEmail === orderEmail) {
    return true;
  }

  const storeDigits = normalizeLast10Digits(STORE_INFO.phoneRaw);
  const profilePhones = [
    normalizeLast10Digits(profile.phone),
    normalizeLast10Digits(profile.altPhone),
  ].filter(Boolean);

  if (profilePhones.length === 0) {
    return false;
  }

  const orderPhones = [
    normalizeLast10Digits(order.customerPhone),
    normalizeLast10Digits(order.payerPhone),
  ].filter(Boolean);

  return orderPhones.some((orderDigits) => {
    if (!profilePhones.includes(orderDigits)) return false;
    if (orderDigits === storeDigits) {
      return profilePhones.includes(storeDigits) && profile.role === 'officer';
    }
    return true;
  });
}
