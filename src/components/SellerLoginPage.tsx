import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  Trash2,
  Truck,
  Upload,
  User,
  Users,
} from 'lucide-react';
import {
  COPY,
  Language,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  STORE_INFO,
  UserProfile,
} from '../data/store';
import {
  AddProductPayload,
  OtpChannel,
  ResetPasswordPayload,
  SendResetOtpPayload,
  SendResetOtpResult,
} from './AccountDrawer';
import { resolveOrderRegisteredMobile, resolveTrackingNumber } from '../utils/receipt';
import { OrderStatusDispatchCard } from './OrderStatusDispatchCard';
import { UnitWeightPicker } from './UnitWeightPicker';

interface SellerLoginPageProps {
  lang: Language;
  isSignedIn: boolean;
  profile: UserProfile;
  sellerAccounts: UserProfile[];
  customerAccounts?: UserProfile[];
  products: Product[];
  orderHistory: OrderRecord[];
  onChangeLang: (lang: Language) => void;
  onBackToStore: (sectionId?: string) => void;
  onOpenHelp: () => void;
  onSignInCredentials: (
    userId: string,
    password: string,
    role: 'seller'
  ) => Promise<string | null>;
  onSendResetOtp: (payload: SendResetOtpPayload) => SendResetOtpResult;
  onResetPassword: (payload: ResetPasswordPayload) => Promise<string | null>;
  onSaveProfile: (nextProfile: UserProfile, newPassword?: string) => Promise<string | null>;
  onLogout: () => void;
  onAddProduct: (payload: AddProductPayload) => void;
  onRemoveProduct: (productId: string) => void;
  onSetProductStock: (productId: string, inStock: boolean) => void;
  onUpdateProductPrice: (productId: string, newPrice: number, oldPrice: number) => void;
  onRestoreDefaultProducts: () => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onConfirmOrderPayment: (orderId: string) => void;
  onMarkReceiptGenerated: (orderId: string) => void;
}

