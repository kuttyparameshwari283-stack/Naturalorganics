import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, ShoppingBag, X } from 'lucide-react';
import {
  AccountTab,
  COPY,
  DEFAULT_STORE_OFFERS,
  GatewayChannel,
  Language,
  OrderRecord,
  OrderStatus,
  OtherPaymentApp,
  PRODUCTS,
  PaymentAppMode,
  Product,
  STORE_INFO,
  StoreOfferDetails,
  UserProfile,
  UserRole,
} from './data/store';
import { hashPassword } from './utils/auth';
import { doesOrderBelongToCustomer } from './utils/orders';
import { resolveTrackingNumber } from './utils/receipt';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CustomerProfileModal } from './components/CustomerProfileSection';
import { ProductGrid } from './components/ProductGrid';
import { PaymentSection } from './components/PaymentSection';
import { EstateStory } from './components/EstateStory';
import { CartDrawer } from './components/CartDrawer';
import { PaymentGatewayModal } from './components/PaymentGatewayModal';
import {
  AccountDrawer,
  AddProductPayload,
  OtpChannel,
  RegisterPayload,
  ResetPasswordPayload,
  SendResetOtpPayload,
  SendResetOtpResult,
} from './components/AccountDrawer';
import { HelpDrawer } from './components/HelpDrawer';
import { LoginFirstPromptModal } from './components/LoginFirstPromptModal';
import { OrderConfirmModal } from './components/OrderConfirmModal';
import { OrderStatusModal } from './components/OrderStatusModal';
import { SellerLoginPage } from './components/SellerLoginPage';
import { Footer } from './components/Footer';
import { OfflineIndicator, PWAInstallAutoPrompt } from './components/PWAInstallPrompt';

interface PendingOrderIntent {
  intent: 'add' | 'order' | 'checkout';
  productId?: string;
}

const PROFILE_STORAGE_KEY = 'natural_organics_profile';
const ACCOUNTS_STORAGE_KEY = 'natural_organics_accounts';
const SESSION_STORAGE_KEY = 'natural_organics_signed_in';
const ORDERS_STORAGE_KEY = 'natural_organics_orders';
const PRODUCTS_STORAGE_KEY = 'natural_organics_products';
const STORE_OFFERS_STORAGE_KEY = 'natural_organics_store_offers';
const PAYMENT_PREF_STORAGE_KEY = 'natural_organics_payment_pref';
const GUEST_SESSION_STORAGE_KEY = 'natural_organics_guest_session';

function createGuestSessionId(): string {
  return `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_PROFILE: UserProfile = {
  userId: '',
  passwordHash: '',
  role: 'customer',
  name: '',
  phone: '',
  altPhone: '',
  email: '',
  address: '',
  city: '',
  pincode: '',
  preferredLanguage: 'en',
  autoFillCheckout: true,
  whatsappUpdates: true,
  preferredPaymentMode: 'gpay',
  savedUpiId: '',
};

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [bag, setBag] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [startInPaymentMode, setStartInPaymentMode] = useState(false);
  const [initialPaymentMode, setInitialPaymentMode] = useState<PaymentAppMode>('gpay');
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<PaymentAppMode>('gpay');
  const [savedUpiId, setSavedUpiId] = useState('');
  const [initialOtherPaymentType, setInitialOtherPaymentType] =
    useState<OtherPaymentApp>('paytm');
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [gatewayChannel, setGatewayChannel] = useState<GatewayChannel>('upi');
  const [gatewayUpiApp, setGatewayUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'bhim'>('gpay');
  const [gatewayPrefill, setGatewayPrefill] = useState<{
    name: string;
    phone: string;
    address: string;
  } | null>(null);
  const [externalReceiptOrder, setExternalReceiptOrder] = useState<OrderRecord | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [loginFirstPrompt, setLoginFirstPrompt] = useState<PendingOrderIntent | null>(null);
  const [pendingOrderIntent, setPendingOrderIntent] = useState<PendingOrderIntent | null>(null);
  const [showOrderLoginBanner, setShowOrderLoginBanner] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [customerProfileOpen, setCustomerProfileOpen] = useState(false);
  const [pendingTrackId, setPendingTrackId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('trackOrder');
    return param ? param.trim() : null;
  });
  const [accountTab, setAccountTab] = useState<AccountTab>('profile');
  const [accountInitialRole, setAccountInitialRole] = useState<UserRole>('customer');
  const [pageView, setPageView] = useState<'storefront' | 'seller-login'>(() => {
    if (typeof window === 'undefined') return 'storefront';
    const params = new URLSearchParams(window.location.search);
    if (params.get('page') === 'seller-login' || window.location.hash === '#seller-login') {
      return 'seller-login';
    }
    return 'storefront';
  });

  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [hasLegacySavedProfile, setHasLegacySavedProfile] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [guestSessionId, setGuestSessionId] = useState<string>(() => {
    if (typeof window === 'undefined') return createGuestSessionId();
    try {
      const existing = window.localStorage.getItem(GUEST_SESSION_STORAGE_KEY);
      if (existing && existing.trim().length > 0) return existing;
      const fresh = createGuestSessionId();
      window.localStorage.setItem(GUEST_SESSION_STORAGE_KEY, fresh);
      return fresh;
    } catch {
      return createGuestSessionId();
    }
  });
  const [orderHistory, setOrderHistory] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [storeOffers, setStoreOffers] = useState<StoreOfferDetails>(DEFAULT_STORE_OFFERS);
  const [pendingResetOtp, setPendingResetOtp] = useState<{
    userId: string;
    role: UserRole;
    channel: OtpChannel;
    code: string;
    expiresAt: number;
  } | null>(null);

  const isOfficer = isSignedIn && profile.role === 'officer';
  const isSeller = isSignedIn && profile.role === 'seller';

  const customerOrders = useMemo(
    () =>
      orderHistory.filter((order) =>
        doesOrderBelongToCustomer(order, {
          isSignedIn,
          profile,
          guestSessionId,
        })
      ),
    [orderHistory, isSignedIn, profile, guestSessionId]
  );

  const visibleOrdersForTracking = isOfficer || isSeller ? orderHistory : customerOrders;

  useEffect(() => {
    try {
      const savedAccountsRaw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
      const savedProfileRaw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      const savedSession = window.localStorage.getItem(SESSION_STORAGE_KEY);
      const savedOrdersRaw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
      const savedProductsRaw = window.localStorage.getItem(PRODUCTS_STORAGE_KEY);
      const savedStoreOffersRaw = window.localStorage.getItem(STORE_OFFERS_STORAGE_KEY);
      const savedPaymentPrefRaw = window.localStorage.getItem(PAYMENT_PREF_STORAGE_KEY);

      if (savedStoreOffersRaw) {
        const parsedOffers = JSON.parse(savedStoreOffersRaw) as Partial<StoreOfferDetails>;
        if (parsedOffers && typeof parsedOffers === 'object') {
          const isCancelled = Boolean(parsedOffers.offersCancelled);
          setStoreOffers({
            offersCancelled: isCancelled,
            bannerEnabled: isCancelled
              ? false
              : typeof parsedOffers.bannerEnabled === 'boolean'
                ? parsedOffers.bannerEnabled
                : DEFAULT_STORE_OFFERS.bannerEnabled,
            bannerText: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.bannerText),
              ...(parsedOffers.bannerText ?? {}),
            },
            firstPurchaseLabel: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.firstPurchaseLabel),
              ...(parsedOffers.firstPurchaseLabel ?? {}),
            },
            firstPurchaseValue: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.firstPurchaseValue),
              ...(parsedOffers.firstPurchaseValue ?? {}),
            },
            launchOfferLabel: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.launchOfferLabel),
              ...(parsedOffers.launchOfferLabel ?? {}),
            },
            launchOfferValue: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.launchOfferValue),
              ...(parsedOffers.launchOfferValue ?? {}),
            },
            productOfferBadge: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.productOfferBadge),
              ...(parsedOffers.productOfferBadge ?? {}),
            },
            checkoutOfferSummary: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.checkoutOfferSummary),
              ...(parsedOffers.checkoutOfferSummary ?? {}),
            },
            heroOfferNote: {
              ...(isCancelled ? { en: '', ta: '' } : DEFAULT_STORE_OFFERS.heroOfferNote),
              ...(parsedOffers.heroOfferNote ?? {}),
            },
          });
        }
      }

      if (savedPaymentPrefRaw) {
        const parsedPref = JSON.parse(savedPaymentPrefRaw) as {
          mode?: PaymentAppMode;
          upiId?: string;
        };
        if (
          parsedPref.mode === 'cod' ||
          parsedPref.mode === 'gpay' ||
          parsedPref.mode === 'phonepe' ||
          parsedPref.mode === 'others'
        ) {
          setSelectedPaymentMode(parsedPref.mode);
          setInitialPaymentMode(parsedPref.mode);
        }
        if (typeof parsedPref.upiId === 'string') {
          setSavedUpiId(parsedPref.upiId);
        }
      }

      if (savedProductsRaw !== null) {
        const parsedProducts = JSON.parse(savedProductsRaw) as Product[];
        if (Array.isArray(parsedProducts)) {
          setProducts(parsedProducts);
        }
      }

      let loadedAccounts: UserProfile[] = [];
      if (savedAccountsRaw) {
        const parsedAccounts = JSON.parse(savedAccountsRaw) as Partial<UserProfile>[];
        if (Array.isArray(parsedAccounts)) {
          loadedAccounts = parsedAccounts.map((acc) => ({
            ...DEFAULT_PROFILE,
            ...acc,
            role: acc.role ?? 'customer',
          }));
          setAccounts(loadedAccounts);
        }
      }

      const hasOfficerAccount = loadedAccounts.some((acc) => acc.role === 'officer');
      if (!hasOfficerAccount) {
        void hashPassword('1234').then((officerHash) => {
          const defaultOfficer: UserProfile = {
            ...DEFAULT_PROFILE,
            userId: 'officer',
            passwordHash: officerHash,
            role: 'officer',
            name: STORE_INFO.ownerName,
            phone: STORE_INFO.phoneDisplay,
            city: 'Yercaud',
            pincode: '636601',
          };
          setAccounts((prev) => {
            if (prev.some((acc) => acc.role === 'officer')) return prev;
            const next = [...prev, defaultOfficer];
            try {
              window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // Ignore quota error
            }
            return next;
          });
        });
      }

      const hasSellerAccount = loadedAccounts.some((acc) => acc.role === 'seller');
      if (!hasSellerAccount) {
        void hashPassword('1234').then((sellerHash) => {
          const defaultSeller: UserProfile = {
            ...DEFAULT_PROFILE,
            userId: 'seller',
            passwordHash: sellerHash,
            role: 'seller',
            name: STORE_INFO.ownerName,
            farmName: 'Natural Organics Estate',
            phone: STORE_INFO.phoneDisplay,
            city: 'Yercaud, Salem',
            pincode: '636601',
          };
          setAccounts((prev) => {
            if (prev.some((acc) => acc.role === 'seller')) return prev;
            const next = [...prev, defaultSeller];
            try {
              window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // Ignore quota error
            }
            return next;
          });
        });
      }

      if (savedProfileRaw) {
        const parsed = JSON.parse(savedProfileRaw) as Partial<UserProfile>;
        const merged: UserProfile = {
          ...DEFAULT_PROFILE,
          ...parsed,
          role: parsed.role ?? 'customer',
        };
        setProfile(merged);
        setHasLegacySavedProfile(Boolean(merged.name && merged.phone && !merged.passwordHash));

        if (savedSession === 'true' && merged.name && merged.phone) {
          setIsSignedIn(true);
          const restoredRole = merged.role ?? 'customer';
          setAccountInitialRole(restoredRole);
          if (restoredRole !== 'seller') {
            setPageView('storefront');
            const url = new URL(window.location.href);
            if (url.searchParams.get('page') === 'seller-login' || url.hash === '#seller-login') {
              url.searchParams.delete('page');
              if (url.hash === '#seller-login') url.hash = '';
              window.history.replaceState({}, '', url.toString());
            }
          }
          if (merged.preferredLanguage === 'en' || merged.preferredLanguage === 'ta') {
            setLang(merged.preferredLanguage);
          }
          if (merged.preferredPaymentMode) {
            setSelectedPaymentMode(merged.preferredPaymentMode);
            setInitialPaymentMode(merged.preferredPaymentMode);
          }
          if (merged.savedUpiId) {
            setSavedUpiId(merged.savedUpiId);
          }
        }
      }

      if (savedOrdersRaw) {
        const parsedOrders = JSON.parse(savedOrdersRaw) as Partial<OrderRecord>[];
        if (Array.isArray(parsedOrders)) {
          setOrderHistory(
            parsedOrders.map((o) => {
              const createdMs = o.createdAt ? new Date(o.createdAt).getTime() : Date.now();
              const fallbackEta = new Date(
                (Number.isNaN(createdMs) ? Date.now() : createdMs) + 2 * 24 * 60 * 60 * 1000
              ).toISOString();
              const idSuffix = (o.id ?? '').replace(/[^A-Z0-9]/gi, '').slice(-4) || '0001';
              return {
                ...(o as OrderRecord),
                trackingNumber:
                  o.trackingNumber && o.trackingNumber.trim()
                    ? o.trackingNumber.trim()
                    : `TRK-${idSuffix}`,
                receiptNo: o.receiptNo ?? `RCP-${idSuffix}`,
                paymentNo: o.paymentNo ?? o.transactionRef ?? `PAY-${idSuffix}`,
                payerName: o.payerName ?? o.customerName ?? '',
                paidAt: o.paidAt ?? o.createdAt ?? new Date().toISOString(),
                paymentStatus: o.paymentStatus ?? 'Paid',
                receiptStatus: o.receiptStatus ?? 'Generated',
                orderStatus: o.orderStatus ?? 'Pending',
                estimatedDelivery: o.estimatedDelivery ?? fallbackEta,
              };
            })
          );
        }
      }
    } catch {
      // Ignore storage parsing or access issues
    }
  }, []);

  const persistSessionAndAccounts = (
    nextProfile: UserProfile,
    nextAccounts: UserProfile[],
    signedIn: boolean
  ) => {
    setProfile(nextProfile);
    setAccounts(nextAccounts);
    setHasLegacySavedProfile(
      Boolean(nextProfile.name && nextProfile.phone && !nextProfile.passwordHash)
    );
    setIsSignedIn(signedIn);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
      window.localStorage.setItem(SESSION_STORAGE_KEY, signedIn ? 'true' : 'false');
    } catch {
      // Ignore storage quota issues
    }
  };

  const openAccountAtTab = (
    tab: AccountTab,
    preferredRole?: UserRole,
    fromOrderPrompt = false
  ) => {
    if (preferredRole) {
      setAccountInitialRole(preferredRole);
    }
    if (!fromOrderPrompt) {
      setShowOrderLoginBanner(false);
    }
    setHelpOpen(false);
    setAccountTab(tab);
    setAccountOpen(true);
  };

  const promptLoginFirstForOrder = (nextIntent: PendingOrderIntent) => {
    setDrawerOpen(false);
    setHelpOpen(false);
    setConfirmModalOpen(false);
    setGatewayOpen(false);
    setCustomerProfileOpen(false);
    setLoginFirstPrompt(nextIntent);
  };

  const resumePendingOrderAfterCustomerLogin = (role: UserRole) => {
    setShowOrderLoginBanner(false);
    if (!pendingOrderIntent) return;
    const queued = pendingOrderIntent;
    setPendingOrderIntent(null);
    if (role !== 'customer') return;

    if (queued.intent === 'add' && queued.productId) {
      const target = products.find((p) => p.id === queued.productId);
      if (target && target.inStock !== false) {
        setBag((prev) => ({
          ...prev,
          [queued.productId!]: (prev[queued.productId!] ?? 0) + 1,
        }));
      }
      setAccountOpen(false);
      return;
    }

    if (queued.intent === 'order' && queued.productId) {
      const target = products.find((p) => p.id === queued.productId);
      if (target && target.inStock !== false) {
        setBag((prev) => {
          if ((prev[queued.productId!] ?? 0) > 0) return prev;
          return { ...prev, [queued.productId!]: 1 };
        });
        setAccountOpen(false);
        setConfirmModalOpen(true);
      }
      return;
    }

    if (queued.intent === 'checkout') {
      setAccountOpen(false);
      setConfirmModalOpen(true);
    }
  };

  const navigateToSellerLogin = () => {
    if (isSignedIn && !isSeller) {
      navigateToStorefront();
      return;
    }
    setDrawerOpen(false);
    setGatewayOpen(false);
    setAccountOpen(false);
    setHelpOpen(false);
    setPageView('seller-login');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('page', 'seller-login');
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateToStorefront = (sectionId?: string) => {
    setHelpOpen(false);
    setPageView('storefront');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('page')) {
        url.searchParams.delete('page');
      }
      url.hash = '';
      window.history.replaceState({}, '', url.toString());
      if (sectionId) {
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleGoHome = () => {
    setDrawerOpen(false);
    setGatewayOpen(false);
    setAccountOpen(false);
    setHelpOpen(false);
    if (pageView !== 'storefront') {
      navigateToStorefront();
      return;
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSignInCredentials = async (
    userId: string,
    password: string,
    role: UserRole,
    officerName?: string
  ): Promise<string | null> => {
    const normalizedId = userId.trim().toLowerCase();
    const candidateHash = await hashPassword(password);

    const matched = accounts.find(
      (acc) =>
        acc.userId.trim().toLowerCase() === normalizedId &&
        acc.passwordHash === candidateHash &&
        (acc.role ?? 'customer') === role
    );

    if (matched) {
      const cleanedOfficerName = role === 'officer' ? officerName?.trim() : '';
      const updatedMatched =
        cleanedOfficerName && cleanedOfficerName !== matched.name
          ? { ...matched, name: cleanedOfficerName }
          : matched;
      const nextAccounts =
        updatedMatched !== matched
          ? accounts.map((acc) =>
              acc.userId.trim().toLowerCase() === normalizedId &&
              (acc.role ?? 'customer') === role
                ? updatedMatched
                : acc
            )
          : accounts;
      persistSessionAndAccounts(updatedMatched, nextAccounts, true);
      setAccountInitialRole(role);
      if (role !== 'seller' && pageView === 'seller-login') {
        navigateToStorefront();
      }
      setTrackedOrder(null);
      setExternalReceiptOrder(null);
      setAccountTab((prev) =>
        prev === 'history' || prev === 'settings' || prev === 'payments'
          ? prev
          : role === 'officer'
            ? 'history'
            : 'profile'
      );
      if (updatedMatched.preferredLanguage === 'en' || updatedMatched.preferredLanguage === 'ta') {
        setLang(updatedMatched.preferredLanguage);
      }
      if (updatedMatched.preferredPaymentMode) {
        setSelectedPaymentMode(updatedMatched.preferredPaymentMode);
        setInitialPaymentMode(updatedMatched.preferredPaymentMode);
      }
      if (typeof updatedMatched.savedUpiId === 'string') {
        setSavedUpiId(updatedMatched.savedUpiId);
      }
      resumePendingOrderAfterCustomerLogin(role);
      return null;
    }

    // Also verify against currently stored profile if not yet indexed in accounts array
    if (
      profile.userId &&
      profile.userId.trim().toLowerCase() === normalizedId &&
      profile.passwordHash === candidateHash &&
      (profile.role ?? 'customer') === role
    ) {
      const cleanedOfficerName = role === 'officer' ? officerName?.trim() : '';
      const updatedProfile =
        cleanedOfficerName && cleanedOfficerName !== profile.name
          ? { ...profile, name: cleanedOfficerName }
          : profile;
      const nextAccounts = [...accounts, updatedProfile];
      persistSessionAndAccounts(updatedProfile, nextAccounts, true);
      setAccountInitialRole(role);
      if (role !== 'seller' && pageView === 'seller-login') {
        navigateToStorefront();
      }
      setTrackedOrder(null);
      setExternalReceiptOrder(null);
      setAccountTab((prev) =>
        prev === 'history' || prev === 'settings' || prev === 'payments'
          ? prev
          : role === 'officer'
            ? 'history'
            : 'profile'
      );
      resumePendingOrderAfterCustomerLogin(role);
      return null;
    }

    const existsOtherRole = accounts.some(
      (acc) =>
        acc.userId.trim().toLowerCase() === normalizedId &&
        acc.passwordHash === candidateHash &&
        (acc.role ?? 'customer') !== role
    );
    return existsOtherRole ? 'wrong_role' : 'invalid';
  };

  const handleRegisterAccount = async (payload: RegisterPayload): Promise<string | null> => {
    if (payload.role === 'seller') {
      return 'officer_only';
    }
    const normalizedId = payload.userId.trim().toLowerCase();
    const duplicate = accounts.some(
      (acc) => acc.userId.trim().toLowerCase() === normalizedId
    );
    if (duplicate) {
      return 'taken';
    }

    const passwordHash = await hashPassword(payload.password);
    const newProfile: UserProfile = {
      ...DEFAULT_PROFILE,
      userId: payload.userId.trim(),
      passwordHash,
      role: payload.role,
      name: payload.name.trim(),
      farmName: payload.farmName?.trim() ?? '',
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      city: payload.city?.trim() ?? '',
      preferredLanguage: lang,
    };

    const nextAccounts = [...accounts, newProfile];
    persistSessionAndAccounts(newProfile, nextAccounts, true);
    setAccountInitialRole(payload.role);
    if (pageView === 'seller-login') {
      navigateToStorefront();
    }
    setTrackedOrder(null);
    setExternalReceiptOrder(null);
    setAccountTab((prev) =>
      prev === 'history' || prev === 'settings' || prev === 'payments'
        ? prev
        : payload.role === 'officer'
          ? 'history'
          : 'profile'
    );
    resumePendingOrderAfterCustomerLogin(payload.role);
    return null;
  };

  const findResetAccount = (userId: string, role: UserRole) => {
    const normalizedId = userId.trim().toLowerCase();
    const matchedIdx = accounts.findIndex(
      (acc) =>
        acc.userId.trim().toLowerCase() === normalizedId &&
        (acc.role ?? 'customer') === role
    );

    const targetAccount =
      matchedIdx >= 0
        ? accounts[matchedIdx]
        : profile.userId &&
            profile.userId.trim().toLowerCase() === normalizedId &&
            (profile.role ?? 'customer') === role
          ? profile
          : null;

    return { normalizedId, matchedIdx, targetAccount };
  };

  const verifyResetContactMatch = (
    targetAccount: UserProfile,
    normalizedId: string,
    role: UserRole,
    channel: OtpChannel,
    contact: string
  ): 'phone_mismatch' | 'email_not_registered' | 'email_mismatch' | null => {
    if (channel === 'phone') {
      const inputDigits = contact.replace(/\D/g, '').slice(-10);
      const storedDigits = targetAccount.phone.replace(/\D/g, '').slice(-10);
      const matchesStored = Boolean(storedDigits) && storedDigits === inputDigits;
      const matchesDefaultStorePhone =
        ((normalizedId === 'officer' && role === 'officer') ||
          (normalizedId === 'seller' && role === 'seller')) &&
        inputDigits === STORE_INFO.phoneRaw.slice(-10);

      if (!matchesStored && !matchesDefaultStorePhone) {
        return 'phone_mismatch';
      }
      return null;
    }

    const storedEmail = targetAccount.email.trim().toLowerCase();
    if (!storedEmail) {
      return 'email_not_registered';
    }
    if (storedEmail !== contact.trim().toLowerCase()) {
      return 'email_mismatch';
    }
    return null;
  };

  const handleSendResetOtp = (payload: SendResetOtpPayload): SendResetOtpResult => {
    const { normalizedId, targetAccount } = findResetAccount(payload.userId, payload.role);
    if (!targetAccount) {
      return { ok: false, error: 'not_found' };
    }

    const contactErr = verifyResetContactMatch(
      targetAccount,
      normalizedId,
      payload.role,
      payload.channel,
      payload.contact
    );
    if (contactErr) {
      return { ok: false, error: contactErr };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 5 * 60 * 1000;

    setPendingResetOtp({
      userId: normalizedId,
      role: payload.role,
      channel: payload.channel,
      code,
      expiresAt,
    });

    let maskedTarget = '';
    if (payload.channel === 'phone') {
      const digits = payload.contact.replace(/\D/g, '').slice(-10);
      maskedTarget = `••••••${digits.slice(-4)}`;
    } else {
      const [localPart = '', domainPart = ''] = payload.contact.trim().split('@');
      const visiblePrefix = localPart.slice(0, Math.min(2, localPart.length));
      maskedTarget = `${visiblePrefix}***@${domainPart}`;
    }

    return {
      ok: true,
      maskedTarget,
      otpCode: code,
      expiresAt,
    };
  };

  const handleResetPassword = async (
    payload: ResetPasswordPayload
  ): Promise<string | null> => {
    const { normalizedId, matchedIdx, targetAccount } = findResetAccount(
      payload.userId,
      payload.role
    );

    if (!targetAccount) {
      return 'not_found';
    }

    const contactErr = verifyResetContactMatch(
      targetAccount,
      normalizedId,
      payload.role,
      payload.channel,
      payload.contact
    );
    if (contactErr) {
      return contactErr;
    }

    if (
      !pendingResetOtp ||
      pendingResetOtp.userId !== normalizedId ||
      pendingResetOtp.role !== payload.role ||
      pendingResetOtp.channel !== payload.channel ||
      Date.now() > pendingResetOtp.expiresAt
    ) {
      return 'otp_expired';
    }

    if (payload.otp.trim() !== pendingResetOtp.code) {
      return 'otp_invalid';
    }

    const nextHash = await hashPassword(payload.newPassword);
    const updatedAccount: UserProfile = {
      ...targetAccount,
      passwordHash: nextHash,
    };

    const nextAccounts =
      matchedIdx >= 0
        ? accounts.map((acc, idx) => (idx === matchedIdx ? updatedAccount : acc))
        : [...accounts, updatedAccount];

    setAccounts(nextAccounts);
    if (profile.userId.trim().toLowerCase() === normalizedId) {
      setProfile(updatedAccount);
      try {
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedAccount));
      } catch {
        // Ignore quota errors
      }
    }
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
    } catch {
      // Ignore quota errors
    }
    setPendingResetOtp(null);
    return null;
  };

  const handleAddOfficer = async (
    payload: Omit<RegisterPayload, 'role'>
  ): Promise<string | null> => {
    const normalizedId = payload.userId.trim().toLowerCase();
    const duplicate = accounts.some(
      (acc) => acc.userId.trim().toLowerCase() === normalizedId
    );
    if (duplicate) {
      return 'taken';
    }

    const passwordHash = await hashPassword(payload.password);
    const newOfficer: UserProfile = {
      ...DEFAULT_PROFILE,
      userId: payload.userId.trim(),
      passwordHash,
      role: 'officer',
      addedBy: profile.userId || STORE_INFO.ownerName,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      city: 'Yercaud',
      pincode: '636601',
      preferredLanguage: lang,
    };

    const nextAccounts = [...accounts, newOfficer];
    setAccounts(nextAccounts);
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
    } catch {
      // Ignore storage quota issues
    }
    return null;
  };

  const handleRemoveOfficer = (userIdToRemove: string) => {
    const normalizedRemove = userIdToRemove.trim().toLowerCase();
    if (normalizedRemove === profile.userId.trim().toLowerCase()) {
      return;
    }

    const remainingOfficers = accounts.filter(
      (acc) =>
        (acc.role ?? 'customer') === 'officer' &&
        acc.userId.trim().toLowerCase() !== normalizedRemove
    );
    if (remainingOfficers.length === 0) {
      return;
    }

    const nextAccounts = accounts.filter(
      (acc) => acc.userId.trim().toLowerCase() !== normalizedRemove
    );
    setAccounts(nextAccounts);
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleAddSeller = async (
    payload: Omit<RegisterPayload, 'role'>
  ): Promise<string | null> => {
    if (!isSignedIn || profile.role !== 'officer') {
      return 'officer_only';
    }
    const normalizedId = payload.userId.trim().toLowerCase();
    const duplicate = accounts.some(
      (acc) => acc.userId.trim().toLowerCase() === normalizedId
    );
    if (duplicate) {
      return 'taken';
    }

    const passwordHash = await hashPassword(payload.password);
    const newSeller: UserProfile = {
      ...DEFAULT_PROFILE,
      userId: payload.userId.trim(),
      passwordHash,
      role: 'seller',
      addedBy: profile.userId || STORE_INFO.ownerName,
      name: payload.name.trim(),
      farmName: payload.farmName?.trim() || `${payload.name.trim()} Farm`,
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      city: payload.city?.trim() || 'Yercaud, Salem',
      pincode: '636601',
      preferredLanguage: lang,
    };

    const nextAccounts = [...accounts, newSeller];
    setAccounts(nextAccounts);
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
    } catch {
      // Ignore storage quota issues
    }
    return null;
  };

  const handleRemoveSeller = (userIdToRemove: string) => {
    if (!isSignedIn || profile.role !== 'officer') {
      return;
    }
    const normalizedRemove = userIdToRemove.trim().toLowerCase();
    const remainingSellers = accounts.filter(
      (acc) =>
        acc.role === 'seller' &&
        acc.userId.trim().toLowerCase() !== normalizedRemove
    );
    if (remainingSellers.length === 0) {
      return;
    }

    const nextAccounts = accounts.filter(
      (acc) => acc.userId.trim().toLowerCase() !== normalizedRemove
    );
    setAccounts(nextAccounts);
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleQuickContinue = () => {
    setIsSignedIn(true);
    setAccountTab((prev) =>
      prev === 'history' || prev === 'settings' || prev === 'payments' ? prev : 'profile'
    );
    if (profile.preferredLanguage === 'en' || profile.preferredLanguage === 'ta') {
      setLang(profile.preferredLanguage);
    }
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, 'true');
    } catch {
      // Ignore
    }
    resumePendingOrderAfterCustomerLogin(profile.role ?? 'customer');
  };

  const handleSaveProfile = async (
    nextProfile: UserProfile,
    newPassword?: string
  ): Promise<string | null> => {
    const oldId = profile.userId.trim().toLowerCase();
    const nextId = nextProfile.userId.trim().toLowerCase();

    if (nextId !== oldId) {
      const taken = accounts.some(
        (acc) => acc.userId.trim().toLowerCase() === nextId
      );
      if (taken) {
        return 'taken';
      }
    }

    const nextHash = newPassword ? await hashPassword(newPassword) : nextProfile.passwordHash;
    const finalized: UserProfile = {
      ...nextProfile,
      passwordHash: nextHash,
    };

    const existingIdx = accounts.findIndex(
      (acc) => acc.userId.trim().toLowerCase() === oldId
    );
    const nextAccounts =
      existingIdx >= 0
        ? accounts.map((acc, i) => (i === existingIdx ? finalized : acc))
        : [...accounts, finalized];

    persistSessionAndAccounts(finalized, nextAccounts, true);
    setLang(finalized.preferredLanguage);

    if (oldId && nextId && oldId !== nextId) {
      setOrderHistory((prev) => {
        let changed = false;
        const next = prev.map((order) => {
          if (order.customerUserId?.trim().toLowerCase() === oldId) {
            changed = true;
            return {
              ...order,
              customerUserId: finalized.userId.trim(),
              customerEmail: finalized.email.trim() || order.customerEmail,
            };
          }
          return order;
        });
        if (!changed) return prev;
        try {
          window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    }
    return null;
  };

  const rotateGuestSession = () => {
    const fresh = createGuestSessionId();
    setGuestSessionId(fresh);
    try {
      window.localStorage.setItem(GUEST_SESSION_STORAGE_KEY, fresh);
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleLogout = () => {
    setIsSignedIn(false);
    setAccountTab('profile');
    setTrackedOrder(null);
    setExternalReceiptOrder(null);
    rotateGuestSession();
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, 'false');
    } catch {
      // Ignore
    }
  };

  const handleClearSavedProfile = () => {
    const remainingAccounts = accounts.filter(
      (acc) => acc.userId.trim().toLowerCase() !== profile.userId.trim().toLowerCase()
    );
    setProfile(DEFAULT_PROFILE);
    setAccounts(remainingAccounts);
    setHasLegacySavedProfile(false);
    setIsSignedIn(false);
    setAccountTab('profile');
    setTrackedOrder(null);
    setExternalReceiptOrder(null);
    rotateGuestSession();
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(remainingAccounts));
      window.localStorage.setItem(SESSION_STORAGE_KEY, 'false');
    } catch {
      // Ignore
    }
  };

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    if (isSignedIn) {
      const updated = { ...profile, preferredLanguage: nextLang };
      const nextAccounts = accounts.map((acc) =>
        acc.userId.trim().toLowerCase() === profile.userId.trim().toLowerCase()
          ? updated
          : acc
      );
      persistSessionAndAccounts(updated, nextAccounts, true);
    }
  };

  const handleSelectPaymentMode = (mode: PaymentAppMode) => {
    setSelectedPaymentMode(mode);
    setInitialPaymentMode(mode);
    try {
      window.localStorage.setItem(
        PAYMENT_PREF_STORAGE_KEY,
        JSON.stringify({ mode, upiId: savedUpiId })
      );
    } catch {
      // Ignore storage quota error
    }
    if (isSignedIn) {
      const updated: UserProfile = { ...profile, preferredPaymentMode: mode };
      const nextAccounts = accounts.map((acc) =>
        acc.userId.trim().toLowerCase() === profile.userId.trim().toLowerCase()
          ? updated
          : acc
      );
      persistSessionAndAccounts(updated, nextAccounts, true);
    }
  };

  const handleSavePaymentPreference = (mode: PaymentAppMode, upiId: string) => {
    const cleanedUpi = upiId.trim();
    setSelectedPaymentMode(mode);
    setInitialPaymentMode(mode);
    setSavedUpiId(cleanedUpi);
    try {
      window.localStorage.setItem(
        PAYMENT_PREF_STORAGE_KEY,
        JSON.stringify({ mode, upiId: cleanedUpi })
      );
    } catch {
      // Ignore storage quota error
    }
    if (isSignedIn) {
      const updated: UserProfile = {
        ...profile,
        preferredPaymentMode: mode,
        savedUpiId: cleanedUpi,
      };
      const nextAccounts = accounts.map((acc) =>
        acc.userId.trim().toLowerCase() === profile.userId.trim().toLowerCase()
          ? updated
          : acc
      );
      persistSessionAndAccounts(updated, nextAccounts, true);
    }
  };

  const handleGoToPaymentSection = () => {
    setAccountOpen(false);
    setDrawerOpen(false);
    setHelpOpen(false);
    window.setTimeout(() => {
      const targetId = bagCount > 0 ? 'payment' : 'harvest';
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const handleRecordOrder = (order: OrderRecord) => {
    const resolvedTracking =
      order.trackingNumber && order.trackingNumber.trim()
        ? order.trackingNumber.trim()
        : resolveTrackingNumber(order);

    const attributedOrder: OrderRecord = isSignedIn
      ? {
          ...order,
          trackingNumber: resolvedTracking,
          customerUserId:
            order.customerUserId ?? (profile.userId.trim() ? profile.userId.trim() : undefined),
          customerEmail:
            order.customerEmail ?? (profile.email.trim() ? profile.email.trim() : undefined),
          customerRegisteredPhone:
            order.customerRegisteredPhone ??
            (profile.phone.trim() ? profile.phone.trim() : undefined),
        }
      : {
          ...order,
          trackingNumber: resolvedTracking,
          guestSessionId: order.guestSessionId ?? guestSessionId,
        };

    setOrderHistory((prev) => {
      const exists = prev.some((existing) => existing.id === attributedOrder.id);
      const next = exists
        ? prev.map((existing) => (existing.id === attributedOrder.id ? attributedOrder : existing))
        : [attributedOrder, ...prev];
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleMarkReceiptGenerated = (orderId: string) => {
    setOrderHistory((prev) => {
      let changed = false;
      const next = prev.map((order) => {
        if (
          order.id === orderId &&
          (order.paymentStatus ?? 'Paid') === 'Paid' &&
          order.receiptStatus !== 'Generated'
        ) {
          changed = true;
          return {
            ...order,
            receiptStatus: 'Generated' as const,
            receiptGeneratedAt: new Date().toISOString(),
          };
        }
        return order;
      });
      if (!changed) return prev;
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleConfirmOrderPayment = (orderId: string) => {
    setOrderHistory((prev) => {
      const nowIso = new Date().toISOString();
      const next = prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              paymentStatus: 'Paid' as const,
              paidAt: order.paidAt || nowIso,
              receiptStatus: 'Generated' as const,
              receiptGeneratedAt: nowIso,
            }
          : order
      );
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    const pendingOrders = orderHistory.filter(
      (o) => (o.paymentStatus ?? 'Paid') === 'Paid' && o.receiptStatus === 'Generating'
    );
    if (pendingOrders.length === 0) return;

    const timers = pendingOrders.map((order) => {
      const paidMs = order.paidAt ? new Date(order.paidAt).getTime() : Date.now();
      const elapsedMs = Date.now() - (Number.isNaN(paidMs) ? Date.now() : paidMs);
      const remainingMs = Math.max(0, 5000 - elapsedMs);
      return window.setTimeout(() => {
        handleMarkReceiptGenerated(order.id);
      }, remainingMs);
    });

    return () => {
      timers.forEach((tId) => window.clearTimeout(tId));
    };
  }, [orderHistory]);

  useEffect(() => {
    if (!pendingTrackId || visibleOrdersForTracking.length === 0) return;
    const normalized = pendingTrackId.trim().replace(/^#/, '').toLowerCase();
    const compact = normalized.replace(/[^a-z0-9]/g, '');
    const matched = visibleOrdersForTracking.find((o) => {
      const trk = resolveTrackingNumber(o).toLowerCase();
      return (
        o.id.toLowerCase() === normalized ||
        trk === normalized ||
        (compact.length > 0 && trk.replace(/[^a-z0-9]/g, '') === compact)
      );
    });
    if (matched) {
      setTrackedOrder(matched);
      setPendingTrackId(null);
    }
  }, [pendingTrackId, visibleOrdersForTracking]);

  const handleTrackCustomerOrderQuery = (rawQuery: string): OrderRecord | null => {
    const normalized = rawQuery.trim().replace(/^#/, '').toLowerCase();
    if (!normalized) return null;
    const compact = normalized.replace(/[^a-z0-9]/g, '');
    const matched =
      visibleOrdersForTracking.find((o) => {
        const trk = resolveTrackingNumber(o).toLowerCase();
        const orderId = o.id.toLowerCase();
        const receiptId = (o.receiptNo ?? '').toLowerCase();
        return (
          trk === normalized ||
          orderId === normalized ||
          receiptId === normalized ||
          (compact.length > 0 &&
            (trk.replace(/[^a-z0-9]/g, '') === compact ||
              orderId.replace(/[^a-z0-9]/g, '') === compact))
        );
      }) ?? null;
    if (matched) {
      setTrackedOrder(matched);
      setTrackModalOpen(true);
    }
    return matched;
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    setOrderHistory((prev) => {
      const nowIso = new Date().toISOString();
      const next = prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              orderStatus: nextStatus,
              deliveredAt: nextStatus === 'Delivered' ? order.deliveredAt ?? nowIso : undefined,
            }
          : order
      );
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleReorder = (order: OrderRecord) => {
    const nextBag: Record<string, number> = {};
    for (const item of order.items) {
      const product = products.find((p) => p.id === item.productId);
      if (item.qty > 0 && product && product.inStock !== false) {
        nextBag[item.productId] = (nextBag[item.productId] ?? 0) + item.qty;
      }
    }
    setBag(nextBag);
    setAccountOpen(false);
    setDrawerOpen(true);
  };

  const handleClearHistory = () => {
    if (isOfficer) {
      setOrderHistory([]);
      try {
        window.localStorage.removeItem(ORDERS_STORAGE_KEY);
      } catch {
        // Ignore
      }
      return;
    }

    setOrderHistory((prev) => {
      const next = prev.filter(
        (order) =>
          !doesOrderBelongToCustomer(order, {
            isSignedIn,
            profile,
            guestSessionId,
          })
      );
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleClearActiveOrders = () => {
    setOrderHistory((prev) => {
      const next = prev.filter((order) => (order.orderStatus ?? 'Pending') === 'Delivered');
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleClearDeliveredOrders = () => {
    setOrderHistory((prev) => {
      const next = prev.filter((order) => (order.orderStatus ?? 'Pending') !== 'Delivered');
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const persistProducts = (nextProducts: Product[]) => {
    setProducts(nextProducts);
    try {
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(nextProducts));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleAddProduct = (payload: AddProductPayload) => {
    const slug = payload.nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24);
    const id = `${slug || 'item'}-${Date.now().toString(36).slice(-4)}`;
    const isProduce = payload.category === 'produce';
    const categoryLabel = isProduce
      ? { en: 'Fresh Produce', ta: 'புதிய காய்கறிகள்' }
      : { en: 'Estate Pantry', ta: 'தோட்ட மளிகை' };
    const defaultDescEn = isProduce
      ? 'Fresh organic harvest from Yercaud hills.'
      : 'Pure natural estate produce from Yercaud.';
    const defaultDescTa = isProduce
      ? 'ஏற்காடு மலையிலிருந்து புதிய இயற்கை விளைச்சல்.'
      : 'ஏற்காட்டிலிருந்து சுத்தமான இயற்கை தயாரிப்பு.';

    const unitMapTa: Record<string, string> = {
      '500g': '500 கிராம்',
      '1kg': '1 கிலோ',
      '2kg': '2 கிலோ',
    };
    const localizedUnitTa = unitMapTa[payload.unitEn.trim().toLowerCase()] ?? payload.unitEn;

    const newProduct: Product = {
      id,
      category: payload.category,
      categoryLabel,
      name: {
        en: payload.nameEn,
        ta: payload.nameTa || payload.nameEn,
      },
      unit: {
        en: payload.unitEn,
        ta: localizedUnitTa,
      },
      description: {
        en: payload.descriptionEn || defaultDescEn,
        ta: payload.descriptionEn || defaultDescTa,
      },
      oldPrice: payload.oldPrice,
      newPrice: payload.newPrice,
      offerNote: storeOffers.offersCancelled
        ? { en: '', ta: '' }
        : {
            en: storeOffers.productOfferBadge.en || 'Buy 1 Get 1 Free + 20% Off',
            ta: storeOffers.productOfferBadge.ta || '1 வாங்கினால் 1 இலவசம் + 20% தள்ளுபடி',
          },
      whatsappText: `Hi, I want to order ${payload.nameEn} (${payload.unitEn}) - Rs ${payload.newPrice}`,
      image: payload.image,
      imageAlt: `${payload.nameEn} from NATURAL ORGANICS Yercaud`,
      inStock: payload.inStock,
    };

    persistProducts([newProduct, ...products]);
  };

  const handleRemoveProduct = (productId: string) => {
    persistProducts(products.filter((p) => p.id !== productId));
    setBag((prev) => {
      if (!(productId in prev)) return prev;
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  };

  const handleSetProductStock = (productId: string, inStock: boolean) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    if ((target.inStock !== false) === inStock) return;
    persistProducts(
      products.map((p) => (p.id === productId ? { ...p, inStock } : p))
    );
    if (!inStock) {
      setBag((prev) => {
        if (!(productId in prev)) return prev;
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      });
    }
  };

  const handleUpdateProductPrice = (
    productId: string,
    newPrice: number,
    oldPrice: number
  ) => {
    const cleanNew = Math.max(1, Math.round(newPrice));
    const cleanOld = Math.max(cleanNew, Math.round(oldPrice));
    persistProducts(
      products.map((p) =>
        p.id === productId
          ? {
              ...p,
              newPrice: cleanNew,
              oldPrice: cleanOld,
              whatsappText: /Rs\s*\d+/i.test(p.whatsappText)
                ? p.whatsappText.replace(/Rs\s*\d+/i, `Rs ${cleanNew}`)
                : p.whatsappText,
            }
          : p
      )
    );
  };

  const handleUpdateProductOffer = (
    productId: string,
    payload: {
      newPrice: number;
      oldPrice: number;
      offerNoteEn: string;
      offerNoteTa: string;
    }
  ) => {
    const cleanNew = Math.max(1, Math.round(payload.newPrice));
    const cleanOld = Math.max(cleanNew, Math.round(payload.oldPrice));
    const cleanEn = payload.offerNoteEn.trim();
    const cleanTa = payload.offerNoteTa.trim() || cleanEn;

    persistProducts(
      products.map((p) =>
        p.id === productId
          ? {
              ...p,
              newPrice: cleanNew,
              oldPrice: cleanOld,
              offerNote: {
                en: cleanEn,
                ta: cleanTa,
              },
              whatsappText: /Rs\s*\d+/i.test(p.whatsappText)
                ? p.whatsappText.replace(/Rs\s*\d+/i, `Rs ${cleanNew}`)
                : p.whatsappText,
            }
          : p
      )
    );
  };

  const handleCancelProductOffer = (productId: string) => {
    if (!isOfficer) return;
    persistProducts(
      products.map((p) => {
        if (p.id !== productId) return p;
        const regularPrice = Math.max(p.oldPrice, p.newPrice);
        return {
          ...p,
          oldPrice: regularPrice,
          newPrice: regularPrice,
          offerNote: { en: '', ta: '' },
          whatsappText: /Rs\s*\d+/i.test(p.whatsappText)
            ? p.whatsappText.replace(/Rs\s*\d+/i, `Rs ${regularPrice}`)
            : p.whatsappText,
        };
      })
    );
  };

  const handleSaveStoreOffers = (nextOffers: StoreOfferDetails) => {
    if (!isOfficer) return;
    const normalized: StoreOfferDetails = {
      ...nextOffers,
      offersCancelled: false,
    };
    setStoreOffers(normalized);
    setBannerVisible(normalized.bannerEnabled);
    try {
      window.localStorage.setItem(STORE_OFFERS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleCancelStoreOffers = () => {
    if (!isOfficer) return;
    const cancelledOffers: StoreOfferDetails = {
      offersCancelled: true,
      bannerEnabled: false,
      bannerText: { en: '', ta: '' },
      firstPurchaseLabel: { en: '', ta: '' },
      firstPurchaseValue: { en: '', ta: '' },
      launchOfferLabel: { en: '', ta: '' },
      launchOfferValue: { en: '', ta: '' },
      productOfferBadge: { en: '', ta: '' },
      checkoutOfferSummary: { en: '', ta: '' },
      heroOfferNote: { en: '', ta: '' },
    };
    setStoreOffers(cancelledOffers);
    setBannerVisible(false);
    try {
      window.localStorage.setItem(STORE_OFFERS_STORAGE_KEY, JSON.stringify(cancelledOffers));
    } catch {
      // Ignore storage quota errors
    }
    persistProducts(
      products.map((p) => {
        const regularPrice = Math.max(p.oldPrice, p.newPrice);
        return {
          ...p,
          oldPrice: regularPrice,
          newPrice: regularPrice,
          offerNote: { en: '', ta: '' },
          whatsappText: /Rs\s*\d+/i.test(p.whatsappText)
            ? p.whatsappText.replace(/Rs\s*\d+/i, `Rs ${regularPrice}`)
            : p.whatsappText,
        };
      })
    );
  };

  const handleResetStoreOffers = () => {
    if (!isOfficer) return;
    setStoreOffers(DEFAULT_STORE_OFFERS);
    setBannerVisible(DEFAULT_STORE_OFFERS.bannerEnabled);
    try {
      window.localStorage.setItem(
        STORE_OFFERS_STORAGE_KEY,
        JSON.stringify(DEFAULT_STORE_OFFERS)
      );
    } catch {
      // Ignore storage quota errors
    }
    persistProducts(
      products.map((p) => {
        const base = PRODUCTS.find((def) => def.id === p.id);
        if (base) {
          return {
            ...p,
            oldPrice: base.oldPrice,
            newPrice: base.newPrice,
            offerNote: { ...base.offerNote },
            whatsappText: base.whatsappText,
          };
        }
        return {
          ...p,
          offerNote: {
            en: p.offerNote.en || DEFAULT_STORE_OFFERS.productOfferBadge.en,
            ta: p.offerNote.ta || DEFAULT_STORE_OFFERS.productOfferBadge.ta,
          },
        };
      })
    );
  };

  const handleApplyOfferBadgeToAllProducts = (badge: { en: string; ta: string }) => {
    if (!isOfficer) return;
    const cleanEn = badge.en.trim();
    const cleanTa = badge.ta.trim() || cleanEn;
    if (!cleanEn) return;
    persistProducts(
      products.map((p) => ({
        ...p,
        offerNote: {
          en: cleanEn,
          ta: cleanTa,
        },
      }))
    );
  };

  const handleRestoreDefaultProducts = () => {
    persistProducts(PRODUCTS);
  };

  const bagCount = useMemo(
    () => Object.values(bag).reduce((sum, count) => sum + count, 0),
    [bag]
  );

  const bagTotal = useMemo(
    () =>
      products.reduce(
        (sum, product) => sum + product.newPrice * (bag[product.id] ?? 0),
        0
      ),
    [bag, products]
  );

  const handleAdd = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target || target.inStock === false) return;
    if (!isSignedIn) {
      promptLoginFirstForOrder({ intent: 'add', productId });
      return;
    }
    setBag((prev) => ({
      ...prev,
      [productId]: (prev[productId] ?? 0) + 1,
    }));
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setBag((prev) => {
      const next = (prev[productId] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleClearBag = () => {
    setBag({});
  };

  const openPaymentTransactionForBag = () => {
    const activeMode: PaymentAppMode =
      isSignedIn && profile.preferredPaymentMode
        ? profile.preferredPaymentMode
        : selectedPaymentMode;
    const resolvedChannel: GatewayChannel = activeMode === 'cod' ? 'cod' : 'upi';
    const resolvedUpiApp: 'gpay' | 'phonepe' | 'paytm' | 'bhim' =
      activeMode === 'phonepe'
        ? 'phonepe'
        : activeMode === 'others'
          ? 'paytm'
          : 'gpay';

    setDrawerOpen(false);
    setAccountOpen(false);
    setHelpOpen(false);
    setGatewayChannel(resolvedChannel);
    setGatewayUpiApp(resolvedUpiApp);
    setGatewayPrefill(null);
    setGatewayOpen(true);
  };

  const handleStartOrderConfirm = () => {
    if (!isSignedIn) {
      promptLoginFirstForOrder({ intent: 'checkout' });
      return;
    }
    setDrawerOpen(false);
    setAccountOpen(false);
    setHelpOpen(false);
    setConfirmModalOpen(true);
  };

  const handleOrderProductNow = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target || target.inStock === false) return;
    if (!isSignedIn) {
      promptLoginFirstForOrder({ intent: 'order', productId });
      return;
    }
    setBag((prev) => {
      if ((prev[productId] ?? 0) > 0) return prev;
      return { ...prev, [productId]: 1 };
    });
    handleStartOrderConfirm();
  };

  const officerAccounts = useMemo(
    () => accounts.filter((acc) => (acc.role ?? 'customer') === 'officer'),
    [accounts]
  );

  const sellerAccounts = useMemo(
    () => accounts.filter((acc) => acc.role === 'seller'),
    [accounts]
  );

  const customerAccounts = useMemo(
    () => accounts.filter((acc) => (acc.role ?? 'customer') === 'customer'),
    [accounts]
  );

  if (pageView === 'seller-login' && (!isSignedIn || isSeller)) {
    return (
      <>
        <SellerLoginPage
          lang={lang}
          isSignedIn={isSignedIn}
          profile={profile}
          sellerAccounts={sellerAccounts}
          customerAccounts={customerAccounts}
          products={products}
          orderHistory={orderHistory}
          onChangeLang={handleChangeLang}
          onBackToStore={navigateToStorefront}
          onOpenHelp={() => setHelpOpen(true)}
          onSignInCredentials={(userId, password, role) =>
            handleSignInCredentials(userId, password, role)
          }
          onSendResetOtp={handleSendResetOtp}
          onResetPassword={handleResetPassword}
          onSaveProfile={handleSaveProfile}
          onLogout={handleLogout}
          onAddProduct={handleAddProduct}
          onRemoveProduct={handleRemoveProduct}
          onSetProductStock={handleSetProductStock}
          onUpdateProductPrice={handleUpdateProductPrice}
          onRestoreDefaultProducts={handleRestoreDefaultProducts}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onConfirmOrderPayment={handleConfirmOrderPayment}
          onMarkReceiptGenerated={handleMarkReceiptGenerated}
        />

        <HelpDrawer
          open={helpOpen}
          lang={lang}
          onClose={() => setHelpOpen(false)}
          onOpenMyOrders={() => {
            setHelpOpen(false);
            navigateToStorefront();
            openAccountAtTab('history', isSignedIn ? profile.role : 'customer');
          }}
          onOpenSettings={() => {
            setHelpOpen(false);
            navigateToStorefront();
            openAccountAtTab('settings', isSignedIn ? profile.role : 'customer');
          }}
          onOpenPayments={() => {
            setHelpOpen(false);
            navigateToStorefront();
            openAccountAtTab('payments', isSignedIn ? profile.role : 'customer');
          }}
        />

        <PWAInstallAutoPrompt lang={lang} />
        <OfflineIndicator lang={lang} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-[#141A15]">
      {storeOffers.bannerEnabled && bannerVisible && (
        <div className="border-b border-[#143D24] bg-[#143D24] text-white">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-2 text-xs font-medium sm:px-6 lg:px-8">
            <p className="truncate">{storeOffers.bannerText[lang] || COPY[lang].banner}</p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <Header
        lang={lang}
        bagCount={bagCount}
        orderCount={isOfficer ? orderHistory.length : customerOrders.length}
        isSignedIn={isSignedIn}
        isOfficer={isOfficer}
        isSeller={isSeller}
        userName={profile.name}
        userId={profile.userId}
        onChangeLang={handleChangeLang}
        onGoHome={handleGoHome}
        onOpenMyOrders={() =>
          openAccountAtTab('history', isSignedIn ? profile.role : 'customer')
        }
        onOpenProfile={() =>
          openAccountAtTab('profile', isSignedIn ? profile.role : 'customer')
        }
        onOpenSettings={() =>
          openAccountAtTab('settings', isSignedIn ? profile.role : 'customer')
        }
        onOpenHelp={() => {
          setDrawerOpen(false);
          setAccountOpen(false);
          setHelpOpen(true);
        }}
        onOpenCustomerLogin={() =>
          openAccountAtTab(isOfficer ? 'history' : 'profile', isSignedIn ? profile.role : 'customer')
        }
        onOpenOfficerLogin={() =>
          openAccountAtTab(isOfficer ? 'history' : 'profile', isSignedIn ? profile.role : 'officer')
        }
        onOpenSellerLogin={navigateToSellerLogin}
        onOpenCustomerProfile={() => setCustomerProfileOpen(true)}
        onOpenTrackStatus={() => {
          setTrackedOrder((prev) => prev ?? visibleOrdersForTracking[0] ?? null);
          setTrackModalOpen(true);
        }}
        onOpenBag={() => {
          setStartInPaymentMode(false);
          setInitialPaymentMode(
            isSignedIn && profile.preferredPaymentMode
              ? profile.preferredPaymentMode
              : selectedPaymentMode
          );
          setDrawerOpen(true);
        }}
      />

      <main>
        <Hero lang={lang} storeOffers={storeOffers} />

        <ProductGrid
          lang={lang}
          products={products}
          storeOffers={storeOffers}
          bag={bag}
          bagCount={bagCount}
          bagTotal={bagTotal}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onAdd={handleAdd}
          onUpdateQty={handleUpdateQty}
          onOrderNow={handleOrderProductNow}
          onProceedToPayment={handleStartOrderConfirm}
        />

        {bagCount > 0 && (
          <PaymentSection
            lang={lang}
            bagCount={bagCount}
            bagTotal={bagTotal}
            selectedMode={selectedPaymentMode}
            savedUpiId={savedUpiId}
            onSelectMode={handleSelectPaymentMode}
            onSavePaymentPreference={handleSavePaymentPreference}
            onOpenOrderCheckout={handleStartOrderConfirm}
            onOpenPaymentReceipt={(mode, otherType) => {
              if (!isSignedIn) {
                promptLoginFirstForOrder({ intent: 'checkout' });
                return;
              }
              setInitialPaymentMode(mode);
              setInitialOtherPaymentType(otherType ?? 'paytm');
              setStartInPaymentMode(true);
              setDrawerOpen(true);
            }}
            onOpenGateway={(channel, upiApp) => {
              if (!isSignedIn) {
                promptLoginFirstForOrder({ intent: 'checkout' });
                return;
              }
              setGatewayChannel(channel);
              setGatewayUpiApp(upiApp ?? 'gpay');
              setGatewayPrefill(null);
              setGatewayOpen(true);
            }}
          />
        )}

        <EstateStory lang={lang} />
      </main>

      <Footer
        lang={lang}
        hasSelectedProducts={bagCount > 0}
        onOpenSellerLogin={isSignedIn ? undefined : navigateToSellerLogin}
      />

      {/* Mobile Bottom Action Bar (<= 48px height, well within 15% mobile sticky cap) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE2D4] bg-white/95 backdrop-blur-sm md:hidden">
        <div className="flex h-12 items-center justify-between gap-3 px-4">
          {bagCount > 0 ? (
            <button
              type="button"
              onClick={handleStartOrderConfirm}
              className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 text-xs font-semibold text-white"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {COPY[lang].catalog.nextStepPaymentBtn} ({bagCount}) · Rs {bagTotal}
              </span>
            </button>
          ) : (
            <a
              href={STORE_INFO.whatsappBaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 text-xs font-semibold text-white"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                WhatsApp · {STORE_INFO.whatsappDisplay}
              </span>
            </a>
          )}
        </div>
      </div>

      <CartDrawer
        open={drawerOpen}
        lang={lang}
        products={products}
        storeOffers={storeOffers}
        bag={bag}
        startInPaymentMode={startInPaymentMode}
        initialPaymentMode={initialPaymentMode}
        initialOtherPaymentType={initialOtherPaymentType}
        externalReceiptOrder={externalReceiptOrder}
        isSignedIn={isSignedIn}
        profile={profile}
        onClose={() => {
          setDrawerOpen(false);
          setStartInPaymentMode(false);
        }}
        onUpdateQty={handleUpdateQty}
        onClearBag={handleClearBag}
        onOpenSettings={() => openAccountAtTab('settings')}
        onOpenOrderHistory={() => openAccountAtTab('history')}
        onRecordOrder={handleRecordOrder}
        onMarkReceiptGenerated={handleMarkReceiptGenerated}
        onConsumeExternalReceipt={() => setExternalReceiptOrder(null)}
        onOpenGateway={(prefill) => {
          setDrawerOpen(false);
          setStartInPaymentMode(false);
          setGatewayChannel(prefill.channel);
          setGatewayUpiApp(prefill.upiApp ?? 'gpay');
          setGatewayPrefill({
            name: prefill.name,
            phone: prefill.phone,
            address: prefill.address,
          });
          setGatewayOpen(true);
        }}
        onTrackOrder={(order) => setTrackedOrder(order)}
        onRequireLogin={() => promptLoginFirstForOrder({ intent: 'checkout' })}
      />

      <LoginFirstPromptModal
        open={Boolean(loginFirstPrompt)}
        lang={lang}
        product={
          loginFirstPrompt?.productId
            ? products.find((p) => p.id === loginFirstPrompt.productId) ?? null
            : null
        }
        onGoToLogin={() => {
          const savedIntent = loginFirstPrompt;
          setLoginFirstPrompt(null);
          if (savedIntent) {
            setPendingOrderIntent(savedIntent);
            setShowOrderLoginBanner(true);
          }
          openAccountAtTab('profile', 'customer', true);
        }}
        onCancel={() => {
          setLoginFirstPrompt(null);
        }}
      />

      <OrderConfirmModal
        open={confirmModalOpen}
        lang={lang}
        products={products}
        bag={bag}
        onCancel={() => setConfirmModalOpen(false)}
        onProceedToPaymentGateway={() => {
          setConfirmModalOpen(false);
          openPaymentTransactionForBag();
        }}
      />

      <PaymentGatewayModal
        open={gatewayOpen}
        lang={lang}
        products={products}
        storeOffers={storeOffers}
        bag={bag}
        initialChannel={gatewayChannel}
        initialUpiApp={gatewayUpiApp}
        initialCustomerName={gatewayPrefill?.name}
        initialCustomerPhone={gatewayPrefill?.phone}
        initialCustomerAddress={gatewayPrefill?.address}
        isSignedIn={isSignedIn}
        profile={profile}
        onClose={() => {
          setGatewayOpen(false);
          setGatewayPrefill(null);
        }}
        onPaidRecorded={(order) => {
          handleRecordOrder(order);
          handleClearBag();
        }}
        onAuthorized={(order) => {
          handleRecordOrder(order);
          handleClearBag();
          setGatewayOpen(false);
          setGatewayPrefill(null);
          setExternalReceiptOrder(order);
          setStartInPaymentMode(false);
          setDrawerOpen(true);
        }}
        onCodConfirmed={(order) => {
          handleRecordOrder(order);
          handleClearBag();
        }}
        onViewHistory={() => openAccountAtTab('history')}
        onTrackOrder={(order) => setTrackedOrder(order)}
      />

      <AccountDrawer
        open={accountOpen}
        lang={lang}
        activeTab={accountTab}
        initialAuthRole={accountInitialRole}
        isSignedIn={isSignedIn}
        profile={profile}
        officerAccounts={officerAccounts}
        sellerAccounts={sellerAccounts}
        customerAccounts={customerAccounts}
        products={products}
        storeOffers={storeOffers}
        hasLegacySavedProfile={hasLegacySavedProfile}
        orderHistory={isOfficer ? orderHistory : customerOrders}
        loginToOrderNotice={showOrderLoginBanner}
        onClose={() => {
          setAccountOpen(false);
          setShowOrderLoginBanner(false);
          setPendingOrderIntent(null);
        }}
        onChangeTab={setAccountTab}
        onSignInCredentials={handleSignInCredentials}
        onRegisterAccount={handleRegisterAccount}
        onSendResetOtp={handleSendResetOtp}
        onResetPassword={handleResetPassword}
        onAddOfficer={handleAddOfficer}
        onRemoveOfficer={handleRemoveOfficer}
        onAddSeller={handleAddSeller}
        onRemoveSeller={handleRemoveSeller}
        onAddProduct={handleAddProduct}
        onRemoveProduct={handleRemoveProduct}
        onSetProductStock={handleSetProductStock}
        onUpdateProductPrice={handleUpdateProductPrice}
        onUpdateProductOffer={handleUpdateProductOffer}
        onCancelProductOffer={handleCancelProductOffer}
        onSaveStoreOffers={handleSaveStoreOffers}
        onCancelStoreOffers={handleCancelStoreOffers}
        onResetStoreOffers={handleResetStoreOffers}
        onApplyOfferBadgeToAllProducts={handleApplyOfferBadgeToAllProducts}
        onRestoreDefaultProducts={handleRestoreDefaultProducts}
        onQuickContinue={handleQuickContinue}
        onSaveProfile={handleSaveProfile}
        onLogout={handleLogout}
        onClearSavedProfile={handleClearSavedProfile}
        onChangeLang={handleChangeLang}
        onReorder={handleReorder}
        onClearHistory={handleClearHistory}
        onClearActiveOrders={handleClearActiveOrders}
        onClearDeliveredOrders={handleClearDeliveredOrders}
        onMarkReceiptGenerated={handleMarkReceiptGenerated}
        onConfirmOrderPayment={handleConfirmOrderPayment}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onGoToPaymentSection={handleGoToPaymentSection}
      />

      <HelpDrawer
        open={helpOpen}
        lang={lang}
        onClose={() => setHelpOpen(false)}
        onOpenMyOrders={() =>
          openAccountAtTab('history', isSignedIn ? profile.role : 'customer')
        }
        onOpenSettings={() =>
          openAccountAtTab('settings', isSignedIn ? profile.role : 'customer')
        }
        onOpenPayments={() =>
          openAccountAtTab('payments', isSignedIn ? profile.role : 'customer')
        }
      />

      <OrderStatusModal
        open={trackModalOpen || Boolean(trackedOrder)}
        order={
          trackedOrder
            ? visibleOrdersForTracking.find((o) => o.id === trackedOrder.id) ??
              (doesOrderBelongToCustomer(trackedOrder, {
                isSignedIn,
                profile,
                guestSessionId,
              }) || isOfficer
                ? trackedOrder
                : null)
            : null
        }
        recentOrders={visibleOrdersForTracking}
        lang={lang}
        registeredPhone={isSignedIn && profile.phone.trim() ? profile.phone.trim() : undefined}
        onTrackOrderByQuery={handleTrackCustomerOrderQuery}
        onSelectOrder={(order) => {
          setTrackedOrder(order);
          setTrackModalOpen(true);
        }}
        onClose={() => {
          setTrackedOrder(null);
          setTrackModalOpen(false);
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            if (url.searchParams.has('trackOrder')) {
              url.searchParams.delete('trackOrder');
              window.history.replaceState({}, '', url.toString());
            }
          }
        }}
        onOpenFullHistory={() =>
          openAccountAtTab('history', isSignedIn ? profile.role : 'customer')
        }
      />

      <CustomerProfileModal
        open={customerProfileOpen && !isOfficer && !isSeller}
        lang={lang}
        isCustomerSignedIn={isSignedIn && (profile.role ?? 'customer') === 'customer'}
        profile={profile}
        orderCount={customerOrders.length}
        onClose={() => setCustomerProfileOpen(false)}
        onOpenProfile={() => openAccountAtTab('profile', 'customer')}
        onOpenSettings={() => openAccountAtTab('settings', 'customer')}
        onOpenOrders={() => openAccountAtTab('history', 'customer')}
        onOpenPayments={() => openAccountAtTab('payments', 'customer')}
      />

      <PWAInstallAutoPrompt lang={lang} />
      <OfflineIndicator lang={lang} />
    </div>
  );
}