type SellerWorkspaceTab = 'products' | 'orders' | 'customers' | 'profile';

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function formatOrderDate(iso: string, lang: Language): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SellerLoginPage({
  lang,
  isSignedIn,
  profile,
  sellerAccounts,
  customerAccounts = [],
  products,
  orderHistory,
  onChangeLang,
  onBackToStore,
  onOpenHelp,
  onSignInCredentials,
  onSendResetOtp,
  onResetPassword,
  onSaveProfile,
  onLogout,
  onAddProduct,
  onRemoveProduct,
  onSetProductStock,
  onUpdateProductPrice,
  onRestoreDefaultProducts,
  onUpdateOrderStatus,
  onConfirmOrderPayment,
  onMarkReceiptGenerated,
}: SellerLoginPageProps) {
  const copy = COPY[lang];
  const sp = copy.sellerPage;
  const t = copy.account;
  const officerCopy = t.officer;

  const isSellerSignedIn = isSignedIn && profile.role === 'seller';

  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Auth states (Officer-only creation — Sign In & OTP Reset only on Seller Login page)
  const [authMode, setAuthMode] = useState<'signIn' | 'forgot'>('signIn');
  const [loginSellerId, setLoginSellerId] = useState(
    profile.role === 'seller' && profile.userId ? profile.userId : ''
  );
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // OTP Forgot password states
  const [resetSellerId, setResetSellerId] = useState('');
  const [resetChannel, setResetChannel] = useState<OtpChannel>('phone');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetPhone, setResetPhone] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtpInput, setResetOtpInput] = useState('');
  const [otpSentInfo, setOtpSentInfo] = useState<{
    maskedTarget: string;
    otpCode: string;
  } | null>(null);
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetNewPassword, setShowResetNewPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);
  const [resetSuccessNotice, setResetSuccessNotice] = useState(false);

  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Seller workspace states
  const [workspaceTab, setWorkspaceTab] = useState<SellerWorkspaceTab>('products');
  const [ordersSubtab, setOrdersSubtab] = useState<'active' | 'delivered'>('active');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [customerListSearch, setCustomerListSearch] = useState('');
  const [customerStatusFilter, setCustomerStatusFilter] = useState<'all' | OrderStatus>('all');
  const [copiedTrackingOrderId, setCopiedTrackingOrderId] = useState<string | null>(null);
  const [statusDispatchTarget, setStatusDispatchTarget] = useState<{
    orderId: string;
    status: OrderStatus;
  } | null>(null);

  // Product management states
  const [prodStockFilter, setProdStockFilter] = useState<'all' | 'available' | 'out_of_stock'>(
    'all'
  );
  const [prodSearchQuery, setProdSearchQuery] = useState('');
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodNameTa, setProdNameTa] = useState('');
  const [prodCategory, setProdCategory] = useState<Exclude<ProductCategory, 'all'>>('produce');
  const [prodUnit, setProdUnit] = useState('');
  const [prodNewPrice, setProdNewPrice] = useState('');
  const [prodOldPrice, setProdOldPrice] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodInStock, setProdInStock] = useState(true);
  const [prodError, setProdError] = useState<string | null>(null);
  const [prodNotice, setProdNotice] = useState<
    'added' | 'removed' | 'available' | 'out_of_stock' | 'price_updated' | null
  >(null);

  const [editingPriceProductId, setEditingPriceProductId] = useState<string | null>(null);
  const [editNewPrice, setEditNewPrice] = useState('');
  const [editOldPrice, setEditOldPrice] = useState('');
  const [editPriceError, setEditPriceError] = useState<string | null>(null);

  // Seller profile draft states
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  useEffect(() => {
    if (otpResendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setOtpResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [otpResendCooldown]);

  const inStockCount = useMemo(
    () => products.filter((p) => p.inStock !== false).length,
    [products]
  );
  const activeOrders = useMemo(
    () => orderHistory.filter((o) => (o.orderStatus ?? 'Pending') !== 'Delivered'),
    [orderHistory]
  );
  const deliveredOrders = useMemo(
    () => orderHistory.filter((o) => o.orderStatus === 'Delivered'),
    [orderHistory]
  );

  const customerLedgerMetrics = useMemo(() => {
    const customerKeys = new Set<string>();
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;

    for (const order of orderHistory) {
      const key =
        order.customerUserId?.trim().toLowerCase() ||
        order.customerPhone?.trim() ||
        order.customerName.trim().toLowerCase();
      if (key) customerKeys.add(key);

      totalAmount += order.payableTotal;
      if ((order.paymentStatus ?? 'Paid') === 'Paid') {
        paidAmount += order.payableTotal;
      } else {
        pendingAmount += order.payableTotal;
      }
    }

    return {
      totalCustomers: customerKeys.size,
      totalOrders: orderHistory.length,
      totalAmount,
      paidAmount,
      pendingAmount,
    };
  }, [orderHistory]);

  const filteredCustomerOrders = useMemo(() => {
    const cleaned = customerListSearch.trim().replace(/^#/, '').toLowerCase();
    const compact = cleaned.replace(/[^a-z0-9]/g, '');
    return orderHistory.filter((order) => {
      const st = order.orderStatus ?? 'Pending';
      if (customerStatusFilter !== 'all' && st !== customerStatusFilter) return false;
      if (!cleaned) return true;

      const trackingNo = resolveTrackingNumber(order).toLowerCase();
      const regMobile = resolveOrderRegisteredMobile(order, customerAccounts).toLowerCase();
      const itemsMatch = order.items.some(
        (it) =>
          it.nameEn.toLowerCase().includes(cleaned) || it.nameTa.toLowerCase().includes(cleaned)
      );
      return (
        order.customerName.toLowerCase().includes(cleaned) ||
        order.customerPhone.toLowerCase().includes(cleaned) ||
        regMobile.includes(cleaned) ||
        order.id.toLowerCase().includes(cleaned) ||
        trackingNo.includes(cleaned) ||
        (compact.length > 0 &&
          (trackingNo.replace(/[^a-z0-9]/g, '').includes(compact) ||
            order.id.replace(/[^a-z0-9]/g, '').includes(compact))) ||
        itemsMatch
      );
    });
  }, [orderHistory, customerAccounts, customerListSearch, customerStatusFilter]);

  const handleCopyTrackingNo = async (orderId: string, trackingNo: string) => {
    try {
      await navigator.clipboard.writeText(trackingNo);
      setCopiedTrackingOrderId(orderId);
      window.setTimeout(() => {
        setCopiedTrackingOrderId((prev) => (prev === orderId ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const filteredProducts = useMemo(() => {
    const query = prodSearchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const available = p.inStock !== false;
      if (prodStockFilter === 'available' && !available) return false;
      if (prodStockFilter === 'out_of_stock' && available) return false;
      if (!query) return true;
      return (
        p.name.en.toLowerCase().includes(query) ||
        p.name.ta.toLowerCase().includes(query) ||
        p.categoryLabel.en.toLowerCase().includes(query) ||
        p.categoryLabel.ta.toLowerCase().includes(query)
      );
    });
  }, [products, prodStockFilter, prodSearchQuery]);

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedId = loginSellerId.trim();
    if (cleanedId.length < 3 || /\s/.test(cleanedId)) {
      setAuthError(t.userIdError);
      return;
    }
    if (loginPassword.length < 4) {
      setAuthError(t.passwordError);
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    setResetSuccessNotice(false);
    const errKey = await onSignInCredentials(cleanedId, loginPassword, 'seller');
    setAuthSubmitting(false);

    if (errKey === 'wrong_role') {
      setAuthError(sp.wrongRoleError);
    } else if (errKey) {
      setAuthError(t.invalidCredentialsError);
    } else {
      setLoginPassword('');
    }
  };

  const mapResetError = (errKey?: string | null): string | null => {
    if (!errKey) return null;
    if (errKey === 'not_found') return t.accountNotFoundError;
    if (errKey === 'phone_mismatch') return t.phoneMismatchError;
    if (errKey === 'email_not_registered') return t.emailNotRegisteredError;
    if (errKey === 'email_mismatch') return t.emailMismatchError;
    if (errKey === 'otp_invalid') return t.otpInvalidError;
    if (errKey === 'otp_expired') return t.otpExpiredError;
    return t.accountNotFoundError;
  };

  const handleSendOtpAction = () => {
    const cleanedId = resetSellerId.trim();
    if (cleanedId.length < 3 || /\s/.test(cleanedId)) {
      setAuthError(t.userIdError);
      return;
    }

    const contact = resetChannel === 'phone' ? resetPhone.trim() : resetEmail.trim();
    if (resetChannel === 'phone') {
      if (normalizeDigits(contact).length < 10) {
        setAuthError(t.phoneError);
        return;
      }
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      setAuthError(t.emailError);
      return;
    }

    setAuthError(null);
    const res = onSendResetOtp({
      userId: cleanedId,
      channel: resetChannel,
      contact,
      role: 'seller',
    });

    if (!res.ok) {
      setAuthError(mapResetError(res.error));
      return;
    }

    setOtpSentInfo({
      maskedTarget: res.maskedTarget ?? contact,
      otpCode: res.otpCode ?? '',
    });
    setResetOtpInput('');
    setResetStep('verify');
    setOtpResendCooldown(30);
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (resetStep === 'request') {
      handleSendOtpAction();
      return;
    }

    const cleanedId = resetSellerId.trim();
    const contact = resetChannel === 'phone' ? resetPhone.trim() : resetEmail.trim();
    const cleanedOtp = resetOtpInput.replace(/\D/g, '');

    if (cleanedOtp.length !== 6) {
      setAuthError(t.otpRequiredError);
      return;
    }
    if (resetNewPassword.length < 4) {
      setAuthError(t.passwordError);
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setAuthError(t.passwordMismatchError);
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    const errKey = await onResetPassword({
      userId: cleanedId,
      channel: resetChannel,
      contact,
      otp: cleanedOtp,
      newPassword: resetNewPassword,
      role: 'seller',
    });
    setAuthSubmitting(false);

    if (errKey) {
      setAuthError(mapResetError(errKey));
      return;
    }

    setLoginSellerId(cleanedId);
    setLoginPassword('');
    setResetStep('request');
    setResetPhone('');
    setResetEmail('');
    setResetOtpInput('');
    setOtpSentInfo(null);
    setOtpResendCooldown(0);
    setResetNewPassword('');
    setResetConfirmPassword('');
    setShowResetNewPassword(false);
    setShowResetConfirmPassword(false);
    setAuthMode('signIn');
    setResetSuccessNotice(true);
  };

  const handleProductImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProdImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddProductSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedNameEn = prodNameEn.trim();
    const cleanedUnit = prodUnit.trim();
    const parsedNew = Math.round(Number(prodNewPrice));
    const parsedOld = Math.round(Number(prodOldPrice));

    if (!cleanedNameEn || !cleanedUnit) {
      setProdError(officerCopy.productNameError);
      return;
    }
    if (!Number.isFinite(parsedNew) || parsedNew <= 0) {
      setProdError(officerCopy.productPriceError);
      return;
    }

    const effectiveOld =
      Number.isFinite(parsedOld) && parsedOld >= parsedNew
        ? parsedOld
        : Math.round(parsedNew / 0.8);

    setProdError(null);
    onAddProduct({
      nameEn: cleanedNameEn,
      nameTa: prodNameTa.trim() || cleanedNameEn,
      category: prodCategory,
      unitEn: cleanedUnit,
      newPrice: parsedNew,
      oldPrice: effectiveOld,
      descriptionEn: prodDesc.trim(),
      image: prodImage.trim(),
      inStock: prodInStock,
    });

    setProdNameEn('');
    setProdNameTa('');
    setProdUnit('');
    setProdNewPrice('');
    setProdOldPrice('');
    setProdDesc('');
    setProdImage('');
    setProdInStock(true);
    setShowAddProductForm(false);
    setProdNotice('added');
    window.setTimeout(() => setProdNotice((prev) => (prev === 'added' ? null : prev)), 3500);
  };

  const handleSaveSellerProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedUserId = draft.userId.trim();
    const trimmedName = draft.name.trim();
    const digits = normalizeDigits(draft.phone);

    if (cleanedUserId.length < 3 || /\s/.test(cleanedUserId)) {
      setProfileError(t.userIdError);
      return;
    }
    if (newPassword.length > 0 && newPassword.length < 4) {
      setProfileError(t.passwordError);
      return;
    }
    if (!trimmedName) {
      setProfileError(t.nameError);
      return;
    }
    if (digits.length < 10) {
      setProfileError(t.phoneError);
      return;
    }

    setProfileError(null);
    const errKey = await onSaveProfile(
      {
        ...draft,
        role: 'seller',
        userId: cleanedUserId,
        name: trimmedName,
        farmName: draft.farmName?.trim() ?? '',
        phone: draft.phone.trim(),
        email: draft.email.trim(),
        city: draft.city.trim(),
        pincode: draft.pincode.trim(),
      },
      newPassword.length > 0 ? newPassword : undefined
    );

    if (errKey === 'taken') {
      setProfileError(t.userIdTakenError);
      return;
    }

    setNewPassword('');
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 3000);
  };

  const subtabOrders = ordersSubtab === 'active' ? activeOrders : deliveredOrders;
  const cleanedOrderSearch = orderSearchQuery.trim().replace(/^#/, '').toLowerCase();
  const compactOrderSearch = cleanedOrderSearch.replace(/[^a-z0-9]/g, '');
  const displayedOrders = cleanedOrderSearch
    ? subtabOrders.filter((order) => {
        const trackingNo = resolveTrackingNumber(order).toLowerCase();
        const itemsMatch = order.items.some(
          (it) =>
            it.nameEn.toLowerCase().includes(cleanedOrderSearch) ||
            it.nameTa.toLowerCase().includes(cleanedOrderSearch)
        );
        return (
          trackingNo.includes(cleanedOrderSearch) ||
          (compactOrderSearch.length > 0 &&
            trackingNo.replace(/[^a-z0-9]/g, '').includes(compactOrderSearch)) ||
          order.id.toLowerCase().includes(cleanedOrderSearch) ||
          order.customerName.toLowerCase().includes(cleanedOrderSearch) ||
          order.customerPhone.toLowerCase().includes(cleanedOrderSearch) ||
          itemsMatch
        );
      })
    : subtabOrders;

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-[#141A15]">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-[#DCE2D4] bg-[#F7F8F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onBackToStore();
            }}
            className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[#143D24] sm:text-xl"
          >
            {STORE_INFO.brandName}
          </a>

          <nav aria-label="Seller portal navigation" className="hidden items-center gap-8 md:flex">
            <button
              type="button"
              onClick={() => onBackToStore()}
              className="shrink-0 cursor-pointer whitespace-nowrap text-sm font-medium text-[#465347] transition-colors hover:text-[#143D24]"
            >
              {sp.topNavStorefront}
            </button>
            <button
              type="button"
              onClick={() => onBackToStore('harvest')}
              className="shrink-0 cursor-pointer whitespace-nowrap text-sm font-medium text-[#465347] transition-colors hover:text-[#143D24]"
            >
              {sp.topNavCatalog}
            </button>
            <button
              type="button"
              onClick={onOpenHelp}
              className="shrink-0 cursor-pointer whitespace-nowrap text-sm font-medium text-[#465347] transition-colors hover:text-[#143D24]"
            >
              {sp.topNavSupport}
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <div
              role="group"
              aria-label="Language selection"
              className="inline-flex items-center rounded-md border border-[#DCE2D4] bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[28px] shrink-0 cursor-pointer whitespace-nowrap rounded px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-[#1A4D2E] text-white'
                    : 'text-[#4E5B50] hover:text-[#141A15]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ta')}
                className={`min-h-[28px] shrink-0 cursor-pointer whitespace-nowrap rounded px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                  lang === 'ta'
                    ? 'bg-[#1A4D2E] text-white'
                    : 'text-[#4E5B50] hover:text-[#141A15]'
                }`}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={() => onBackToStore()}
              className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{sp.backToStoreBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!isSellerSignedIn ? (
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Estate Showcase */}
            <section className="flex flex-col justify-between gap-6 lg:col-span-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4E5B50]">
                  {sp.kicker}
                </p>
                <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight text-[#141A15] sm:text-4xl lg:leading-[1.15]">
                  {sp.headline}
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#465347]">
                  {sp.subcopy}
                </p>

                <dl className="mt-7 grid grid-cols-3 gap-4 border-y border-[#DCE2D4] py-4">
                  {sp.highlights.map((item) => (
                    <div key={item.label}>
                      <dt className="text-[11px] font-medium text-[#5B685C]">{item.label}</dt>
                      <dd className="tabular-nums mt-1 text-sm font-semibold text-[#143D24]">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#DCE2D4] bg-[#EFF2EA]">
                {!heroImgFailed ? (
                  <img
                    src={STORE_INFO.heroImage}
                    alt="Yercaud organic harvest at Natural Organics"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-64 w-full object-cover sm:h-72"
                  />
                ) : (
                  <div className="flex h-64 w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EFF2EA] to-[#DCE2D4] px-6 text-center sm:h-72">
                    <Sprout className="h-9 w-9 text-[#1A4D2E]" aria-hidden="true" />
                    <p className="font-display text-lg font-semibold text-[#143D24]">
                      {STORE_INFO.brandName}
                    </p>
                    <p className="text-xs text-[#465347]">{STORE_INFO.location[lang]}</p>
                  </div>
                )}
              </div>
            </section>

            {/* Right Seller Account Authentication Card */}
            <section className="flex flex-col lg:col-span-6">
              <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#DCE2D4] bg-white p-6 sm:p-8">
                <div>
                  <div className="flex items-start justify-between gap-4 border-b border-[#DCE2D4] pb-5">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#141A15]">
                        {sp.portalCardTitle}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#465347]">
                        {sp.portalCardSubtitle}
                      </p>
                    </div>
                    <Store className="mt-1 h-6 w-6 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  </div>

                  {/* Officer-Only Seller Creation Notice */}
                  <div className="mt-5 rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] p-4">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#143D24]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#143D24]">
                          {sp.officerOnlyNoticeTitle}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#465347]">
                          {sp.officerOnlyNoticeBody}
                        </p>
                      </div>
                    </div>
                  </div>

                  {authMode === 'signIn' && (
                    <form onSubmit={handleSignInSubmit} className="mt-5 space-y-4">
                      {/* Default Seller Helper */}
                      <div className="rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#143D24]">
                              {sp.defaultSellerBannerTitle}
                            </p>
                            <p className="tabular-nums mt-0.5 text-xs text-[#465347]">
                              {sp.defaultSellerBannerBody}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setLoginSellerId('seller');
                              setLoginPassword('1234');
                              setAuthError(null);
                            }}
                            className="min-h-[34px] shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                          >
                            {sp.fillDefaultSellerBtn}
                          </button>
                        </div>
                      </div>

                      {/* Saved Seller Accounts Picker */}
                      {sellerAccounts.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[#5B685C]">
                            {sp.savedSellersHeading}
                          </p>
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {sellerAccounts.map((acc) => {
                              const isSelected =
                                loginSellerId.trim().toLowerCase() ===
                                acc.userId.trim().toLowerCase();
                              return (
                                <button
                                  key={acc.userId}
                                  type="button"
                                  onClick={() => {
                                    setLoginSellerId(acc.userId);
                                    setAuthError(null);
                                  }}
                                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                                    isSelected
                                      ? 'border-[#1A4D2E] bg-[#EFF2EA]'
                                      : 'border-[#DCE2D4] bg-white hover:border-[#C6D0BD]'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-[#141A15]">
                                      {acc.farmName || acc.name}
                                    </p>
                                    <p className="truncate text-[11px] text-[#5B685C]">
                                      {acc.name} · ID: {acc.userId}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {resetSuccessNotice && (
                        <p className="rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3.5 py-2.5 text-xs font-medium text-[#143D24]">
                          {t.passwordResetSuccess}
                        </p>
                      )}

                      <div>
                        <label
                          htmlFor="seller-login-id"
                          className="block text-xs font-medium text-[#465347]"
                        >
                          {sp.sellerIdLabel}
                        </label>
                        <input
                          id="seller-login-id"
                          type="text"
                          value={loginSellerId}
                          onChange={(e) => setLoginSellerId(e.target.value)}
                          placeholder={sp.sellerIdPlaceholder}
                          autoComplete="username"
                          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="seller-login-password"
                            className="block text-xs font-medium text-[#465347]"
                          >
                            {t.password}
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthMode('forgot');
                              setAuthError(null);
                              setResetSuccessNotice(false);
                              setResetStep('request');
                              setOtpSentInfo(null);
                              setResetOtpInput('');
                              setResetSellerId(loginSellerId);
                            }}
                            className="cursor-pointer text-xs font-semibold text-[#143D24] hover:underline"
                          >
                            {t.forgotPasswordLink}
                          </button>
                        </div>
                        <div className="relative mt-1.5">
                          <input
                            id="seller-login-password"
                            type={showLoginPassword ? 'text' : 'password'}
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder={t.passwordPlaceholder}
                            autoComplete="current-password"
                            className="min-h-[44px] w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-11 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            aria-label={
                              showLoginPassword ? t.hidePasswordLabel : t.showPasswordLabel
                            }
                            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:bg-[#EFF2EA] hover:text-[#141A15]"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      {authError && (
                        <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                          {authError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={authSubmitting}
                        className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24] disabled:opacity-60"
                      >
                        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{sp.signInBtn}</span>
                      </button>
                    </form>
                  )}

                  {authMode === 'forgot' && (
                    <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
                      <div className="rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-4">
                        <p className="text-sm font-semibold text-[#141A15]">
                          {t.forgotPasswordTitle}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#465347]">
                          {t.forgotPasswordSubtitle}
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="seller-reset-id"
                          className="block text-xs font-medium text-[#465347]"
                        >
                          {sp.sellerIdLabel}
                        </label>
                        <input
                          id="seller-reset-id"
                          type="text"
                          value={resetSellerId}
                          disabled={resetStep === 'verify'}
                          onChange={(e) => setResetSellerId(e.target.value)}
                          placeholder={sp.sellerIdPlaceholder}
                          className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-2 text-sm text-[#141A15] disabled:bg-[#EFF2EA] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#465347]">
                          {t.otpChannelLabel}
                        </span>
                        <div className="mt-1 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={resetStep === 'verify'}
                            onClick={() => {
                              setResetChannel('phone');
                              setAuthError(null);
                            }}
                            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-70 ${
                              resetChannel === 'phone'
                                ? 'border-[#1A4D2E] bg-[#EFF2EA] text-[#143D24]'
                                : 'border-[#DCE2D4] bg-white text-[#465347]'
                            }`}
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.otpChannelPhone}</span>
                          </button>
                          <button
                            type="button"
                            disabled={resetStep === 'verify'}
                            onClick={() => {
                              setResetChannel('email');
                              setAuthError(null);
                            }}
                            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-70 ${
                              resetChannel === 'email'
                                ? 'border-[#1A4D2E] bg-[#EFF2EA] text-[#143D24]'
                                : 'border-[#DCE2D4] bg-white text-[#465347]'
                            }`}
                          >
                            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.otpChannelEmail}</span>
                          </button>
                        </div>
                      </div>

                      {resetChannel === 'phone' ? (
                        <div>
                          <label
                            htmlFor="seller-reset-phone"
                            className="block text-xs font-medium text-[#465347]"
                          >
                            {t.registeredPhoneLabel}
                          </label>
                          <input
                            id="seller-reset-phone"
                            type="tel"
                            value={resetPhone}
                            disabled={resetStep === 'verify'}
                            onChange={(e) => setResetPhone(e.target.value)}
                            placeholder={t.phonePlaceholder}
                            className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-2 text-sm text-[#141A15] disabled:bg-[#EFF2EA] focus:border-[#1A4D2E] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <div>
                          <label
                            htmlFor="seller-reset-email"
                            className="block text-xs font-medium text-[#465347]"
                          >
                            {t.registeredEmailLabel}
                          </label>
                          <input
                            id="seller-reset-email"
                            type="email"
                            value={resetEmail}
                            disabled={resetStep === 'verify'}
                            onChange={(e) => setResetEmail(e.target.value)}
                            placeholder={t.emailPlaceholder}
                            className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-2 text-sm text-[#141A15] disabled:bg-[#EFF2EA] focus:border-[#1A4D2E] focus:outline-none"
                          />
                        </div>
                      )}

                      {resetStep === 'verify' && otpSentInfo && (
                        <>
                          <div className="rounded-xl border border-[#DCE2D4] bg-[#EFF2EA] p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs text-[#465347]">
                                <span className="font-medium">{t.otpSentToLabel} </span>
                                <span className="font-semibold text-[#143D24]">
                                  {otpSentInfo.maskedTarget}
                                </span>
                                <span className="ml-2 text-[#5B685C]">({t.otpValidityNote})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="tabular-nums rounded border border-[#DCE2D4] bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-[#143D24]">
                                  {otpSentInfo.otpCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setResetOtpInput(otpSentInfo.otpCode)}
                                  className="cursor-pointer rounded border border-[#1A4D2E] bg-white px-2.5 py-1 text-xs font-semibold text-[#143D24] hover:bg-[#F7F8F4]"
                                >
                                  {t.fillOtpBtn}
                                </button>
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <label
                                htmlFor="seller-reset-otp"
                                className="block text-xs font-medium text-[#465347]"
                              >
                                {t.otpInputLabel}
                              </label>
                              <button
                                type="button"
                                disabled={otpResendCooldown > 0}
                                onClick={handleSendOtpAction}
                                className="tabular-nums cursor-pointer text-xs font-semibold text-[#143D24] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {otpResendCooldown > 0
                                  ? `${t.resendInLabel} ${otpResendCooldown}s`
                                  : t.resendOtpBtn}
                              </button>
                            </div>
                            <input
                              id="seller-reset-otp"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={resetOtpInput}
                              onChange={(e) => setResetOtpInput(e.target.value)}
                              placeholder={t.otpInputPlaceholder}
                              className="tabular-nums mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-2 text-sm tracking-widest text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="seller-reset-new-pw"
                                className="block text-xs font-medium text-[#465347]"
                              >
                                {t.newPassword}
                              </label>
                              <div className="relative mt-1">
                                <input
                                  id="seller-reset-new-pw"
                                  type={showResetNewPassword ? 'text' : 'password'}
                                  value={resetNewPassword}
                                  onChange={(e) => setResetNewPassword(e.target.value)}
                                  placeholder={t.passwordPlaceholder}
                                  className="min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-10 pl-3 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowResetNewPassword((p) => !p)}
                                  aria-label={
                                    showResetNewPassword ? t.hidePasswordLabel : t.showPasswordLabel
                                  }
                                  className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C]"
                                >
                                  {showResetNewPassword ? (
                                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                                  ) : (
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="seller-reset-confirm-pw"
                                className="block text-xs font-medium text-[#465347]"
                              >
                                {t.confirmPasswordLabel}
                              </label>
                              <div className="relative mt-1">
                                <input
                                  id="seller-reset-confirm-pw"
                                  type={showResetConfirmPassword ? 'text' : 'password'}
                                  value={resetConfirmPassword}
                                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                                  placeholder={t.passwordPlaceholder}
                                  className="min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-10 pl-3 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowResetConfirmPassword((p) => !p)}
                                  aria-label={
                                    showResetConfirmPassword
                                      ? t.hidePasswordLabel
                                      : t.showPasswordLabel
                                  }
                                  className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C]"
                                >
                                  {showResetConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                                  ) : (
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      {authError && (
                        <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                          {authError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={authSubmitting}
                          className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24] disabled:opacity-60"
                        >
                          <span>{resetStep === 'request' ? t.sendOtpBtn : t.resetPasswordBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('signIn');
                            setAuthError(null);
                            setResetStep('request');
                            setOtpSentInfo(null);
                          }}
                          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#DCE2D4] bg-white px-4 py-2.5 text-xs font-semibold text-[#143D24] hover:bg-[#EFF2EA]"
                        >
                          {t.backToSignInBtn}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* Signed-in Seller Workspace */
          <div className="space-y-6">
            {/* Seller Session Banner */}
            <section className="rounded-2xl border border-[#DCE2D4] bg-white p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4E5B50]">
                    {sp.signedInRoleLabel} · ID: {profile.userId}
                  </p>
                  <h1 className="font-display mt-1.5 text-2xl font-semibold text-[#141A15] sm:text-3xl">
                    {profile.farmName || profile.name}
                  </h1>
                  <p className="mt-1 text-sm text-[#465347]">
                    {profile.name} · {profile.phone}
                    {profile.city ? ` · ${profile.city}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onBackToStore()}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-4 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{sp.backToStoreBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-4 py-2 text-xs font-semibold text-[#9B3B1B] transition-colors hover:bg-[#EFF2EA]"
                  >
                    <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.logout}</span>
                  </button>
                </div>
              </div>

              {/* Metrics Strip */}
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#DCE2D4] pt-5 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-[#5B685C]">{sp.workspaceOverview.activeProducts}</dt>
                  <dd className="tabular-nums font-display mt-1 text-2xl font-semibold text-[#141A15]">
                    {products.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5B685C]">{sp.workspaceOverview.inStockProducts}</dt>
                  <dd className="tabular-nums font-display mt-1 text-2xl font-semibold text-[#143D24]">
                    {inStockCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5B685C]">{sp.workspaceOverview.activeOrders}</dt>
                  <dd className="tabular-nums font-display mt-1 text-2xl font-semibold text-[#141A15]">
                    {activeOrders.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5B685C]">{sp.workspaceOverview.deliveredOrders}</dt>
                  <dd className="tabular-nums font-display mt-1 text-2xl font-semibold text-[#143D24]">
                    {deliveredOrders.length}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Workspace Tab Bar */}
            <nav
              aria-label="Seller workspace tabs"
              className="flex items-center gap-2 overflow-x-auto border-b border-[#DCE2D4] bg-white px-4 rounded-t-xl"
            >
              <button
                type="button"
                onClick={() => setWorkspaceTab('products')}
                className={`inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  workspaceTab === 'products'
                    ? 'border-[#1A4D2E] text-[#143D24]'
                    : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                }`}
              >
                <Sprout className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{sp.workspaceTabs.products}</span>
                <span className="tabular-nums text-xs text-[#5B685C]">({products.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setWorkspaceTab('orders')}
                className={`inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  workspaceTab === 'orders'
                    ? 'border-[#1A4D2E] text-[#143D24]'
                    : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                }`}
              >
                <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{sp.workspaceTabs.orders}</span>
                <span className="tabular-nums text-xs text-[#5B685C]">({orderHistory.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setWorkspaceTab('customers')}
                className={`inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  workspaceTab === 'customers'
                    ? 'border-[#1A4D2E] text-[#143D24]'
                    : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{sp.workspaceTabs.customers}</span>
                <span className="tabular-nums text-xs text-[#5B685C]">
                  ({customerLedgerMetrics.totalCustomers})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setWorkspaceTab('profile')}
                className={`inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  workspaceTab === 'profile'
                    ? 'border-[#1A4D2E] text-[#143D24]'
                    : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                }`}
              >
                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{sp.workspaceTabs.profile}</span>
              </button>
            </nav>

            {/* Tab 1: Store Products */}
            {workspaceTab === 'products' && (
              <section className="space-y-5 rounded-b-xl border border-t-0 border-[#DCE2D4] bg-white p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#141A15]">
                      {officerCopy.productsHeading}
                    </h2>
                    <p className="mt-1 text-sm text-[#465347]">{officerCopy.productsSubtitle}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddProductForm((prev) => !prev);
                        setProdError(null);
                      }}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {showAddProductForm
                          ? officerCopy.closeAddProductBtn
                          : officerCopy.addProductToggleBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onRestoreDefaultProducts}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-xs font-semibold text-[#143D24] hover:bg-[#EFF2EA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{officerCopy.restoreDefaultsBtn}</span>
                    </button>
                  </div>
                </div>

                {prodNotice && (
                  <p className="rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-4 py-2.5 text-xs font-medium text-[#143D24]">
                    {prodNotice === 'added'
                      ? officerCopy.productAddedNotice
                      : prodNotice === 'removed'
                        ? officerCopy.productRemovedNotice
                        : prodNotice === 'available'
                          ? officerCopy.productMarkedAvailableNotice
                          : prodNotice === 'out_of_stock'
                            ? officerCopy.productMarkedOutOfStockNotice
                            : officerCopy.productPriceUpdatedNotice}
                  </p>
                )}

                {showAddProductForm && (
                  <form
                    onSubmit={handleAddProductSubmit}
                    className="space-y-4 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-5"
                  >
                    <h3 className="text-sm font-semibold text-[#141A15]">
                      {officerCopy.addProductHeading}
                    </h3>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productNameEnLabel}
                        </label>
                        <input
                          type="text"
                          value={prodNameEn}
                          onChange={(e) => setProdNameEn(e.target.value)}
                          placeholder={officerCopy.productNameEnPlaceholder}
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productNameTaLabel}
                        </label>
                        <input
                          type="text"
                          value={prodNameTa}
                          onChange={(e) => setProdNameTa(e.target.value)}
                          placeholder={officerCopy.productNameTaPlaceholder}
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productCategoryLabel}
                        </label>
                        <select
                          value={prodCategory}
                          onChange={(e) =>
                            setProdCategory(e.target.value as Exclude<ProductCategory, 'all'>)
                          }
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                        >
                          <option value="produce">{copy.catalog.filters.produce}</option>
                          <option value="pantry">{copy.catalog.filters.pantry}</option>
                        </select>
                      </div>

                      <UnitWeightPicker
                        id="seller-prod-unit"
                        lang={lang}
                        label={officerCopy.productUnitLabel}
                        value={prodUnit}
                        placeholder={officerCopy.productUnitPlaceholder}
                        onChange={setProdUnit}
                        inputClassName="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                      />

                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productNewPriceLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={prodNewPrice}
                          onChange={(e) => setProdNewPrice(e.target.value)}
                          placeholder="120"
                          className="tabular-nums mt-1 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productOldPriceLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={prodOldPrice}
                          onChange={(e) => setProdOldPrice(e.target.value)}
                          placeholder="150"
                          className="tabular-nums mt-1 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productDescLabel}
                        </label>
                        <input
                          type="text"
                          value={prodDesc}
                          onChange={(e) => setProdDesc(e.target.value)}
                          placeholder={officerCopy.productDescPlaceholder}
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#465347]">
                          {officerCopy.productImageLabel}
                        </label>
                        <div className="mt-1 flex items-center gap-2">
                          <label className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:bg-[#EFF2EA]">
                            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{officerCopy.productImageUploadBtn}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleProductImageUpload}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="url"
                            value={prodImage}
                            onChange={(e) => setProdImage(e.target.value)}
                            placeholder={officerCopy.productImageUrlPlaceholder}
                            className="min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {prodError && (
                      <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                        {prodError}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="submit"
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143D24]"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{officerCopy.addProductBtn}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Search & Stock Filters */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="relative w-full sm:max-w-xs">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={prodSearchQuery}
                      onChange={(e) => setProdSearchQuery(e.target.value)}
                      placeholder={officerCopy.productSearchPlaceholder}
                      className="min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-1.5 pr-3 pl-9 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'available', 'out_of_stock'] as const).map((filterKey) => (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setProdStockFilter(filterKey)}
                        className={`min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          prodStockFilter === filterKey
                            ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                            : 'border-[#DCE2D4] bg-white text-[#465347] hover:bg-[#EFF2EA]'
                        }`}
                      >
                        {filterKey === 'all'
                          ? officerCopy.stockFilterAll
                          : filterKey === 'available'
                            ? officerCopy.stockAvailable
                            : officerCopy.stockOutOfStock}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Product List */}
                {filteredProducts.length === 0 ? (
                  <p className="rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-6 text-center text-sm text-[#465347]">
                    {officerCopy.noMatchingProducts}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredProducts.map((product) => {
                      const available = product.inStock !== false;
                      const isEditing = editingPriceProductId === product.id;

                      return (
                        <article
                          key={product.id}
                          className="flex flex-col justify-between gap-4 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B685C]">
                                {product.categoryLabel[lang]} · {product.unit[lang]} ·{' '}
                                <span
                                  className={available ? 'text-[#143D24]' : 'text-[#9B3B1B]'}
                                >
                                  {available
                                    ? officerCopy.stockAvailable
                                    : officerCopy.stockOutOfStock}
                                </span>
                              </p>
                              <h3 className="font-display mt-1 text-lg font-semibold text-[#141A15]">
                                {product.name[lang]}
                              </h3>
                              <p className="tabular-nums mt-1 text-sm font-bold text-[#143D24]">
                                Rs {product.newPrice}{' '}
                                <span className="ml-1 text-xs font-normal text-[#7A877B] line-through">
                                  Rs {product.oldPrice}
                                </span>
                              </p>
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="space-y-2 rounded-lg border border-[#DCE2D4] bg-white p-3">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[11px] font-medium text-[#465347]">
                                    {officerCopy.productNewPriceLabel}
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={editNewPrice}
                                    onChange={(e) => setEditNewPrice(e.target.value)}
                                    className="tabular-nums mt-1 min-h-[36px] w-full rounded border border-[#DCE2D4] px-2.5 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-[#465347]">
                                    {officerCopy.productOldPriceLabel}
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={editOldPrice}
                                    onChange={(e) => setEditOldPrice(e.target.value)}
                                    className="tabular-nums mt-1 min-h-[36px] w-full rounded border border-[#DCE2D4] px-2.5 text-xs"
                                  />
                                </div>
                              </div>
                              {editPriceError && (
                                <p className="text-[11px] font-medium text-[#9B3B1B]">
                                  {editPriceError}
                                </p>
                              )}
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextNew = Math.round(Number(editNewPrice));
                                    const nextOld = Math.round(Number(editOldPrice));
                                    if (!Number.isFinite(nextNew) || nextNew <= 0) {
                                      setEditPriceError(officerCopy.productPriceError);
                                      return;
                                    }
                                    if (!Number.isFinite(nextOld) || nextOld < nextNew) {
                                      setEditPriceError(officerCopy.productOldPriceMinError);
                                      return;
                                    }
                                    onUpdateProductPrice(product.id, nextNew, nextOld);
                                    setEditingPriceProductId(null);
                                    setEditPriceError(null);
                                    setProdNotice('price_updated');
                                  }}
                                  className="cursor-pointer rounded bg-[#1A4D2E] px-3 py-1.5 text-xs font-semibold text-white"
                                >
                                  {officerCopy.savePriceBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPriceProductId(null);
                                    setEditPriceError(null);
                                  }}
                                  className="cursor-pointer rounded border border-[#DCE2D4] px-3 py-1.5 text-xs font-semibold text-[#465347]"
                                >
                                  {officerCopy.cancelEditPriceBtn}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 border-t border-[#DCE2D4] pt-3">
                              <button
                                type="button"
                                onClick={() => {
                                  onSetProductStock(product.id, !available);
                                  setProdNotice(!available ? 'available' : 'out_of_stock');
                                }}
                                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#DCE2D4] bg-white px-3 py-1 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                              >
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {available
                                    ? officerCopy.markOutOfStockBtn
                                    : officerCopy.markAvailableBtn}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPriceProductId(product.id);
                                  setEditNewPrice(String(product.newPrice));
                                  setEditOldPrice(String(product.oldPrice));
                                  setEditPriceError(null);
                                }}
                                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#DCE2D4] bg-white px-3 py-1 text-xs font-semibold text-[#465347] hover:bg-[#EFF2EA]"
                              >
                                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{officerCopy.editPriceBtn}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  onRemoveProduct(product.id);
                                  setProdNotice('removed');
                                }}
                                className="ml-auto inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#DCE2D4] bg-white px-3 py-1 text-xs font-semibold text-[#9B3B1B] hover:bg-[#EFF2EA]"
                              >
                                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{officerCopy.removeProductBtn}</span>
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 2: Orders & Delivery */}
            {workspaceTab === 'orders' && (
              <section className="space-y-5 rounded-b-xl border border-t-0 border-[#DCE2D4] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOrdersSubtab('active')}
                      className={`min-h-[38px] cursor-pointer rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors ${
                        ordersSubtab === 'active'
                          ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                          : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#465347] hover:bg-[#EFF2EA]'
                      }`}
                    >
                      {sp.ordersSubtabs.active} ({activeOrders.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrdersSubtab('delivered')}
                      className={`min-h-[38px] cursor-pointer rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors ${
                        ordersSubtab === 'delivered'
                          ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                          : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#465347] hover:bg-[#EFF2EA]'
                      }`}
                    >
                      {sp.ordersSubtabs.delivered} ({deliveredOrders.length})
                    </button>
                  </div>

                  {subtabOrders.length > 0 && (
                    <div className="relative w-full sm:max-w-xs">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={orderSearchQuery}
                        onChange={(e) => setOrderSearchQuery(e.target.value)}
                        placeholder={t.history.trackSearchPlaceholder}
                        aria-label={t.history.trackSearchPlaceholder}
                        className="tabular-nums min-h-[38px] w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-1.5 pr-3 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {statusDispatchTarget &&
                  !displayedOrders.some((o) => o.id === statusDispatchTarget.orderId) &&
                  (() => {
                    const targetOrder = orderHistory.find(
                      (o) => o.id === statusDispatchTarget.orderId
                    );
                    if (!targetOrder) return null;
                    return (
                      <OrderStatusDispatchCard
                        order={targetOrder}
                        status={statusDispatchTarget.status}
                        registeredMobile={resolveOrderRegisteredMobile(
                          targetOrder,
                          customerAccounts
                        )}
                        lang={lang}
                        onDismiss={() => setStatusDispatchTarget(null)}
                      />
                    );
                  })()}

                {displayedOrders.length === 0 ? (
                  <div className="rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-8 text-center">
                    <Truck className="mx-auto h-7 w-7 text-[#5B685C]" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold text-[#141A15]">
                      {subtabOrders.length > 0 && cleanedOrderSearch
                        ? t.history.noMatchingOrders
                        : ordersSubtab === 'active'
                          ? officerCopy.noOrdersTitle
                          : officerCopy.noDeliveredTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#5B685C]">
                      {subtabOrders.length > 0 && cleanedOrderSearch
                        ? ''
                        : ordersSubtab === 'active'
                          ? officerCopy.noOrdersBody
                          : officerCopy.noDeliveredBody}
                    </p>
                    {subtabOrders.length > 0 && cleanedOrderSearch && (
                      <button
                        type="button"
                        onClick={() => setOrderSearchQuery('')}
                        className="mt-3 inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#C6D0BD] bg-white px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                      >
                        {t.history.clearSearchBtn}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {displayedOrders.map((order) => {
                      const status = order.orderStatus ?? 'Pending';
                      const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';
                      const needsReceipt = isPaid && order.receiptStatus === 'Generating';
                      const trackingNo = resolveTrackingNumber(order);

                      return (
                        <article
                          key={order.id}
                          className="space-y-3 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCE2D4] pb-3">
                            <div>
                              <p className="tabular-nums text-xs font-bold text-[#143D24]">
                                {t.history.orderIdLabel} #{order.id} ·{' '}
                                {t.history.trackingNoLabel}: {trackingNo} ·{' '}
                                {formatOrderDate(order.createdAt, lang)}
                              </p>
                              <p className="mt-1 text-sm font-semibold text-[#141A15]">
                                {order.customerName} · {order.customerPhone}
                              </p>
                              <p className="mt-0.5 text-xs text-[#465347]">
                                {order.customerAddress}
                              </p>
                            </div>

                            <div className="text-right">
                              <p className="tabular-nums font-display text-lg font-bold text-[#143D24]">
                                Rs {order.payableTotal}
                              </p>
                              <p className="tabular-nums mt-0.5 text-[11px] text-[#5B685C]">
                                {sp.originalAmountLabel}: Rs {order.originalTotal} ·{' '}
                                {sp.savingsAmountLabel}: -Rs {order.savings}
                              </p>
                              <p className="mt-0.5 text-xs font-medium text-[#465347]">
                                {order.paymentMode} ·{' '}
                                <span className={isPaid ? 'text-[#143D24]' : 'text-[#9B3B1B]'}>
                                  {isPaid ? t.payments.statusPaid : t.payments.statusPending}
                                </span>
                              </p>
                            </div>
                          </div>

                          <ul className="space-y-1 text-xs text-[#465347]">
                            {order.items.map((item) => (
                              <li key={`${order.id}-${item.productId}`} className="tabular-nums">
                                {lang === 'ta' ? item.nameTa : item.nameEn} ({item.qty} × Rs{' '}
                                {item.unitPrice})
                              </li>
                            ))}
                          </ul>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE2D4] pt-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-medium text-[#5B685C]">
                                {officerCopy.updateStatusLabel}:
                              </span>
                              {(['Pending', 'Shipped', 'Delivered'] as OrderStatus[]).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => {
                                    onUpdateOrderStatus(order.id, st);
                                    setStatusDispatchTarget({ orderId: order.id, status: st });
                                  }}
                                  className={`min-h-[34px] cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                                    status === st
                                      ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                                      : 'border-[#DCE2D4] bg-white text-[#465347] hover:bg-[#EFF2EA]'
                                  }`}
                                >
                                  {t.history.statuses[st]}
                                </button>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusDispatchTarget((prev) =>
                                    prev?.orderId === order.id
                                      ? null
                                      : { orderId: order.id, status }
                                  )
                                }
                                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#1A4D2E] bg-white px-3 py-1 text-xs font-semibold text-[#143D24] hover:bg-[#EFF2EA]"
                              >
                                <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{COPY[lang].orderStatusNotify.openDispatchBtn}</span>
                              </button>
                              {!isPaid && (
                                <button
                                  type="button"
                                  onClick={() => onConfirmOrderPayment(order.id)}
                                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-[#1A4D2E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#143D24]"
                                >
                                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{officerCopy.confirmPaymentBtn}</span>
                                </button>
                              )}
                              {needsReceipt && (
                                <button
                                  type="button"
                                  onClick={() => onMarkReceiptGenerated(order.id)}
                                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#1A4D2E] bg-white px-3 py-1 text-xs font-semibold text-[#143D24] hover:bg-[#EFF2EA]"
                                >
                                  <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{officerCopy.issueReceiptBtn}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {statusDispatchTarget?.orderId === order.id && (
                            <OrderStatusDispatchCard
                              order={order}
                              status={statusDispatchTarget.status}
                              registeredMobile={resolveOrderRegisteredMobile(
                                order,
                                customerAccounts
                              )}
                              lang={lang}
                              onDismiss={() => setStatusDispatchTarget(null)}
                            />
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 3: Customer Orders List (Customer Name, Order Details, Tracking Number, Amount Details) */}
            {workspaceTab === 'customers' && (
              <section className="space-y-5 rounded-b-xl border border-t-0 border-[#DCE2D4] bg-white p-6">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#141A15]">
                    {sp.customerListHeading}
                  </h2>
                  <p className="mt-1 text-sm text-[#465347]">{sp.customerListSubtitle}</p>
                </div>

                {/* Ledger Summary Strip */}
                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-4 sm:grid-cols-5">
                  <div>
                    <dt className="text-[11px] font-medium text-[#5B685C]">
                      {sp.customerListStats.totalCustomers}
                    </dt>
                    <dd className="tabular-nums font-display mt-1 text-lg font-bold text-[#141A15]">
                      {customerLedgerMetrics.totalCustomers}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#5B685C]">
                      {sp.customerListStats.totalOrders}
                    </dt>
                    <dd className="tabular-nums font-display mt-1 text-lg font-bold text-[#141A15]">
                      {customerLedgerMetrics.totalOrders}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#5B685C]">
                      {sp.customerListStats.totalAmount}
                    </dt>
                    <dd className="tabular-nums font-display mt-1 text-lg font-bold text-[#143D24]">
                      Rs {customerLedgerMetrics.totalAmount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#5B685C]">
                      {sp.customerListStats.paidCollected}
                    </dt>
                    <dd className="tabular-nums font-display mt-1 text-lg font-bold text-[#1A4D2E]">
                      Rs {customerLedgerMetrics.paidAmount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#5B685C]">
                      {sp.customerListStats.codPending}
                    </dt>
                    <dd className="tabular-nums font-display mt-1 text-lg font-bold text-[#9B3B1B]">
                      Rs {customerLedgerMetrics.pendingAmount}
                    </dd>
                  </div>
                </dl>

                {/* Search & Status Filters */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="relative w-full sm:max-w-sm">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={customerListSearch}
                      onChange={(e) => setCustomerListSearch(e.target.value)}
                      placeholder={sp.customerListSearchPlaceholder}
                      aria-label={sp.customerListSearchPlaceholder}
                      className="tabular-nums min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-1.5 pr-3 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'Pending', 'Shipped', 'Delivered'] as const).map((statusKey) => (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() => setCustomerStatusFilter(statusKey)}
                        className={`min-h-[34px] cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                          customerStatusFilter === statusKey
                            ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                            : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#465347] hover:bg-[#EFF2EA]'
                        }`}
                      >
                        {statusKey === 'all'
                          ? officerCopy.stockFilterAll
                          : t.history.statuses[statusKey]}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredCustomerOrders.length === 0 ? (
                  <div className="rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-8 text-center">
                    <Users className="mx-auto h-7 w-7 text-[#5B685C]" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold text-[#141A15]">
                      {orderHistory.length > 0
                        ? t.history.noMatchingOrders
                        : officerCopy.noOrdersTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#5B685C]">
                      {orderHistory.length === 0 ? officerCopy.noOrdersBody : ''}
                    </p>
                    {orderHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomerListSearch('');
                          setCustomerStatusFilter('all');
                        }}
                        className="mt-3 inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#C6D0BD] bg-white px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                      >
                        {t.history.clearSearchBtn}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Desktop Structured Ledger Table */}
                    <div className="hidden overflow-x-auto rounded-xl border border-[#DCE2D4] md:block">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#DCE2D4] bg-[#EFF2EA] text-[11px] font-semibold uppercase tracking-wide text-[#143D24]">
                            <th className="px-4 py-3">{sp.customerListCols.customerName}</th>
                            <th className="px-4 py-3">{sp.customerListCols.orderDetails}</th>
                            <th className="px-4 py-3">{sp.customerListCols.trackingNumber}</th>
                            <th className="px-4 py-3">{sp.customerListCols.amountDetails}</th>
                            <th className="px-4 py-3">{sp.customerListCols.statusAction}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCE2D4] bg-white">
                          {filteredCustomerOrders.map((order) => {
                            const status = order.orderStatus ?? 'Pending';
                            const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';
                            const trackingNo = resolveTrackingNumber(order);
                            const regMobile = resolveOrderRegisteredMobile(order, customerAccounts);
                            const isDispatchOpen = statusDispatchTarget?.orderId === order.id;

                            return (
                              <tr key={order.id} className="align-top hover:bg-[#F7F8F4]/70">
                                <td className="px-4 py-3.5">
                                  <p className="text-sm font-semibold text-[#141A15]">
                                    {order.customerName}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-xs font-medium text-[#143D24]">
                                    {order.customerPhone}
                                  </p>
                                  {regMobile !== order.customerPhone && (
                                    <p className="tabular-nums text-[11px] text-[#5B685C]">
                                      {sp.registeredMobileNote}: {regMobile}
                                    </p>
                                  )}
                                  <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-[#465347]">
                                    {order.customerAddress}
                                  </p>
                                </td>

                                <td className="px-4 py-3.5">
                                  <p className="tabular-nums font-bold text-[#143D24]">
                                    #{order.id}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-[#5B685C]">
                                    {formatOrderDate(order.createdAt, lang)}
                                  </p>
                                  <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#141A15]">
                                    {order.items.map((item) => (
                                      <li
                                        key={`${order.id}-${item.productId}`}
                                        className="tabular-nums"
                                      >
                                        • {lang === 'ta' ? item.nameTa : item.nameEn} (
                                        {lang === 'ta' ? item.unitTa : item.unitEn}) × {item.qty}
                                      </li>
                                    ))}
                                  </ul>
                                </td>

                                <td className="px-4 py-3.5">
                                  <div className="inline-flex flex-col items-start gap-1.5">
                                    <span className="tabular-nums rounded-md border border-[#1A4D2E]/30 bg-[#EFF2EA] px-2.5 py-1 text-xs font-bold text-[#143D24]">
                                      {trackingNo}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyTrackingNo(order.id, trackingNo)}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DCE2D4] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                                    >
                                      {copiedTrackingOrderId === order.id ? (
                                        <>
                                          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                                          <span>{copy.orderSuccess.copiedTrackingBtn}</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
                                          <span>{copy.orderSuccess.copyTrackingBtn}</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </td>

                                <td className="px-4 py-3.5">
                                  <p className="tabular-nums font-display text-base font-bold text-[#143D24]">
                                    Rs {order.payableTotal}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-[11px] text-[#5B685C]">
                                    {sp.originalAmountLabel}: Rs {order.originalTotal}
                                  </p>
                                  <p className="tabular-nums text-[11px] text-[#1A4D2E]">
                                    {sp.savingsAmountLabel}: -Rs {order.savings}
                                  </p>
                                  <p className="mt-1 text-[11px] font-medium text-[#465347]">
                                    {order.paymentMode} ·{' '}
                                    <span className={isPaid ? 'text-[#143D24]' : 'text-[#9B3B1B]'}>
                                      {isPaid ? t.payments.statusPaid : t.payments.statusPending}
                                    </span>
                                  </p>
                                  {order.receiptNo && (
                                    <p className="tabular-nums mt-0.5 text-[10px] text-[#5B685C]">
                                      {order.receiptNo}
                                    </p>
                                  )}
                                </td>

                                <td className="px-4 py-3.5">
                                  <div className="flex flex-col items-start gap-2">
                                    <div className="flex flex-wrap gap-1">
                                      {(['Pending', 'Shipped', 'Delivered'] as OrderStatus[]).map(
                                        (st) => (
                                          <button
                                            key={st}
                                            type="button"
                                            onClick={() => {
                                              onUpdateOrderStatus(order.id, st);
                                              setStatusDispatchTarget({ orderId: order.id, status: st });
                                            }}
                                            className={`min-h-[28px] cursor-pointer rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                              status === st
                                                ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                                                : 'border-[#DCE2D4] bg-[#F7F8F4] text-[#465347] hover:bg-[#EFF2EA]'
                                            }`}
                                          >
                                            {t.history.statuses[st]}
                                          </button>
                                        )
                                      )}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setStatusDispatchTarget((prev) =>
                                          prev?.orderId === order.id
                                            ? null
                                            : { orderId: order.id, status }
                                        )
                                      }
                                      className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md border border-[#1A4D2E] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#143D24] hover:bg-[#EFF2EA]"
                                    >
                                      <MessageCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      <span>{copy.orderStatusNotify.openDispatchBtn}</span>
                                    </button>

                                    {isDispatchOpen && statusDispatchTarget && (
                                      <div className="mt-1 w-72">
                                        <OrderStatusDispatchCard
                                          order={order}
                                          status={statusDispatchTarget.status}
                                          registeredMobile={regMobile}
                                          lang={lang}
                                          onDismiss={() => setStatusDispatchTarget(null)}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Stacked Customer Order Cards */}
                    <div className="space-y-3 md:hidden">
                      {filteredCustomerOrders.map((order) => {
                        const status = order.orderStatus ?? 'Pending';
                        const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';
                        const trackingNo = resolveTrackingNumber(order);
                        const regMobile = resolveOrderRegisteredMobile(order, customerAccounts);

                        return (
                          <article
                            key={order.id}
                            className="space-y-3 rounded-xl border border-[#DCE2D4] bg-[#F7F8F4] p-4 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2 border-b border-[#DCE2D4] pb-2.5">
                              <div>
                                <p className="text-sm font-bold text-[#141A15]">
                                  {order.customerName}
                                </p>
                                <p className="tabular-nums text-xs font-medium text-[#143D24]">
                                  {order.customerPhone}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#465347]">
                                  {order.customerAddress}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="tabular-nums inline-block rounded border border-[#1A4D2E]/30 bg-white px-2 py-0.5 text-[11px] font-bold text-[#143D24]">
                                  {trackingNo}
                                </span>
                                <p className="tabular-nums mt-1 text-[11px] font-semibold text-[#5B685C]">
                                  #{order.id}
                                </p>
                              </div>
                            </div>

                            <ul className="space-y-1 text-[11px] text-[#141A15]">
                              {order.items.map((item) => (
                                <li key={`${order.id}-${item.productId}`} className="tabular-nums">
                                  • {lang === 'ta' ? item.nameTa : item.nameEn} (
                                  {lang === 'ta' ? item.unitTa : item.unitEn}) × {item.qty} = Rs{' '}
                                  {item.unitPrice * item.qty}
                                </li>
                              ))}
                            </ul>

                            <dl className="grid grid-cols-3 gap-2 rounded-lg border border-[#DCE2D4] bg-white p-2.5 text-[11px]">
                              <div>
                                <dt className="text-[#5B685C]">{sp.originalAmountLabel}</dt>
                                <dd className="tabular-nums font-semibold text-[#141A15]">
                                  Rs {order.originalTotal}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#5B685C]">{sp.savingsAmountLabel}</dt>
                                <dd className="tabular-nums font-semibold text-[#1A4D2E]">
                                  -Rs {order.savings}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#5B685C]">{sp.payableAmountLabel}</dt>
                                <dd className="tabular-nums font-bold text-[#143D24]">
                                  Rs {order.payableTotal}
                                </dd>
                              </div>
                            </dl>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-[#465347]">
                                {order.paymentMode} ·{' '}
                                <span className={isPaid ? 'text-[#143D24]' : 'text-[#9B3B1B]'}>
                                  {isPaid ? t.payments.statusPaid : t.payments.statusPending}
                                </span>
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  setStatusDispatchTarget((prev) =>
                                    prev?.orderId === order.id ? null : { orderId: order.id, status }
                                  )
                                }
                                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border border-[#1A4D2E] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#143D24]"
                              >
                                <MessageCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{copy.orderStatusNotify.openDispatchBtn}</span>
                              </button>
                            </div>

                            {statusDispatchTarget?.orderId === order.id && (
                              <OrderStatusDispatchCard
                                order={order}
                                status={statusDispatchTarget.status}
                                registeredMobile={regMobile}
                                lang={lang}
                                onDismiss={() => setStatusDispatchTarget(null)}
                              />
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* Tab 4: Seller Profile */}
            {workspaceTab === 'profile' && (
              <section className="rounded-b-xl border border-t-0 border-[#DCE2D4] bg-white p-6">
                <form
                  onSubmit={handleSaveSellerProfileSubmit}
                  className="mx-auto max-w-2xl space-y-4"
                >
                  <h2 className="font-display text-xl font-semibold text-[#141A15]">
                    {sp.workspaceTabs.profile}
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#465347]">
                        {sp.sellerIdLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.userId}
                        onChange={(e) => setDraft({ ...draft, userId: e.target.value })}
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#465347]">
                        {sp.sellerNameLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#465347]">
                        {sp.farmNameLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.farmName ?? ''}
                        onChange={(e) => setDraft({ ...draft, farmName: e.target.value })}
                        placeholder={sp.farmNamePlaceholder}
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#465347]">
                        {t.phone}
                      </label>
                      <input
                        type="tel"
                        value={draft.phone}
                        onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#465347]">
                        {t.email}
                      </label>
                      <input
                        type="email"
                        value={draft.email}
                        onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#465347]">
                        {sp.cityLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.city}
                        onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white px-3.5 py-2 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#465347]">
                      {t.newPassword}
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t.newPasswordPlaceholder}
                        className="min-h-[42px] w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-10 pl-3.5 text-sm text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? t.hidePasswordLabel : t.showPasswordLabel}
                        className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C]"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {profileError && (
                    <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                      {profileError}
                    </p>
                  )}

                  {profileSaved && (
                    <p className="rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] px-3.5 py-2 text-xs font-medium text-[#143D24]">
                      {sp.profileSavedNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143D24]"
                  >
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{sp.saveSellerProfileBtn}</span>
                  </button>
                </form>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
