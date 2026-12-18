import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  PackageSearch,
  Pencil,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sprout,
  Store,
  Tag,
  Trash2,
  Truck,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AccountTab,
  COPY,
  DEFAULT_STORE_OFFERS,
  Language,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  STORE_INFO,
  StoreOfferDetails,
  UserProfile,
  UserRole,
} from '../data/store';
import {
  ShareReceiptImageResult,
  buildCustomerSmsNotifyUrl,
  buildCustomerWhatsappNotifyUrl,
  buildFormattedReceiptText,
  buildSellerCredentialsMessage,
  buildSellerLoginUrl,
  downloadReceiptPng,
  resolveOrderRegisteredMobile,
  resolvePayerName,
  resolvePaymentNo,
  resolveReceiptNo,
  resolveTrackingNumber,
  shareReceiptImageToWhatsapp,
} from '../utils/receipt';
import { DeliveryProgressBar } from './DeliveryProgressBar';
import { OrderStatusDispatchCard } from './OrderStatusDispatchCard';
import { PaymentReceiptCard } from './PaymentReceiptCard';
import { UnitWeightPicker } from './UnitWeightPicker';

export interface RegisterPayload {
  userId: string;
  password: string;
  role: UserRole;
  name: string;
  phone: string;
  email: string;
  farmName?: string;
  city?: string;
}

export interface AddProductPayload {
  nameEn: string;
  nameTa: string;
  category: Exclude<ProductCategory, 'all'>;
  unitEn: string;
  newPrice: number;
  oldPrice: number;
  descriptionEn: string;
  image: string;
  inStock: boolean;
}

export type OtpChannel = 'phone' | 'email';

export interface SendResetOtpPayload {
  userId: string;
  channel: OtpChannel;
  contact: string;
  role: UserRole;
}

export interface SendResetOtpResult {
  ok: boolean;
  error?: 'not_found' | 'phone_mismatch' | 'email_not_registered' | 'email_mismatch';
  maskedTarget?: string;
  otpCode?: string;
  expiresAt?: number;
}

export interface ResetPasswordPayload {
  userId: string;
  channel: OtpChannel;
  contact: string;
  otp: string;
  newPassword: string;
  role: UserRole;
}

interface AccountDrawerProps {
  open: boolean;
  lang: Language;
  activeTab: AccountTab;
  initialAuthRole?: UserRole;
  isSignedIn: boolean;
  profile: UserProfile;
  officerAccounts: UserProfile[];
  sellerAccounts: UserProfile[];
  customerAccounts?: UserProfile[];
  products: Product[];
  storeOffers?: StoreOfferDetails;
  hasLegacySavedProfile: boolean;
  orderHistory: OrderRecord[];
  onClose: () => void;
  onChangeTab: (tab: AccountTab) => void;
  onSignInCredentials: (
    userId: string,
    password: string,
    role: UserRole,
    officerName?: string
  ) => Promise<string | null>;
  onRegisterAccount: (payload: RegisterPayload) => Promise<string | null>;
  onSendResetOtp: (payload: SendResetOtpPayload) => SendResetOtpResult;
  onResetPassword: (payload: ResetPasswordPayload) => Promise<string | null>;
  onAddOfficer: (payload: Omit<RegisterPayload, 'role'>) => Promise<string | null>;
  onRemoveOfficer: (userId: string) => void;
  onAddSeller: (payload: Omit<RegisterPayload, 'role'>) => Promise<string | null>;
  onRemoveSeller: (userId: string) => void;
  onAddProduct: (payload: AddProductPayload) => void;
  onRemoveProduct: (productId: string) => void;
  onSetProductStock: (productId: string, inStock: boolean) => void;
  onUpdateProductPrice: (productId: string, newPrice: number, oldPrice: number) => void;
  onUpdateProductOffer?: (
    productId: string,
    payload: {
      newPrice: number;
      oldPrice: number;
      offerNoteEn: string;
      offerNoteTa: string;
    }
  ) => void;
  onSaveStoreOffers?: (nextOffers: StoreOfferDetails) => void;
  onCancelStoreOffers?: () => void;
  onResetStoreOffers?: () => void;
  onCancelProductOffer?: (productId: string) => void;
  onApplyOfferBadgeToAllProducts?: (badge: { en: string; ta: string }) => void;
  onRestoreDefaultProducts: () => void;
  onQuickContinue: () => void;
  onSaveProfile: (nextProfile: UserProfile, newPassword?: string) => Promise<string | null>;
  onLogout: () => void;
  onClearSavedProfile: () => void;
  onChangeLang: (lang: Language) => void;
  onReorder: (order: OrderRecord) => void;
  onClearHistory: () => void;
  onClearActiveOrders: () => void;
  onClearDeliveredOrders: () => void;
  onMarkReceiptGenerated: (orderId: string) => void;
  onConfirmOrderPayment?: (orderId: string) => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onGoToPaymentSection?: () => void;
  loginToOrderNotice?: boolean;
}

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function formatOrderDate(iso: string, lang: Language): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}

export function AccountDrawer({
  open,
  lang,
  activeTab,
  initialAuthRole = 'customer',
  isSignedIn,
  profile,
  officerAccounts,
  sellerAccounts,
  customerAccounts = [],
  products,
  storeOffers = DEFAULT_STORE_OFFERS,
  hasLegacySavedProfile,
  orderHistory,
  onClose,
  onChangeTab,
  onSignInCredentials,
  onRegisterAccount,
  onSendResetOtp,
  onResetPassword,
  onAddOfficer,
  onRemoveOfficer,
  onAddSeller,
  onRemoveSeller,
  onAddProduct,
  onRemoveProduct,
  onSetProductStock,
  onUpdateProductPrice,
  onUpdateProductOffer,
  onSaveStoreOffers,
  onCancelStoreOffers,
  onResetStoreOffers,
  onCancelProductOffer,
  onApplyOfferBadgeToAllProducts,
  onRestoreDefaultProducts,
  onQuickContinue,
  onSaveProfile,
  onLogout,
  onClearSavedProfile,
  onChangeLang,
  onReorder,
  onClearHistory,
  onClearActiveOrders,
  onClearDeliveredOrders,
  onMarkReceiptGenerated,
  onConfirmOrderPayment,
  onUpdateOrderStatus,
  onGoToPaymentSection,
  loginToOrderNotice = false,
}: AccountDrawerProps) {
  const t = COPY[lang].account;

  const [authRole, setAuthRole] = useState<UserRole>(initialAuthRole);
  const [authMode, setAuthMode] = useState<'signIn' | 'register' | 'forgot'>('signIn');
  const [loginUserId, setLoginUserId] = useState(
    initialAuthRole === 'customer' && (profile.role ?? 'customer') === 'customer'
      ? profile.userId
      : ''
  );
  const [loginOfficerName, setLoginOfficerName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regUserId, setRegUserId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [resetUserId, setResetUserId] = useState('');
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

  const [newOfficerId, setNewOfficerId] = useState('');
  const [newOfficerPassword, setNewOfficerPassword] = useState('');
  const [showNewOfficerPassword, setShowNewOfficerPassword] = useState(false);
  const [newOfficerName, setNewOfficerName] = useState('');
  const [newOfficerPhone, setNewOfficerPhone] = useState('');
  const [newOfficerEmail, setNewOfficerEmail] = useState('');
  const [addOfficerError, setAddOfficerError] = useState<string | null>(null);
  const [addOfficerSubmitting, setAddOfficerSubmitting] = useState(false);
  const [addOfficerSuccess, setAddOfficerSuccess] = useState(false);

  const [newSellerId, setNewSellerId] = useState('');
  const [newSellerPassword, setNewSellerPassword] = useState('');
  const [showNewSellerPassword, setShowNewSellerPassword] = useState(false);
  const [newSellerName, setNewSellerName] = useState('');
  const [newSellerFarmName, setNewSellerFarmName] = useState('');
  const [newSellerPhone, setNewSellerPhone] = useState('');
  const [newSellerEmail, setNewSellerEmail] = useState('');
  const [newSellerCity, setNewSellerCity] = useState('Yercaud, Salem');
  const [newSellerSendToPhone, setNewSellerSendToPhone] = useState('');
  const [addSellerError, setAddSellerError] = useState<string | null>(null);
  const [addSellerSubmitting, setAddSellerSubmitting] = useState(false);
  const [addSellerSuccess, setAddSellerSuccess] = useState(false);
  const [createdSellerDispatch, setCreatedSellerDispatch] = useState<{
    userId: string;
    password: string;
    name: string;
    farmName: string;
    registeredPhone: string;
    givenPhone: string;
    useGivenPhone: boolean;
    loginUrl: string;
  } | null>(null);
  const [sellerMsgCopied, setSellerMsgCopied] = useState(false);

  const [draft, setDraft] = useState<UserProfile>(profile);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [selectedReceiptOrderId, setSelectedReceiptOrderId] = useState<string | null>(null);
  const [receiptCopied, setReceiptCopied] = useState(false);
  const [sharingWhatsappOrderId, setSharingWhatsappOrderId] = useState<string | null>(null);
  const [whatsappImageStatus, setWhatsappImageStatus] = useState<{
    orderId: string;
    status: Exclude<ShareReceiptImageResult, 'cancelled'>;
  } | null>(null);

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
    'added' | 'removed' | 'available' | 'out_of_stock' | 'price_updated' | 'offer_cancelled' | null
  >(null);
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [prodStockFilter, setProdStockFilter] = useState<'all' | 'available' | 'out_of_stock'>(
    'all'
  );
  const [prodSearchQuery, setProdSearchQuery] = useState('');
  const [editingPriceProductId, setEditingPriceProductId] = useState<string | null>(null);
  const [editNewPrice, setEditNewPrice] = useState('');
  const [editOldPrice, setEditOldPrice] = useState('');
  const [editOfferNoteEn, setEditOfferNoteEn] = useState('');
  const [editOfferNoteTa, setEditOfferNoteTa] = useState('');
  const [editPriceError, setEditPriceError] = useState<string | null>(null);
  const [offerDraft, setOfferDraft] = useState<StoreOfferDetails>(storeOffers);
  const [offerNotice, setOfferNotice] = useState<
    'saved' | 'reset' | 'badge_applied' | 'product_updated' | 'cancelled' | 'product_cancelled' | null
  >(null);
  const [offerProdSearchQuery, setOfferProdSearchQuery] = useState('');
  const [movedToDeliveryOrderId, setMovedToDeliveryOrderId] = useState<string | null>(null);
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [copiedTrackingOrderId, setCopiedTrackingOrderId] = useState<string | null>(null);
  const [trackingStatusFilter, setTrackingStatusFilter] = useState<'all' | OrderStatus>('all');
  const [trackingSearchQuery, setTrackingSearchQuery] = useState('');
  const [statusDispatchTarget, setStatusDispatchTarget] = useState<{
    orderId: string;
    status: OrderStatus;
  } | null>(null);
  const [paymentSearchQuery, setPaymentSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [copiedPaymentField, setCopiedPaymentField] = useState<string | null>(null);

  const isOfficer = isSignedIn && profile.role === 'officer';
  const isOfficerAuth = authRole === 'officer';

  const activeOrders = orderHistory.filter((o) => (o.orderStatus ?? 'Pending') !== 'Delivered');
  const deliveredOrders = orderHistory.filter((o) => o.orderStatus === 'Delivered');

  const selectedReceiptOrder = selectedReceiptOrderId
    ? orderHistory.find((o) => o.id === selectedReceiptOrderId) ?? null
    : null;

  useEffect(() => {
    if (open) {
      setAuthRole(initialAuthRole);
    }
  }, [open, initialAuthRole]);

  useEffect(() => {
    setDraft(profile);
    if (
      authRole === 'customer' &&
      (profile.role ?? 'customer') === 'customer' &&
      profile.userId
    ) {
      setLoginUserId(profile.userId);
      setLoginOfficerName('');
    } else if (!isSignedIn) {
      setLoginUserId('');
      setLoginOfficerName('');
    }
  }, [profile, open, isSignedIn, authRole]);

  useEffect(() => {
    if (!open) {
      setAuthMode('signIn');
      setAuthError(null);
      setLoginPassword('');
      setRegPassword('');
      setResetStep('request');
      setResetChannel('phone');
      setResetPhone('');
      setResetEmail('');
      setResetOtpInput('');
      setOtpSentInfo(null);
      setOtpResendCooldown(0);
      setResetNewPassword('');
      setResetConfirmPassword('');
      setShowResetNewPassword(false);
      setShowResetConfirmPassword(false);
      setResetSuccessNotice(false);
      setNewPassword('');
      setShowLoginPassword(false);
      setShowRegPassword(false);
      setShowNewPassword(false);
      setProfileError(null);
      setSavedFeedback(false);
      setAddOfficerError(null);
      setAddOfficerSuccess(false);
      setNewOfficerPassword('');
      setShowNewOfficerPassword(false);
      setAddSellerError(null);
      setAddSellerSuccess(false);
      setNewSellerPassword('');
      setNewSellerSendToPhone('');
      setShowNewSellerPassword(false);
      setCreatedSellerDispatch(null);
      setSellerMsgCopied(false);
      setSelectedReceiptOrderId(null);
      setReceiptCopied(false);
      setSharingWhatsappOrderId(null);
      setWhatsappImageStatus(null);
      setProdError(null);
      setProdNotice(null);
      setShowAddProductForm(false);
      setProdStockFilter('all');
      setProdSearchQuery('');
      setEditingPriceProductId(null);
      setEditNewPrice('');
      setEditOldPrice('');
      setEditOfferNoteEn('');
      setEditOfferNoteTa('');
      setEditPriceError(null);
      setOfferNotice(null);
      setOfferProdSearchQuery('');
      setMovedToDeliveryOrderId(null);
      setOrderSearchQuery('');
      setCopiedTrackingOrderId(null);
      setTrackingStatusFilter('all');
      setTrackingSearchQuery('');
      setStatusDispatchTarget(null);
      setPaymentSearchQuery('');
      setPaymentFilter('all');
      setCopiedPaymentField(null);
    }
  }, [open]);

  useEffect(() => {
    setOfferDraft(storeOffers);
  }, [storeOffers, open, activeTab]);

  useEffect(() => {
    setSelectedReceiptOrderId(null);
    setReceiptCopied(false);
    setSharingWhatsappOrderId(null);
    setWhatsappImageStatus(null);
    setProdError(null);
    setProdNotice(null);
    setShowAddProductForm(false);
    setProdStockFilter('all');
    setProdSearchQuery('');
    setEditingPriceProductId(null);
    setEditNewPrice('');
    setEditOldPrice('');
    setEditOfferNoteEn('');
    setEditOfferNoteTa('');
    setEditPriceError(null);
    setOfferNotice(null);
    setOfferProdSearchQuery('');
    setMovedToDeliveryOrderId(null);
    setOrderSearchQuery('');
    setCopiedTrackingOrderId(null);
    setTrackingStatusFilter('all');
    setTrackingSearchQuery('');
    setStatusDispatchTarget(null);
    setPaymentSearchQuery('');
    setCopiedPaymentField(null);
  }, [activeTab]);

  useEffect(() => {
    if (otpResendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setOtpResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [otpResendCooldown]);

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

  const formattedAddress = [profile.address, profile.city, profile.pincode]
    .filter((part) => part.trim().length > 0)
    .join(', ');

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedUserId = loginUserId.trim();

    if (cleanedUserId.length < 3 || /\s/.test(cleanedUserId)) {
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
    const errKey = await onSignInCredentials(
      cleanedUserId,
      loginPassword,
      authRole,
      isOfficerAuth ? loginOfficerName.trim() : undefined
    );
    setAuthSubmitting(false);

    if (errKey === 'invalid' || errKey === 'wrong_role') {
      setAuthError(t.invalidCredentialsError);
    } else if (!errKey) {
      setLoginPassword('');
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedUserId = regUserId.trim();
    const trimmedName = regName.trim();
    const digits = normalizeDigits(regPhone);

    if (cleanedUserId.length < 3 || /\s/.test(cleanedUserId)) {
      setAuthError(t.userIdError);
      return;
    }
    if (regPassword.length < 4) {
      setAuthError(t.passwordError);
      return;
    }
    if (!trimmedName) {
      setAuthError(t.nameError);
      return;
    }
    if (digits.length < 10) {
      setAuthError(t.phoneError);
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    setResetSuccessNotice(false);
    const errKey = await onRegisterAccount({
      userId: cleanedUserId,
      password: regPassword,
      role: authRole,
      name: trimmedName,
      phone: regPhone.trim(),
      email: regEmail.trim(),
    });
    setAuthSubmitting(false);

    if (errKey === 'taken') {
      setAuthError(t.userIdTakenError);
    } else if (!errKey) {
      setRegPassword('');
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
    const cleanedUserId = resetUserId.trim();
    if (cleanedUserId.length < 3 || /\s/.test(cleanedUserId)) {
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
      userId: cleanedUserId,
      channel: resetChannel,
      contact,
      role: authRole,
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

    const cleanedUserId = resetUserId.trim();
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
      userId: cleanedUserId,
      channel: resetChannel,
      contact,
      otp: cleanedOtp,
      newPassword: resetNewPassword,
      role: authRole,
    });
    setAuthSubmitting(false);

    if (errKey) {
      setAuthError(mapResetError(errKey));
      return;
    }

    setLoginUserId(cleanedUserId);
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

  const handleAddOfficerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedUserId = newOfficerId.trim();
    const trimmedName = newOfficerName.trim();
    const digits = normalizeDigits(newOfficerPhone);

    if (cleanedUserId.length < 3 || /\s/.test(cleanedUserId)) {
      setAddOfficerError(t.userIdError);
      return;
    }
    if (newOfficerPassword.length < 4) {
      setAddOfficerError(t.passwordError);
      return;
    }
    if (!trimmedName) {
      setAddOfficerError(t.nameError);
      return;
    }
    if (digits.length < 10) {
      setAddOfficerError(t.phoneError);
      return;
    }

    setAddOfficerSubmitting(true);
    setAddOfficerError(null);
    setAddOfficerSuccess(false);
    const errKey = await onAddOfficer({
      userId: cleanedUserId,
      password: newOfficerPassword,
      name: trimmedName,
      phone: newOfficerPhone.trim(),
      email: newOfficerEmail.trim(),
    });
    setAddOfficerSubmitting(false);

    if (errKey === 'taken') {
      setAddOfficerError(t.userIdTakenError);
      return;
    }

    setNewOfficerId('');
    setNewOfficerPassword('');
    setNewOfficerName('');
    setNewOfficerPhone('');
    setNewOfficerEmail('');
    setShowNewOfficerPassword(false);
    setAddOfficerSuccess(true);
    window.setTimeout(() => setAddOfficerSuccess(false), 4000);
  };

  const handleAddSellerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedUserId = newSellerId.trim();
    const trimmedName = newSellerName.trim();
    const digits = normalizeDigits(newSellerPhone);

    if (cleanedUserId.length < 3 || /\s/.test(cleanedUserId)) {
      setAddSellerError(t.userIdError);
      return;
    }
    if (newSellerPassword.length < 4) {
      setAddSellerError(t.passwordError);
      return;
    }
    if (!trimmedName) {
      setAddSellerError(t.nameError);
      return;
    }
    if (digits.length < 10) {
      setAddSellerError(t.phoneError);
      return;
    }

    const createdPassword = newSellerPassword;
    const createdFarmName = newSellerFarmName.trim() || `${trimmedName} Farm`;
    const registeredPhone = newSellerPhone.trim();
    const optionalTargetPhone = newSellerSendToPhone.trim();

    if (optionalTargetPhone && normalizeDigits(optionalTargetPhone).length < 10) {
      setAddSellerError(t.phoneError);
      return;
    }

    setAddSellerSubmitting(true);
    setAddSellerError(null);
    setAddSellerSuccess(false);
    const errKey = await onAddSeller({
      userId: cleanedUserId,
      password: createdPassword,
      name: trimmedName,
      farmName: createdFarmName,
      phone: registeredPhone,
      email: newSellerEmail.trim(),
      city: newSellerCity.trim() || 'Yercaud, Salem',
    });
    setAddSellerSubmitting(false);

    if (errKey === 'taken') {
      setAddSellerError(t.userIdTakenError);
      return;
    }

    setCreatedSellerDispatch({
      userId: cleanedUserId,
      password: createdPassword,
      name: trimmedName,
      farmName: createdFarmName,
      registeredPhone,
      givenPhone: optionalTargetPhone,
      useGivenPhone: Boolean(optionalTargetPhone),
      loginUrl: buildSellerLoginUrl(),
    });
    setSellerMsgCopied(false);
    setNewSellerId('');
    setNewSellerPassword('');
    setNewSellerName('');
    setNewSellerFarmName('');
    setNewSellerPhone('');
    setNewSellerEmail('');
    setNewSellerCity('Yercaud, Salem');
    setNewSellerSendToPhone('');
    setShowNewSellerPassword(false);
    setAddSellerSuccess(true);
    window.setTimeout(() => setAddSellerSuccess(false), 5000);
  };

  const handleSettingsSubmit = async (e: FormEvent) => {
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
        userId: cleanedUserId,
        name: trimmedName,
        farmName: draft.farmName?.trim() ?? '',
        phone: draft.phone.trim(),
        altPhone: draft.altPhone.trim(),
        email: draft.email.trim(),
        address: draft.address.trim(),
        city: draft.city.trim(),
        pincode: draft.pincode.trim(),
        preferredPaymentMode: profile.preferredPaymentMode,
        savedUpiId: profile.savedUpiId,
      },
      newPassword.length > 0 ? newPassword : undefined
    );

    if (errKey === 'taken') {
      setProfileError(t.userIdTakenError);
      return;
    }

    setNewPassword('');
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleCopyReceipt = async (order: OrderRecord) => {
    try {
      await navigator.clipboard.writeText(buildFormattedReceiptText(order));
      setReceiptCopied(true);
      window.setTimeout(() => setReceiptCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyPaymentField = async (fieldKey: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPaymentField(fieldKey);
      window.setTimeout(() => {
        setCopiedPaymentField((prev) => (prev === fieldKey ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleShareReceiptImageToWhatsapp = async (order: OrderRecord) => {
    if (sharingWhatsappOrderId === order.id) return;
    setSharingWhatsappOrderId(order.id);
    try {
      const result = await shareReceiptImageToWhatsapp(order, lang);
      if (result !== 'cancelled') {
        setWhatsappImageStatus({ orderId: order.id, status: result });
      }
    } finally {
      setSharingWhatsappOrderId((prev) => (prev === order.id ? null : prev));
    }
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
      setProdError(t.officer.productNameError);
      return;
    }
    if (!Number.isFinite(parsedNew) || parsedNew <= 0) {
      setProdError(t.officer.productPriceError);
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#F7F8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#DCE2D4] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            {isSignedIn ? (
              isOfficer ? (
                <ShieldCheck className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
              ) : (
                <User className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
              )
            ) : isOfficerAuth ? (
              <ShieldCheck className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
            ) : (
              <User className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
            )}
            <div>
              <h2
                id="account-drawer-title"
                className="font-display text-lg font-semibold text-[#141A15]"
              >
                {isSignedIn
                  ? isOfficer
                    ? t.officer.roleBadge
                    : t.profileTitle
                  : isOfficerAuth
                    ? t.roleTabs.officer
                    : t.roleTabs.customer}
              </h2>
              {isSignedIn && isOfficer && (
                <p className="text-xs font-medium text-[#465347]">
                  {profile.name} · {t.officer.officerIdLabel}:{' '}
                  <span className="font-semibold text-[#143D24]">{profile.userId}</span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account drawer"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#4E5B50] transition-colors hover:bg-[#EFF2EA] hover:text-[#141A15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Horizontal Settings Menu Bar when signed in */}
        {isSignedIn && (
          <nav
            aria-label="Account menu bar"
            className="flex items-center justify-between gap-1 overflow-x-auto border-b border-[#DCE2D4] bg-white px-4"
          >
            <div role="tablist" className="flex items-center gap-1">
              {isOfficer ? (
                <>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'history'}
                    onClick={() => onChangeTab('history')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'history'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuOrders}</span>
                    {activeOrders.length > 0 && (
                      <span className="tabular-nums text-[11px] text-[#5B685C]">
                        ({activeOrders.length})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'deliveryHistory'}
                    onClick={() => onChangeTab('deliveryHistory')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'deliveryHistory'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuDeliveryHistory}</span>
                    {deliveredOrders.length > 0 && (
                      <span className="tabular-nums text-[11px] text-[#5B685C]">
                        ({deliveredOrders.length})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'trackingHistory'}
                    onClick={() => onChangeTab('trackingHistory')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'trackingHistory'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <PackageSearch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuTrackingHistory}</span>
                    {orderHistory.length > 0 && (
                      <span className="tabular-nums text-[11px] text-[#5B685C]">
                        ({orderHistory.length})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'payments'}
                    onClick={() => onChangeTab('payments')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'payments'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.payments}</span>
                    {orderHistory.length > 0 && (
                      <span className="tabular-nums text-[11px] text-[#5B685C]">
                        ({orderHistory.length})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'products'}
                    onClick={() => onChangeTab('products')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'products'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Sprout className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuProducts}</span>
                    <span className="tabular-nums text-[11px] text-[#5B685C]">
                      ({products.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'offers'}
                    onClick={() => onChangeTab('offers')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'offers'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuOffers}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'officers'}
                    onClick={() => onChangeTab('officers')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'officers'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuOfficers}</span>
                    <span className="tabular-nums text-[11px] text-[#5B685C]">
                      ({officerAccounts.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'sellers'}
                    onClick={() => onChangeTab('sellers')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'sellers'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.officer.menuSellers}</span>
                    <span className="tabular-nums text-[11px] text-[#5B685C]">
                      ({sellerAccounts.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'profile'}
                    onClick={() => onChangeTab('profile')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'profile'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.profile}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'settings'}
                    onClick={() => onChangeTab('settings')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'settings'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.settings}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'profile'}
                    onClick={() => onChangeTab('profile')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'profile'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.profile}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'settings'}
                    onClick={() => onChangeTab('settings')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'settings'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.settings}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'payments'}
                    onClick={() => onChangeTab('payments')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'payments'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.payments}</span>
                    {orderHistory.length > 0 && (
                      <span className="tabular-nums text-[11px] text-[#5B685C]">
                        ({orderHistory.length})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'history'}
                    onClick={() => onChangeTab('history')}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                      activeTab === 'history'
                        ? 'border-[#1A4D2E] text-[#143D24]'
                        : 'border-transparent text-[#5B685C] hover:text-[#141A15]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.menuBar.history}</span>
                    {orderHistory.length > 0 && (
                      <span className="tabular-nums text-[11px] text-[#5B685C]">
                        ({orderHistory.length})
                      </span>
                    )}
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#9B3B1B] transition-colors duration-150 hover:bg-[#EFF2EA]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.menuBar.logout}</span>
            </button>
          </nav>
        )}

        {/* Signed-out view: Customer Login / Officer Login + Sign In / Create Account */}
        {!isSignedIn ? (
          <form
            onSubmit={
              authMode === 'signIn'
                ? handleSignInSubmit
                : authMode === 'register'
                  ? handleRegisterSubmit
                  : handleForgotSubmit
            }
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {initialAuthRole === 'officer' && (
                <div className="flex items-center gap-2 rounded-lg border border-[#DCE2D4] bg-white px-3 py-2 text-xs font-semibold text-[#143D24]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1A4D2E]" aria-hidden="true" />
                  <span>{t.roleTabs.officer}</span>
                </div>
              )}

              {loginToOrderNotice && !isOfficerAuth && (
                <div
                  role="status"
                  className="rounded-lg border border-[#1A4D2E]/30 bg-[#1A4D2E]/8 px-3.5 py-3 text-xs text-[#143D24]"
                >
                  <p className="font-semibold">
                    {COPY[lang].loginFirstToOrder.drawerBannerTitle}
                  </p>
                  <p className="mt-1 leading-relaxed text-[#4E5B50]">
                    {COPY[lang].loginFirstToOrder.drawerBannerSubtitle}
                  </p>
                </div>
              )}

              <p className="text-sm leading-relaxed text-[#4E5B50]">
                {isOfficerAuth ? t.officer.signInSubtitle : t.signInSubtitle}
              </p>

              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signIn'}
                  onClick={() => {
                    setAuthMode('signIn');
                    setAuthError(null);
                    setResetSuccessNotice(false);
                    setResetStep('request');
                    setOtpSentInfo(null);
                    setResetOtpInput('');
                  }}
                  className={`min-h-[36px] cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    authMode === 'signIn'
                      ? 'bg-white text-[#143D24] shadow-xs'
                      : 'text-[#4E5B50] hover:text-[#141A15]'
                  }`}
                >
                  {t.authTabs.signIn}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                    setResetSuccessNotice(false);
                    setResetStep('request');
                    setOtpSentInfo(null);
                    setResetOtpInput('');
                  }}
                  className={`min-h-[36px] cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    authMode === 'register'
                      ? 'bg-white text-[#143D24] shadow-xs'
                      : 'text-[#4E5B50] hover:text-[#141A15]'
                  }`}
                >
                  {isOfficerAuth ? t.officer.registerTab : t.authTabs.register}
                </button>
              </div>

              {authMode === 'signIn' &&
                !isOfficerAuth &&
                hasLegacySavedProfile &&
                profile.name &&
                profile.phone && (
                  <div className="rounded-xl border border-[#DCE2D4] bg-white p-4">
                    <p className="text-xs font-medium text-[#5B685C]">{t.quickContinue}</p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#141A15]">
                          {profile.name}
                        </p>
                        <p className="tabular-nums text-xs text-[#4E5B50]">{profile.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={onQuickContinue}
                        className="min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                      >
                        {t.signInBtn}
                      </button>
                    </div>
                  </div>
                )}

              {authMode === 'signIn' ? (
                <div className="space-y-4 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <div>
                    <label
                      htmlFor="login-userid"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {isOfficerAuth ? t.officer.officerIdLabel : t.userId}
                    </label>
                    <div className="relative mt-1.5">
                      {isOfficerAuth ? (
                        <ShieldCheck
                          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                          aria-hidden="true"
                        />
                      ) : (
                        <User
                          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                          aria-hidden="true"
                        />
                      )}
                      <input
                        id="login-userid"
                        type="text"
                        required
                        autoComplete="username"
                        value={loginUserId}
                        onChange={(e) => setLoginUserId(e.target.value)}
                        placeholder={
                          isOfficerAuth ? t.officer.officerIdPlaceholder : t.userIdPlaceholder
                        }
                        className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-3.5 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {isOfficerAuth && (
                    <div>
                      <label
                        htmlFor="login-officer-name"
                        className="block text-xs font-semibold text-[#465347]"
                      >
                        {t.officer.officerNameLabel}
                      </label>
                      <div className="relative mt-1.5">
                        <User
                          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                          aria-hidden="true"
                        />
                        <input
                          id="login-officer-name"
                          type="text"
                          value={loginOfficerName}
                          onChange={(e) => setLoginOfficerName(e.target.value)}
                          placeholder={t.officer.officerNamePlaceholder}
                          className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-3.5 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-[#465347]"
                      >
                        {t.password}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetUserId(loginUserId);
                          setResetStep('request');
                          setResetChannel('phone');
                          setResetPhone('');
                          setResetEmail('');
                          setResetOtpInput('');
                          setOtpSentInfo(null);
                          setOtpResendCooldown(0);
                          setResetNewPassword('');
                          setResetConfirmPassword('');
                          setAuthError(null);
                          setResetSuccessNotice(false);
                          setAuthMode('forgot');
                        }}
                        className="cursor-pointer text-xs font-semibold text-[#1A4D2E] hover:underline"
                      >
                        {t.forgotPasswordLink}
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <Lock
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-10 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={
                          showLoginPassword ? t.hidePasswordLabel : t.showPasswordLabel
                        }
                        className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {resetSuccessNotice && (
                    <div className="flex items-center gap-2 rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] px-3 py-2 text-xs font-semibold text-[#143D24]">
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t.passwordResetSuccess}</span>
                    </div>
                  )}

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                      {authError}
                    </p>
                  )}
                </div>
              ) : authMode === 'forgot' ? (
                <div className="space-y-4 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <div className="flex items-start justify-between gap-2 border-b border-[#EFF2EA] pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#141A15]">
                        {t.forgotPasswordTitle}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4E5B50]">
                        {t.forgotPasswordSubtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signIn');
                        setResetStep('request');
                        setOtpSentInfo(null);
                        setResetOtpInput('');
                        setAuthError(null);
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold text-[#1A4D2E] hover:underline"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.backToSignInBtn}</span>
                    </button>
                  </div>

                  {resetStep === 'request' ? (
                    <>
                      <div>
                        <label
                          htmlFor="reset-userid"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {isOfficerAuth ? t.officer.officerIdLabel : t.userId}
                        </label>
                        <input
                          id="reset-userid"
                          type="text"
                          required
                          autoComplete="username"
                          value={resetUserId}
                          onChange={(e) => setResetUserId(e.target.value)}
                          placeholder={
                            isOfficerAuth ? t.officer.officerIdPlaceholder : t.userIdPlaceholder
                          }
                          className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-[#465347]">
                          {t.otpChannelLabel}
                        </span>
                        <div
                          role="tablist"
                          aria-label={t.otpChannelLabel}
                          className="mt-1.5 grid grid-cols-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-1"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={resetChannel === 'phone'}
                            onClick={() => {
                              setResetChannel('phone');
                              setAuthError(null);
                            }}
                            className={`inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                              resetChannel === 'phone'
                                ? 'bg-white text-[#143D24] shadow-xs'
                                : 'text-[#4E5B50] hover:text-[#141A15]'
                            }`}
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.otpChannelPhone}</span>
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={resetChannel === 'email'}
                            onClick={() => {
                              setResetChannel('email');
                              setAuthError(null);
                            }}
                            className={`inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                              resetChannel === 'email'
                                ? 'bg-white text-[#143D24] shadow-xs'
                                : 'text-[#4E5B50] hover:text-[#141A15]'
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
                            htmlFor="reset-phone"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.registeredPhoneLabel}
                          </label>
                          <div className="relative mt-1.5">
                            <Phone
                              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                              aria-hidden="true"
                            />
                            <input
                              id="reset-phone"
                              type="tel"
                              required
                              value={resetPhone}
                              onChange={(e) => setResetPhone(e.target.value)}
                              placeholder={t.phonePlaceholder}
                              className="tabular-nums w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-3.5 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label
                            htmlFor="reset-email"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.registeredEmailLabel}
                          </label>
                          <div className="relative mt-1.5">
                            <Mail
                              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                              aria-hidden="true"
                            />
                            <input
                              id="reset-email"
                              type="email"
                              required
                              value={resetEmail}
                              onChange={(e) => setResetEmail(e.target.value)}
                              placeholder={t.emailPlaceholder}
                              className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-3.5 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {otpSentInfo && (
                        <div className="space-y-2 rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#143D24]">
                                {t.otpSentToLabel}{' '}
                                <span className="tabular-nums font-bold">
                                  {otpSentInfo.maskedTarget}
                                </span>
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#465347]">
                                {t.otpValidityNote}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setResetStep('request');
                                setResetOtpInput('');
                                setAuthError(null);
                              }}
                              className="shrink-0 cursor-pointer text-[11px] font-semibold text-[#1A4D2E] hover:underline"
                            >
                              {t.changeContactBtn}
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 rounded-md border border-[#DCE2D4] bg-white px-3 py-2">
                            <p className="text-xs text-[#465347]">
                              {t.otpVerificationCodeLabel}:{' '}
                              <span className="tabular-nums font-bold tracking-widest text-[#143D24]">
                                {otpSentInfo.otpCode}
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setResetOtpInput(otpSentInfo.otpCode);
                                if (authError) setAuthError(null);
                              }}
                              className="cursor-pointer rounded border border-[#1A4D2E]/30 bg-[#EFF2EA] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                            >
                              {t.fillOtpBtn}
                            </button>
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="reset-otp-input"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.otpInputLabel}
                          </label>
                          <button
                            type="button"
                            disabled={otpResendCooldown > 0}
                            onClick={handleSendOtpAction}
                            className="cursor-pointer text-xs font-semibold text-[#1A4D2E] hover:underline disabled:cursor-not-allowed disabled:text-[#7A877B] disabled:no-underline"
                          >
                            {otpResendCooldown > 0
                              ? `${t.resendInLabel} ${otpResendCooldown}s`
                              : t.resendOtpBtn}
                          </button>
                        </div>
                        <input
                          id="reset-otp-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          autoComplete="one-time-code"
                          value={resetOtpInput}
                          onChange={(e) => {
                            setResetOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (authError) setAuthError(null);
                          }}
                          placeholder={t.otpInputPlaceholder}
                          className="tabular-nums mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm font-semibold tracking-widest text-[#141A15] placeholder-[#7A877B] placeholder:tracking-normal focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reset-new-password"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.newPassword.replace(/\s*\(.*?\)/, '')}
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="reset-new-password"
                            type={showResetNewPassword ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            value={resetNewPassword}
                            onChange={(e) => setResetNewPassword(e.target.value)}
                            placeholder={t.passwordPlaceholder}
                            className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetNewPassword((prev) => !prev)}
                            aria-label={
                              showResetNewPassword ? t.hidePasswordLabel : t.showPasswordLabel
                            }
                            className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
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
                          htmlFor="reset-confirm-password"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.confirmPasswordLabel}
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="reset-confirm-password"
                            type={showResetConfirmPassword ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            value={resetConfirmPassword}
                            onChange={(e) => setResetConfirmPassword(e.target.value)}
                            placeholder={t.passwordPlaceholder}
                            className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetConfirmPassword((prev) => !prev)}
                            aria-label={
                              showResetConfirmPassword
                                ? t.hidePasswordLabel
                                : t.showPasswordLabel
                            }
                            className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
                          >
                            {showResetConfirmPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                      {authError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-[#DCE2D4] bg-white p-4">
                  <div>
                    <label
                      htmlFor="reg-userid"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {isOfficerAuth ? t.officer.officerIdLabel : t.userId}
                    </label>
                    <input
                      id="reg-userid"
                      type="text"
                      required
                      autoComplete="username"
                      value={regUserId}
                      onChange={(e) => setRegUserId(e.target.value)}
                      placeholder={
                        isOfficerAuth ? t.officer.officerIdPlaceholder : t.userIdPlaceholder
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.password}
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={
                          showRegPassword ? t.hidePasswordLabel : t.showPasswordLabel
                        }
                        className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
                      >
                        {showRegPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {isOfficerAuth ? t.officer.officerNameLabel : t.fullName}
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={
                        isOfficerAuth ? t.officer.officerNamePlaceholder : t.fullNamePlaceholder
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.phone}
                    </label>
                    <div className="relative mt-1.5">
                      <Phone
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder={t.phonePlaceholder}
                        className="tabular-nums w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2.5 pr-3.5 pl-10 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.email}
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                      {authError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24] disabled:opacity-60"
              >
                {isOfficerAuth ? (
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {authMode === 'signIn'
                    ? isOfficerAuth
                      ? t.officer.signInBtn
                      : t.signInBtn
                    : authMode === 'forgot'
                      ? resetStep === 'request'
                        ? t.sendOtpBtn
                        : t.resetPasswordBtn
                      : isOfficerAuth
                        ? t.officer.registerBtn
                        : t.registerBtn}
                </span>
              </button>
            </div>
          </form>
        ) : activeTab === 'profile' ? (
          /* Profile Overview Tab */
          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
            <div className="space-y-5">
              <div className="rounded-xl border border-[#DCE2D4] bg-white p-5">
                <p className="text-xs font-medium text-[#5B685C]">
                  {isOfficer
                    ? `${t.officer.roleBadge} · ${t.signedInLabel}`
                    : `${t.profileOverview.memberTitle} · ${t.signedInLabel}`}
                </p>
                <h3 className="font-display mt-1 text-xl font-semibold text-[#141A15]">
                  {profile.name}
                </h3>
                <p className="tabular-nums mt-0.5 text-sm font-medium text-[#1A4D2E]">
                  {profile.phone}
                </p>

                <dl className="mt-5 divide-y divide-[#EFF2EA] border-t border-[#EFF2EA] text-sm">
                  {isOfficer && (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#5B685C]">{t.officer.officerNameLabel}</dt>
                      <dd className="font-semibold text-[#141A15]">{profile.name}</dd>
                    </div>
                  )}
                  {profile.userId && (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#5B685C]">
                        {isOfficer ? t.officer.officerIdLabel : t.profileOverview.userIdLabel}
                      </dt>
                      <dd className="font-semibold text-[#141A15]">{profile.userId}</dd>
                    </div>
                  )}
                  {profile.altPhone && (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#5B685C]">{t.altPhone}</dt>
                      <dd className="tabular-nums font-medium text-[#141A15]">
                        {profile.altPhone}
                      </dd>
                    </div>
                  )}
                  {profile.email && (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#5B685C]">{t.email}</dt>
                      <dd className="truncate font-medium text-[#141A15]">{profile.email}</dd>
                    </div>
                  )}
                  <div className="py-3">
                    <dt className="text-[#5B685C]">{t.address}</dt>
                    <dd className="mt-1 text-sm leading-relaxed font-medium text-[#141A15]">
                      {formattedAddress || t.profileOverview.noAddress}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-[#5B685C]">{t.profileOverview.languagePref}</dt>
                    <dd className="font-medium text-[#141A15]">
                      {profile.preferredLanguage === 'ta' ? 'தமிழ்' : 'English'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-[#5B685C]">{t.profileOverview.autoFillStatus}</dt>
                    <dd className="font-medium text-[#141A15]">
                      {profile.autoFillCheckout
                        ? t.profileOverview.enabled
                        : t.profileOverview.disabled}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-[#5B685C]">{t.profileOverview.ordersPlaced}</dt>
                    <dd className="tabular-nums font-semibold text-[#143D24]">
                      {orderHistory.length}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onChangeTab('settings')}
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.profileOverview.editSettingsBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeTab('history')}
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-4 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                >
                  {isOfficer ? (
                    <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isOfficer ? t.officer.menuOrders : t.profileOverview.viewHistoryBtn}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onChangeTab('payments')}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-4 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
              >
                <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.profileOverview.viewPaymentsBtn}</span>
              </button>

              {isOfficer && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeTab('deliveryHistory')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-3 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {t.officer.menuDeliveryHistory} ({deliveredOrders.length})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTab('trackingHistory')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-3 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                    >
                      <PackageSearch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {t.officer.menuTrackingHistory} ({orderHistory.length})
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeTab('products')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-3 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                    >
                      <Sprout className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.officer.menuProducts}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTab('officers')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-3 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                    >
                      <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.officer.addOfficerHeading}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeTab('sellers')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-3 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                    >
                      <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.officer.addSellerHeading}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTab('offers')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-3 py-2.5 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                    >
                      <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.officer.offersHeading}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'settings' ? (
          /* Settings Tab */
          <form onSubmit={handleSettingsSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Credentials Section */}
              <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                <div>
                  <label
                    htmlFor="profile-userid"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.userId}
                  </label>
                  <input
                    id="profile-userid"
                    type="text"
                    required
                    value={draft.userId}
                    onChange={(e) => setDraft((d) => ({ ...d, userId: e.target.value }))}
                    placeholder={t.userIdPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-new-password"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.newPassword}
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="profile-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t.newPasswordPlaceholder}
                      className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2 pr-10 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? t.hidePasswordLabel : t.showPasswordLabel}
                      className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Contact & Delivery Details */}
              <div className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.fullName}
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                    placeholder={t.fullNamePlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.phone}
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      required
                      value={draft.phone}
                      onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
                      placeholder={t.phonePlaceholder}
                      className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-alt-phone"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.altPhone}
                    </label>
                    <input
                      id="profile-alt-phone"
                      type="tel"
                      value={draft.altPhone}
                      onChange={(e) => setDraft((d) => ({ ...d, altPhone: e.target.value }))}
                      placeholder={t.altPhonePlaceholder}
                      className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.email}
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                    placeholder={t.emailPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-address"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.address}
                  </label>
                  <textarea
                    id="profile-address"
                    rows={2}
                    value={draft.address}
                    onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))}
                    placeholder={t.addressPlaceholder}
                    className="mt-1 w-full resize-none rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="profile-city"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.city}
                    </label>
                    <input
                      id="profile-city"
                      type="text"
                      value={draft.city}
                      onChange={(e) => setDraft((d) => ({ ...d, city: e.target.value }))}
                      placeholder={t.cityPlaceholder}
                      className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-pincode"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.pincode}
                    </label>
                    <input
                      id="profile-pincode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={draft.pincode}
                      onChange={(e) => setDraft((d) => ({ ...d, pincode: e.target.value }))}
                      placeholder={t.pincodePlaceholder}
                      className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[#DCE2D4] bg-white p-4">
                <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                  {t.preferencesTitle}
                </p>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#141A15]">{t.languageLabel}</span>
                  <div className="inline-flex items-center rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, preferredLanguage: 'en' }));
                        onChangeLang('en');
                      }}
                      className={`min-h-[32px] cursor-pointer whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                        draft.preferredLanguage === 'en'
                          ? 'bg-white text-[#143D24] shadow-xs'
                          : 'text-[#4E5B50] hover:text-[#141A15]'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, preferredLanguage: 'ta' }));
                        onChangeLang('ta');
                      }}
                      className={`min-h-[32px] cursor-pointer whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                        draft.preferredLanguage === 'ta'
                          ? 'bg-white text-[#143D24] shadow-xs'
                          : 'text-[#4E5B50] hover:text-[#141A15]'
                      }`}
                    >
                      தமிழ்
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-3 border-t border-[#EFF2EA] pt-3.5 text-sm text-[#141A15]">
                  <input
                    type="checkbox"
                    checked={draft.autoFillCheckout}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, autoFillCheckout: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#C6D0BD] accent-[#1A4D2E]"
                  />
                  <span className="text-xs leading-relaxed text-[#465347]">{t.autoFillLabel}</span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 border-t border-[#EFF2EA] pt-3.5 text-sm text-[#141A15]">
                  <input
                    type="checkbox"
                    checked={draft.whatsappUpdates}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, whatsappUpdates: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#C6D0BD] accent-[#1A4D2E]"
                  />
                  <span className="text-xs leading-relaxed text-[#465347]">
                    {t.whatsappAlertsLabel}
                  </span>
                </label>
              </div>

              {profileError && (
                <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                  {profileError}
                </p>
              )}

              {savedFeedback && (
                <div className="flex items-center gap-2 rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] px-3.5 py-2.5 text-xs font-semibold text-[#143D24]">
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.savedNotice}</span>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onClearSavedProfile}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#7A877B] transition-colors hover:text-[#9B3B1B]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.clearDataBtn}</span>
                </button>
              </div>
            </div>

            <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.saveBtn}</span>
              </button>
            </div>
          </form>
        ) : activeTab === 'officers' && isOfficer ? (
          /* Store Officers Team Management Tab (One Officer Add Other Officer) */
          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-base font-semibold text-[#141A15]">
                  {t.officer.teamHeading}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                  {t.officer.teamSubtitle}
                </p>
              </div>

              <form
                onSubmit={handleAddOfficerSubmit}
                className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4"
              >
                <div className="flex items-center gap-2 border-b border-[#EFF2EA] pb-2.5">
                  <UserPlus className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
                  <h4 className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
                    {t.officer.addOfficerHeading}
                  </h4>
                </div>

                <div>
                  <label
                    htmlFor="new-officer-userid"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.officer.officerIdLabel}
                  </label>
                  <input
                    id="new-officer-userid"
                    type="text"
                    required
                    value={newOfficerId}
                    onChange={(e) => setNewOfficerId(e.target.value)}
                    placeholder={t.officer.officerIdPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-officer-password"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.password}
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="new-officer-password"
                      type={showNewOfficerPassword ? 'text' : 'password'}
                      required
                      value={newOfficerPassword}
                      onChange={(e) => setNewOfficerPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2 pr-10 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewOfficerPassword((prev) => !prev)}
                      aria-label={
                        showNewOfficerPassword ? t.hidePasswordLabel : t.showPasswordLabel
                      }
                      className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
                    >
                      {showNewOfficerPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-officer-name"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.officer.officerNameLabel}
                  </label>
                  <input
                    id="new-officer-name"
                    type="text"
                    required
                    value={newOfficerName}
                    onChange={(e) => setNewOfficerName(e.target.value)}
                    placeholder={t.officer.officerNamePlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-officer-phone"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.phone}
                    </label>
                    <input
                      id="new-officer-phone"
                      type="tel"
                      required
                      value={newOfficerPhone}
                      onChange={(e) => setNewOfficerPhone(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-officer-email"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.email}
                    </label>
                    <input
                      id="new-officer-email"
                      type="email"
                      value={newOfficerEmail}
                      onChange={(e) => setNewOfficerEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {addOfficerError && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                    {addOfficerError}
                  </p>
                )}

                {addOfficerSuccess && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] px-3.5 py-2.5 text-xs font-semibold text-[#143D24]">
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.officer.addedNotice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={addOfficerSubmitting}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24] disabled:opacity-60"
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.officer.addOfficerBtn}</span>
                </button>
              </form>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                  {t.officer.teamHeading} ({officerAccounts.length})
                </p>

                {officerAccounts.map((acc) => {
                  const isSelf =
                    acc.userId.trim().toLowerCase() === profile.userId.trim().toLowerCase();
                  return (
                    <div
                      key={acc.userId}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#DCE2D4] bg-white p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#141A15]">
                          {t.officer.officerNameLabel}: {acc.name}
                          {isSelf && (
                            <span className="ml-1.5 text-xs font-medium text-[#1A4D2E]">
                              · {t.officer.currentOfficerNote}
                            </span>
                          )}
                        </p>
                        <p className="tabular-nums mt-0.5 text-xs text-[#465347]">
                          {t.officer.officerIdLabel}: <span className="font-semibold">{acc.userId}</span> · {acc.phone}
                        </p>
                        {(acc.email || acc.addedBy) && (
                          <p className="mt-0.5 truncate text-[11px] text-[#5B685C]">
                            {[
                              acc.email,
                              acc.addedBy ? `${t.officer.addedByLabel}: ${acc.addedBy}` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      {!isSelf && officerAccounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveOfficer(acc.userId)}
                          className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1 text-[11px] font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-white"
                        >
                          <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{t.officer.removeOfficerBtn}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : activeTab === 'sellers' && isOfficer ? (
          /* Officer-Only Seller Accounts Creation & Management Tab */
          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-base font-semibold text-[#141A15]">
                  {t.officer.sellersHeading}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                  {t.officer.sellersSubtitle}
                </p>
              </div>

              <form
                onSubmit={handleAddSellerSubmit}
                className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4"
              >
                <div className="flex items-center gap-2 border-b border-[#EFF2EA] pb-2.5">
                  <Store className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
                  <h4 className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
                    {t.officer.addSellerHeading}
                  </h4>
                </div>

                <div>
                  <label
                    htmlFor="new-seller-userid"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.officer.sellerIdLabel}
                  </label>
                  <input
                    id="new-seller-userid"
                    type="text"
                    required
                    value={newSellerId}
                    onChange={(e) => setNewSellerId(e.target.value)}
                    placeholder={COPY[lang].sellerPage.sellerIdPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-seller-password"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.password}
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="new-seller-password"
                      type={showNewSellerPassword ? 'text' : 'password'}
                      required
                      value={newSellerPassword}
                      onChange={(e) => setNewSellerPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className="w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] py-2 pr-10 pl-3.5 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewSellerPassword((prev) => !prev)}
                      aria-label={
                        showNewSellerPassword ? t.hidePasswordLabel : t.showPasswordLabel
                      }
                      className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#5B685C] hover:text-[#141A15]"
                    >
                      {showNewSellerPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-seller-name"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.officer.sellerNameLabel}
                    </label>
                    <input
                      id="new-seller-name"
                      type="text"
                      required
                      value={newSellerName}
                      onChange={(e) => setNewSellerName(e.target.value)}
                      placeholder={COPY[lang].sellerPage.sellerNamePlaceholder}
                      className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-seller-farm"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.officer.farmNameLabel}
                    </label>
                    <input
                      id="new-seller-farm"
                      type="text"
                      value={newSellerFarmName}
                      onChange={(e) => setNewSellerFarmName(e.target.value)}
                      placeholder={COPY[lang].sellerPage.farmNamePlaceholder}
                      className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-seller-phone"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {t.phone}
                    </label>
                    <input
                      id="new-seller-phone"
                      type="tel"
                      required
                      value={newSellerPhone}
                      onChange={(e) => setNewSellerPhone(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-seller-city"
                      className="block text-xs font-semibold text-[#465347]"
                    >
                      {COPY[lang].sellerPage.cityLabel}
                    </label>
                    <input
                      id="new-seller-city"
                      type="text"
                      value={newSellerCity}
                      onChange={(e) => setNewSellerCity(e.target.value)}
                      placeholder={COPY[lang].sellerPage.cityPlaceholder}
                      className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-seller-email"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.email}
                  </label>
                  <input
                    id="new-seller-email"
                    type="email"
                    value={newSellerEmail}
                    onChange={(e) => setNewSellerEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-seller-sendto-phone"
                    className="block text-xs font-semibold text-[#465347]"
                  >
                    {t.officer.sellerSendToPhoneLabel}
                  </label>
                  <input
                    id="new-seller-sendto-phone"
                    type="tel"
                    value={newSellerSendToPhone}
                    onChange={(e) => setNewSellerSendToPhone(e.target.value)}
                    placeholder={t.officer.sellerSendToPhonePlaceholder}
                    className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3.5 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                  />
                </div>

                {addSellerError && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                    {addSellerError}
                  </p>
                )}

                {addSellerSuccess && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] px-3.5 py-2.5 text-xs font-semibold text-[#143D24]">
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.officer.sellerAddedNotice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={addSellerSubmitting}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24] disabled:opacity-60"
                >
                  <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.officer.addSellerBtn}</span>
                </button>
              </form>

              {createdSellerDispatch &&
                (() => {
                  const targetMobile =
                    createdSellerDispatch.useGivenPhone &&
                    createdSellerDispatch.givenPhone.trim().length > 0
                      ? createdSellerDispatch.givenPhone.trim()
                      : createdSellerDispatch.registeredPhone;
                  const effectivePhoneForLinks =
                    normalizeDigits(targetMobile).length >= 10
                      ? targetMobile
                      : createdSellerDispatch.registeredPhone;
                  const credentialsMsg = buildSellerCredentialsMessage(
                    {
                      userId: createdSellerDispatch.userId,
                      password: createdSellerDispatch.password,
                      name: createdSellerDispatch.name,
                      farmName: createdSellerDispatch.farmName,
                      loginUrl: createdSellerDispatch.loginUrl,
                    },
                    lang
                  );
                  const whatsappUrl = buildCustomerWhatsappNotifyUrl(
                    effectivePhoneForLinks,
                    credentialsMsg
                  );
                  const smsUrl = buildCustomerSmsNotifyUrl(
                    effectivePhoneForLinks,
                    credentialsMsg
                  );

                  return (
                    <div className="space-y-3 rounded-xl border border-[#1A4D2E]/35 bg-[#EFF2EA] p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-[#1A4D2E]"
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-[11px] font-semibold tracking-wider text-[#1A4D2E] uppercase">
                              {STORE_INFO.brandName} · {t.officer.sellerDispatchBadge}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-[#143D24]">
                              {t.officer.sellerDispatchTitle}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#465347]">
                              {t.officer.sellerDispatchSubtitle}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCreatedSellerDispatch(null)}
                          className="shrink-0 cursor-pointer text-[11px] font-semibold text-[#5B685C] hover:text-[#141A15]"
                        >
                          {t.officer.sellerDismissDispatchBtn}
                        </button>
                      </div>

                      {/* Target Mobile Selector: Registered Mobile vs Given Mobile Number */}
                      <div className="space-y-2 rounded-lg border border-[#DCE2D4] bg-white p-3">
                        <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setCreatedSellerDispatch((prev) =>
                                prev ? { ...prev, useGivenPhone: false } : prev
                              )
                            }
                            className={`min-h-[32px] cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                              !createdSellerDispatch.useGivenPhone
                                ? 'bg-[#1A4D2E] text-white'
                                : 'text-[#465347] hover:text-[#141A15]'
                            }`}
                          >
                            {t.officer.sellerTargetRegisteredBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCreatedSellerDispatch((prev) =>
                                prev ? { ...prev, useGivenPhone: true } : prev
                              )
                            }
                            className={`min-h-[32px] cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                              createdSellerDispatch.useGivenPhone
                                ? 'bg-[#1A4D2E] text-white'
                                : 'text-[#465347] hover:text-[#141A15]'
                            }`}
                          >
                            {t.officer.sellerTargetGivenBtn}
                          </button>
                        </div>

                        {createdSellerDispatch.useGivenPhone && (
                          <input
                            type="tel"
                            value={createdSellerDispatch.givenPhone}
                            onChange={(e) =>
                              setCreatedSellerDispatch((prev) =>
                                prev ? { ...prev, givenPhone: e.target.value } : prev
                              )
                            }
                            placeholder={t.officer.sellerGivenPhonePlaceholder}
                            className="tabular-nums min-h-[38px] w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-medium text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                        )}

                        <dl className="divide-y divide-[#EFF2EA] text-xs">
                          <div className="flex items-center justify-between gap-2 py-1.5">
                            <dt className="text-[#5B685C]">{t.officer.sellerTargetPhoneLabel}</dt>
                            <dd className="tabular-nums font-bold text-[#141A15]">
                              {effectivePhoneForLinks}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-2 py-1.5">
                            <dt className="text-[#5B685C]">{t.officer.sellerIdLabel}</dt>
                            <dd className="font-bold text-[#143D24]">
                              {createdSellerDispatch.userId}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-2 py-1.5">
                            <dt className="text-[#5B685C]">{t.officer.sellerPasswordLabel}</dt>
                            <dd className="font-bold text-[#143D24]">
                              {createdSellerDispatch.password}
                            </dd>
                          </div>
                          <div className="py-1.5">
                            <dt className="text-[#5B685C]">{t.officer.sellerLoginUrlLabel}</dt>
                            <dd className="mt-0.5 truncate font-medium text-[#1A4D2E]">
                              {createdSellerDispatch.loginUrl}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div>
                        <p className="mb-1 text-[11px] font-semibold text-[#465347]">
                          {t.officer.sellerMessagePreviewLabel}
                        </p>
                        <pre className="whitespace-pre-wrap rounded-lg border border-[#DCE2D4] bg-white p-3 font-sans text-[11px] leading-relaxed text-[#141A15]">
                          {credentialsMsg}
                        </pre>
                      </div>

                      <div className="space-y-2">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{t.officer.sellerSendWhatsappBtn}</span>
                        </a>

                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={smsUrl}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
                          >
                            <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.officer.sellerSendSmsBtn}</span>
                          </a>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(credentialsMsg);
                                setSellerMsgCopied(true);
                                window.setTimeout(() => setSellerMsgCopied(false), 2000);
                              } catch {
                                // Ignore clipboard errors
                              }
                            }}
                            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
                          >
                            {sellerMsgCopied ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[#1A4D2E]"
                                  aria-hidden="true"
                                />
                                <span>{t.officer.sellerCopiedMessageBtn}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{t.officer.sellerCopyMessageBtn}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

              <div className="space-y-2.5">
                <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                  {t.officer.menuSellers} ({sellerAccounts.length})
                </p>

                {sellerAccounts.map((acc) => (
                  <div
                    key={acc.userId}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#DCE2D4] bg-white p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#141A15]">
                        {acc.farmName || acc.name}
                      </p>
                      <p className="tabular-nums mt-0.5 text-xs text-[#465347]">
                        {t.officer.sellerIdLabel}: <span className="font-semibold">{acc.userId}</span> ·{' '}
                        {acc.name} · {acc.phone}
                      </p>
                      {(acc.city || acc.email || acc.addedBy) && (
                        <p className="mt-0.5 truncate text-[11px] text-[#5B685C]">
                          {[
                            acc.city,
                            acc.email,
                            acc.addedBy ? `${t.officer.addedByLabel}: ${acc.addedBy}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    {sellerAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveSeller(acc.userId)}
                        className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1 text-[11px] font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-white"
                      >
                        <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{t.officer.removeSellerBtn}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === 'products' && isOfficer ? (
          /* Store Products & Stock Management Tab */
          (() => {
            const availableCount = products.filter((p) => p.inStock !== false).length;
            const outOfStockCount = products.length - availableCount;
            const normalizedProdQuery = prodSearchQuery.trim().toLowerCase();
            const filteredOfficerProducts = products.filter((prod) => {
              const isAvailable = prod.inStock !== false;
              if (prodStockFilter === 'available' && !isAvailable) return false;
              if (prodStockFilter === 'out_of_stock' && isAvailable) return false;
              if (!normalizedProdQuery) return true;
              return (
                prod.name.en.toLowerCase().includes(normalizedProdQuery) ||
                prod.name.ta.toLowerCase().includes(normalizedProdQuery) ||
                prod.categoryLabel.en.toLowerCase().includes(normalizedProdQuery) ||
                prod.categoryLabel.ta.toLowerCase().includes(normalizedProdQuery)
              );
            });

            const triggerProdNotice = (
              type:
                | 'added'
                | 'removed'
                | 'available'
                | 'out_of_stock'
                | 'price_updated'
                | 'offer_cancelled'
            ) => {
              setProdNotice(type);
              window.setTimeout(
                () => setProdNotice((prev) => (prev === type ? null : prev)),
                3200
              );
            };

            const openPriceEditor = (prod: Product) => {
              setEditingPriceProductId(prod.id);
              setEditNewPrice(String(prod.newPrice));
              setEditOldPrice(String(prod.oldPrice));
              setEditOfferNoteEn(prod.offerNote?.en ?? '');
              setEditOfferNoteTa(prod.offerNote?.ta ?? '');
              setEditPriceError(null);
            };

            const closePriceEditor = () => {
              setEditingPriceProductId(null);
              setEditNewPrice('');
              setEditOldPrice('');
              setEditOfferNoteEn('');
              setEditOfferNoteTa('');
              setEditPriceError(null);
            };

            const handleSavePriceSubmit = (e: FormEvent, productId: string) => {
              e.preventDefault();
              const parsedNew = Math.round(Number(editNewPrice));
              if (!Number.isFinite(parsedNew) || parsedNew <= 0) {
                setEditPriceError(t.officer.productPriceError);
                return;
              }
              const hasOldInput = editOldPrice.trim().length > 0;
              const parsedOld = hasOldInput
                ? Math.round(Number(editOldPrice))
                : Math.round(parsedNew / 0.8);
              if (!Number.isFinite(parsedOld) || parsedOld < parsedNew) {
                setEditPriceError(t.officer.productOldPriceMinError);
                return;
              }
              if (onUpdateProductOffer) {
                onUpdateProductOffer(productId, {
                  newPrice: parsedNew,
                  oldPrice: parsedOld,
                  offerNoteEn: editOfferNoteEn,
                  offerNoteTa: editOfferNoteTa,
                });
              } else {
                onUpdateProductPrice(productId, parsedNew, parsedOld);
              }
              closePriceEditor();
              triggerProdNotice('price_updated');
            };

            return (
              <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#141A15]">
                        {t.officer.productsHeading}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                        {t.officer.productsSubtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddProductForm((prev) => !prev)}
                      className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        showAddProductForm
                          ? 'border border-[#DCE2D4] bg-white text-[#143D24] hover:bg-[#EFF2EA]'
                          : 'bg-[#1A4D2E] text-white hover:bg-[#143D24]'
                      }`}
                    >
                      {showAddProductForm ? (
                        <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {showAddProductForm
                          ? t.officer.closeAddProductBtn
                          : t.officer.addProductToggleBtn}
                      </span>
                    </button>
                  </div>

                  {/* Stock Summary Strip (Click to filter) */}
                  <div className="grid grid-cols-3 divide-x divide-[#EFF2EA] rounded-xl border border-[#DCE2D4] bg-white p-3">
                    <button
                      type="button"
                      onClick={() => setProdStockFilter('all')}
                      className={`cursor-pointer pr-2 text-left transition-opacity ${
                        prodStockFilter === 'all' ? 'opacity-100' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.officer.stockStatsTotal}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
                        {products.length}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProdStockFilter('available')}
                      className={`cursor-pointer px-2.5 text-left transition-opacity ${
                        prodStockFilter === 'available'
                          ? 'opacity-100'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-[#1A4D2E]">
                        {t.officer.stockAvailable}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#143D24]">
                        {availableCount}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProdStockFilter('out_of_stock')}
                      className={`cursor-pointer pl-2.5 text-left transition-opacity ${
                        prodStockFilter === 'out_of_stock'
                          ? 'opacity-100'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-[#9B3B1B]">
                        {t.officer.stockOutOfStock}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#9B3B1B]">
                        {outOfStockCount}
                      </p>
                    </button>
                  </div>

                  {showAddProductForm && (
                    <form
                      onSubmit={handleAddProductSubmit}
                      className="space-y-3.5 rounded-xl border border-[#1A4D2E]/30 bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[#EFF2EA] pb-2.5">
                        <div className="flex items-center gap-2">
                          <Plus className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
                          <h4 className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
                            {t.officer.addProductHeading}
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddProductForm(false)}
                          className="cursor-pointer text-[11px] font-semibold text-[#5B685C] hover:text-[#141A15]"
                        >
                          {t.officer.closeAddProductBtn}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="prod-name-en"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.officer.productNameEnLabel}
                          </label>
                          <input
                            id="prod-name-en"
                            type="text"
                            required
                            value={prodNameEn}
                            onChange={(e) => setProdNameEn(e.target.value)}
                            placeholder={t.officer.productNameEnPlaceholder}
                            className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="prod-name-ta"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.officer.productNameTaLabel}
                          </label>
                          <input
                            id="prod-name-ta"
                            type="text"
                            value={prodNameTa}
                            onChange={(e) => setProdNameTa(e.target.value)}
                            placeholder={t.officer.productNameTaPlaceholder}
                            className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <span className="block text-xs font-semibold text-[#465347]">
                            {t.officer.productCategoryLabel}
                          </span>
                          <div className="mt-1 grid grid-cols-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5">
                            {(['produce', 'pantry'] as const).map((catKey) => (
                              <button
                                key={catKey}
                                type="button"
                                onClick={() => setProdCategory(catKey)}
                                className={`min-h-[34px] cursor-pointer rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                                  prodCategory === catKey
                                    ? 'bg-white text-[#143D24] shadow-xs'
                                    : 'text-[#4E5B50] hover:text-[#141A15]'
                                }`}
                              >
                                {COPY[lang].catalog.filters[catKey]}
                              </button>
                            ))}
                          </div>
                        </div>

                        <UnitWeightPicker
                          id="prod-unit"
                          lang={lang}
                          label={t.officer.productUnitLabel}
                          value={prodUnit}
                          placeholder={t.officer.productUnitPlaceholder}
                          onChange={setProdUnit}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="prod-new-price"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.officer.productNewPriceLabel}
                          </label>
                          <input
                            id="prod-new-price"
                            type="number"
                            min="1"
                            required
                            value={prodNewPrice}
                            onChange={(e) => setProdNewPrice(e.target.value)}
                            placeholder="120"
                            className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="prod-old-price"
                            className="block text-xs font-semibold text-[#465347]"
                          >
                            {t.officer.productOldPriceLabel}
                          </label>
                          <input
                            id="prod-old-price"
                            type="number"
                            min="1"
                            value={prodOldPrice}
                            onChange={(e) => setProdOldPrice(e.target.value)}
                            placeholder="150"
                            className="tabular-nums mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="prod-desc"
                          className="block text-xs font-semibold text-[#465347]"
                        >
                          {t.officer.productDescLabel}
                        </label>
                        <input
                          id="prod-desc"
                          type="text"
                          value={prodDesc}
                          onChange={(e) => setProdDesc(e.target.value)}
                          placeholder={t.officer.productDescPlaceholder}
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-[#465347]">
                          {t.officer.productStockLabel}
                        </span>
                        <div className="mt-1 grid grid-cols-2 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5">
                          <button
                            type="button"
                            onClick={() => setProdInStock(true)}
                            className={`min-h-[34px] cursor-pointer rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                              prodInStock
                                ? 'bg-white text-[#143D24] shadow-xs'
                                : 'text-[#4E5B50] hover:text-[#141A15]'
                            }`}
                          >
                            {t.officer.stockAvailable}
                          </button>
                          <button
                            type="button"
                            onClick={() => setProdInStock(false)}
                            className={`min-h-[34px] cursor-pointer rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                              !prodInStock
                                ? 'bg-white text-[#9B3B1B] shadow-xs'
                                : 'text-[#4E5B50] hover:text-[#141A15]'
                            }`}
                          >
                            {t.officer.stockOutOfStock}
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-[#465347]">
                          {t.officer.productImageLabel}
                        </span>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]">
                            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.officer.productImageUploadBtn}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleProductImageUpload}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="url"
                            value={prodImage.startsWith('data:') ? '' : prodImage}
                            onChange={(e) => setProdImage(e.target.value)}
                            placeholder={t.officer.productImageUrlPlaceholder}
                            className="min-w-0 flex-1 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                          />
                          {prodImage && (
                            <button
                              type="button"
                              onClick={() => setProdImage('')}
                              className="cursor-pointer text-[11px] font-semibold whitespace-nowrap text-[#9B3B1B] hover:underline"
                            >
                              {t.officer.productImageClearBtn}
                            </button>
                          )}
                        </div>
                        {prodImage && (
                          <div className="mt-2 h-16 w-20 overflow-hidden rounded-lg border border-[#DCE2D4] bg-[#EFF2EA]">
                            <img
                              src={prodImage}
                              alt="New product preview"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      {prodError && (
                        <p role="alert" className="text-xs font-medium text-[#9B3B1B]">
                          {prodError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.officer.addProductBtn}</span>
                      </button>
                    </form>
                  )}

                  {prodNotice && (
                    <div
                      className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                        prodNotice === 'out_of_stock' ||
                        prodNotice === 'removed' ||
                        prodNotice === 'offer_cancelled'
                          ? 'border-[#9B3B1B]/30 bg-[#FDF3F0] text-[#9B3B1B]'
                          : 'border-[#1A4D2E]/30 bg-[#EFF2EA] text-[#143D24]'
                      }`}
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {prodNotice === 'added'
                          ? t.officer.productAddedNotice
                          : prodNotice === 'removed'
                            ? t.officer.productRemovedNotice
                            : prodNotice === 'available'
                              ? t.officer.productMarkedAvailableNotice
                              : prodNotice === 'price_updated'
                                ? t.officer.productPriceUpdatedNotice
                                : prodNotice === 'offer_cancelled'
                                  ? t.officer.productOfferCancelledNotice
                                  : t.officer.productMarkedOutOfStockNotice}
                      </span>
                    </div>
                  )}

                  {/* Filter Tabs + Quick Search */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                        {t.officer.currentProductsHeading} ({filteredOfficerProducts.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreDefaultProducts();
                          setProdNotice(null);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold whitespace-nowrap text-[#1A4D2E] hover:underline"
                      >
                        <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{t.officer.restoreDefaultsBtn}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5">
                      {(
                        [
                          { id: 'all', label: `${t.officer.stockFilterAll} (${products.length})` },
                          {
                            id: 'available',
                            label: `${t.officer.stockAvailable} (${availableCount})`,
                          },
                          {
                            id: 'out_of_stock',
                            label: `${t.officer.stockOutOfStock} (${outOfStockCount})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setProdStockFilter(tab.id)}
                          className={`min-h-[32px] cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                            prodStockFilter === tab.id
                              ? 'bg-white text-[#143D24] shadow-xs'
                              : 'text-[#4E5B50] hover:text-[#141A15]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7A877B]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={prodSearchQuery}
                        onChange={(e) => setProdSearchQuery(e.target.value)}
                        placeholder={t.officer.productSearchPlaceholder}
                        className="w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-3 pl-8.5 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {products.length === 0 ? (
                      <div className="rounded-xl border border-[#DCE2D4] bg-white p-5 text-center">
                        <Sprout className="mx-auto h-7 w-7 text-[#7A877B]" aria-hidden="true" />
                        <p className="mt-2 text-sm font-semibold text-[#141A15]">
                          {t.officer.noProductsTitle}
                        </p>
                        <p className="mt-1 text-xs text-[#5B685C]">{t.officer.noProductsBody}</p>
                      </div>
                    ) : filteredOfficerProducts.length === 0 ? (
                      <div className="rounded-xl border border-[#DCE2D4] bg-white p-5 text-center">
                        <p className="text-xs font-medium text-[#5B685C]">
                          {t.officer.noMatchingProducts}
                        </p>
                      </div>
                    ) : (
                      filteredOfficerProducts.map((prod) => {
                        const isAvailable = prod.inStock !== false;
                        const isEditingPrice = editingPriceProductId === prod.id;
                        return (
                          <div
                            key={prod.id}
                            className="space-y-2.5 rounded-xl border border-[#DCE2D4] bg-white p-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#DCE2D4] bg-[#EFF2EA]">
                                  {prod.image ? (
                                    <img
                                      src={prod.image}
                                      alt={prod.imageAlt}
                                      referrerPolicy="no-referrer"
                                      className={`h-full w-full object-cover ${
                                        !isAvailable ? 'opacity-60 grayscale-[35%]' : ''
                                      }`}
                                    />
                                  ) : (
                                    <Sprout className="h-5 w-5 text-[#1A4D2E]" aria-hidden="true" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="truncate text-sm font-semibold text-[#141A15]">
                                      {prod.name[lang]}
                                    </p>
                                    <span
                                      className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                                        isAvailable
                                          ? 'border-[#1A4D2E]/25 bg-[#EFF2EA] text-[#143D24]'
                                          : 'border-[#9B3B1B]/25 bg-[#FDF3F0] text-[#9B3B1B]'
                                      }`}
                                    >
                                      {isAvailable
                                        ? t.officer.stockAvailable
                                        : t.officer.stockOutOfStock}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#5B685C]">
                                    {prod.categoryLabel[lang]} · {prod.unit[lang]}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-xs font-bold text-[#143D24]">
                                    Rs {prod.newPrice}{' '}
                                    {prod.oldPrice > prod.newPrice && (
                                      <span className="font-normal text-[#7A877B] line-through">
                                        Rs {prod.oldPrice}
                                      </span>
                                    )}
                                  </p>
                                  {prod.offerNote?.[lang] && (
                                    <p className="mt-0.5 truncate text-[11px] font-medium text-[#B65B12]">
                                      {prod.offerNote[lang]}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditingPrice ? closePriceEditor() : openPriceEditor(prod)
                                  }
                                  aria-label={`${t.officer.editPriceBtn} ${prod.name[lang]}`}
                                  className={`inline-flex min-h-[30px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    isEditingPrice
                                      ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                                      : 'border-[#DCE2D4] bg-[#EFF2EA] text-[#143D24] hover:border-[#1A4D2E] hover:bg-white'
                                  }`}
                                >
                                  <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{t.officer.editPriceBtn}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingPrice) closePriceEditor();
                                    onRemoveProduct(prod.id);
                                    triggerProdNotice('removed');
                                  }}
                                  aria-label={`${t.officer.removeProductBtn} ${prod.name[lang]}`}
                                  className="inline-flex min-h-[30px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1 text-[11px] font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-white"
                                >
                                  <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{t.officer.removeProductBtn}</span>
                                </button>
                              </div>
                            </div>

                            {isEditingPrice && (
                              <form
                                onSubmit={(e) => handleSavePriceSubmit(e, prod.id)}
                                className="space-y-2.5 rounded-lg border border-[#1A4D2E]/30 bg-[#F7F8F4] p-3"
                              >
                                <p className="text-[11px] font-semibold tracking-wide text-[#143D24] uppercase">
                                  {t.officer.editPriceHeading}
                                </p>

                                <div className="grid grid-cols-2 gap-2.5">
                                  <div>
                                    <label
                                      htmlFor={`edit-new-price-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productNewPriceLabel}
                                    </label>
                                    <input
                                      id={`edit-new-price-${prod.id}`}
                                      type="number"
                                      min="1"
                                      required
                                      value={editNewPrice}
                                      onChange={(e) => {
                                        setEditNewPrice(e.target.value);
                                        if (editPriceError) setEditPriceError(null);
                                      }}
                                      className="tabular-nums mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`edit-old-price-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productOldPriceLabel}
                                    </label>
                                    <input
                                      id={`edit-old-price-${prod.id}`}
                                      type="number"
                                      min="1"
                                      value={editOldPrice}
                                      onChange={(e) => {
                                        setEditOldPrice(e.target.value);
                                        if (editPriceError) setEditPriceError(null);
                                      }}
                                      className="tabular-nums mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                  <div>
                                    <label
                                      htmlFor={`edit-offer-en-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productOfferNoteEnLabel}
                                    </label>
                                    <input
                                      id={`edit-offer-en-${prod.id}`}
                                      type="text"
                                      value={editOfferNoteEn}
                                      onChange={(e) => setEditOfferNoteEn(e.target.value)}
                                      className="mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label
                                      htmlFor={`edit-offer-ta-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productOfferNoteTaLabel}
                                    </label>
                                    <input
                                      id={`edit-offer-ta-${prod.id}`}
                                      type="text"
                                      value={editOfferNoteTa}
                                      onChange={(e) => setEditOfferNoteTa(e.target.value)}
                                      className="mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                </div>

                                {editPriceError && (
                                  <p role="alert" className="text-[11px] font-medium text-[#9B3B1B]">
                                    {editPriceError}
                                  </p>
                                )}

                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="submit"
                                    className="inline-flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#1A4D2E] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                                  >
                                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{t.officer.savePriceBtn}</span>
                                  </button>
                                  {(prod.newPrice < prod.oldPrice ||
                                    Boolean(prod.offerNote?.en?.trim() || prod.offerNote?.ta?.trim())) &&
                                    onCancelProductOffer && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onCancelProductOffer(prod.id);
                                          closePriceEditor();
                                          triggerProdNotice('offer_cancelled');
                                        }}
                                        className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#9B3B1B]/40 bg-[#FDF3F0] px-3 py-1.5 text-xs font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-[#9B3B1B] hover:text-white"
                                      >
                                        <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span>{t.officer.cancelProductOfferBtn}</span>
                                      </button>
                                    )}
                                  <button
                                    type="button"
                                    onClick={closePriceEditor}
                                    className="inline-flex min-h-[34px] cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#4E5B50] transition-colors hover:border-[#1A4D2E] hover:text-[#141A15]"
                                  >
                                    {t.officer.cancelEditPriceBtn}
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Explicit Available / Out of Stock Control */}
                            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] p-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isAvailable) {
                                    onSetProductStock(prod.id, true);
                                    triggerProdNotice('available');
                                  }
                                }}
                                className={`min-h-[34px] cursor-pointer rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                                  isAvailable
                                    ? 'bg-[#1A4D2E] text-white'
                                    : 'text-[#4E5B50] hover:bg-white hover:text-[#143D24]'
                                }`}
                              >
                                {t.officer.markAvailableBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isAvailable) {
                                    onSetProductStock(prod.id, false);
                                    triggerProdNotice('out_of_stock');
                                  }
                                }}
                                className={`min-h-[34px] cursor-pointer rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                                  !isAvailable
                                    ? 'bg-[#9B3B1B] text-white'
                                    : 'text-[#4E5B50] hover:bg-white hover:text-[#9B3B1B]'
                                }`}
                              >
                                {t.officer.markOutOfStockBtn}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            );
          })()
        ) : activeTab === 'offers' && isOfficer ? (
          /* Officer Offer Details Editor Tab */
          (() => {
            const triggerOfferNotice = (
              type:
                | 'saved'
                | 'reset'
                | 'badge_applied'
                | 'product_updated'
                | 'cancelled'
                | 'product_cancelled'
            ) => {
              setOfferNotice(type);
              window.setTimeout(
                () => setOfferNotice((prev) => (prev === type ? null : prev)),
                3500
              );
            };

            const normalizedOfferQuery = offerProdSearchQuery.trim().toLowerCase();
            const offerProducts = products.filter((prod) => {
              if (!normalizedOfferQuery) return true;
              return (
                prod.name.en.toLowerCase().includes(normalizedOfferQuery) ||
                prod.name.ta.toLowerCase().includes(normalizedOfferQuery) ||
                prod.offerNote.en.toLowerCase().includes(normalizedOfferQuery) ||
                prod.offerNote.ta.toLowerCase().includes(normalizedOfferQuery)
              );
            });

            const openOfferEditor = (prod: Product) => {
              setEditingPriceProductId(prod.id);
              setEditNewPrice(String(prod.newPrice));
              setEditOldPrice(String(prod.oldPrice));
              setEditOfferNoteEn(prod.offerNote?.en ?? '');
              setEditOfferNoteTa(prod.offerNote?.ta ?? '');
              setEditPriceError(null);
            };

            const closeOfferEditor = () => {
              setEditingPriceProductId(null);
              setEditNewPrice('');
              setEditOldPrice('');
              setEditOfferNoteEn('');
              setEditOfferNoteTa('');
              setEditPriceError(null);
            };

            const handleSaveProductOfferSubmit = (e: FormEvent, productId: string) => {
              e.preventDefault();
              const parsedNew = Math.round(Number(editNewPrice));
              if (!Number.isFinite(parsedNew) || parsedNew <= 0) {
                setEditPriceError(t.officer.productPriceError);
                return;
              }
              const parsedOld =
                editOldPrice.trim().length > 0
                  ? Math.round(Number(editOldPrice))
                  : Math.round(parsedNew / 0.8);
              if (!Number.isFinite(parsedOld) || parsedOld < parsedNew) {
                setEditPriceError(t.officer.productOldPriceMinError);
                return;
              }
              if (onUpdateProductOffer) {
                onUpdateProductOffer(productId, {
                  newPrice: parsedNew,
                  oldPrice: parsedOld,
                  offerNoteEn: editOfferNoteEn,
                  offerNoteTa: editOfferNoteTa,
                });
              } else {
                onUpdateProductPrice(productId, parsedNew, parsedOld);
              }
              closeOfferEditor();
              triggerOfferNotice('product_updated');
            };

            const handleSaveStoreOffersSubmit = (e: FormEvent) => {
              e.preventDefault();
              if (onSaveStoreOffers) {
                onSaveStoreOffers({
                  ...offerDraft,
                  bannerText: {
                    en:
                      offerDraft.bannerText.en.trim() ||
                      DEFAULT_STORE_OFFERS.bannerText.en,
                    ta:
                      offerDraft.bannerText.ta.trim() ||
                      offerDraft.bannerText.en.trim() ||
                      DEFAULT_STORE_OFFERS.bannerText.ta,
                  },
                  firstPurchaseLabel: {
                    en:
                      offerDraft.firstPurchaseLabel.en.trim() ||
                      DEFAULT_STORE_OFFERS.firstPurchaseLabel.en,
                    ta:
                      offerDraft.firstPurchaseLabel.ta.trim() ||
                      offerDraft.firstPurchaseLabel.en.trim() ||
                      DEFAULT_STORE_OFFERS.firstPurchaseLabel.ta,
                  },
                  firstPurchaseValue: {
                    en:
                      offerDraft.firstPurchaseValue.en.trim() ||
                      DEFAULT_STORE_OFFERS.firstPurchaseValue.en,
                    ta:
                      offerDraft.firstPurchaseValue.ta.trim() ||
                      offerDraft.firstPurchaseValue.en.trim() ||
                      DEFAULT_STORE_OFFERS.firstPurchaseValue.ta,
                  },
                  launchOfferLabel: {
                    en:
                      offerDraft.launchOfferLabel.en.trim() ||
                      DEFAULT_STORE_OFFERS.launchOfferLabel.en,
                    ta:
                      offerDraft.launchOfferLabel.ta.trim() ||
                      offerDraft.launchOfferLabel.en.trim() ||
                      DEFAULT_STORE_OFFERS.launchOfferLabel.ta,
                  },
                  launchOfferValue: {
                    en:
                      offerDraft.launchOfferValue.en.trim() ||
                      DEFAULT_STORE_OFFERS.launchOfferValue.en,
                    ta:
                      offerDraft.launchOfferValue.ta.trim() ||
                      offerDraft.launchOfferValue.en.trim() ||
                      DEFAULT_STORE_OFFERS.launchOfferValue.ta,
                  },
                  productOfferBadge: {
                    en:
                      offerDraft.productOfferBadge.en.trim() ||
                      DEFAULT_STORE_OFFERS.productOfferBadge.en,
                    ta:
                      offerDraft.productOfferBadge.ta.trim() ||
                      offerDraft.productOfferBadge.en.trim() ||
                      DEFAULT_STORE_OFFERS.productOfferBadge.ta,
                  },
                  checkoutOfferSummary: {
                    en:
                      offerDraft.checkoutOfferSummary.en.trim() ||
                      DEFAULT_STORE_OFFERS.checkoutOfferSummary.en,
                    ta:
                      offerDraft.checkoutOfferSummary.ta.trim() ||
                      offerDraft.checkoutOfferSummary.en.trim() ||
                      DEFAULT_STORE_OFFERS.checkoutOfferSummary.ta,
                  },
                  heroOfferNote: {
                    en:
                      offerDraft.heroOfferNote.en.trim() ||
                      DEFAULT_STORE_OFFERS.heroOfferNote.en,
                    ta:
                      offerDraft.heroOfferNote.ta.trim() ||
                      offerDraft.heroOfferNote.en.trim() ||
                      DEFAULT_STORE_OFFERS.heroOfferNote.ta,
                  },
                });
              }
              triggerOfferNotice('saved');
            };

            return (
              <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#141A15]">
                        {t.officer.offersHeading}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                        {t.officer.offersSubtitle}
                      </p>
                    </div>
                    {onResetStoreOffers && (
                      <button
                        type="button"
                        onClick={() => {
                          onResetStoreOffers();
                          setOfferDraft(DEFAULT_STORE_OFFERS);
                          triggerOfferNotice('reset');
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11px] font-semibold whitespace-nowrap text-[#1A4D2E] hover:underline"
                      >
                        <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{t.officer.resetOffersBtn}</span>
                      </button>
                    )}
                  </div>

                  {storeOffers.offersCancelled && (
                    <div className="rounded-xl border border-[#9B3B1B]/30 bg-[#FDF3F0] p-3.5">
                      <p className="text-xs font-bold text-[#9B3B1B]">
                        {t.officer.offersCancelledBannerTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#6E3B2B]">
                        {t.officer.offersCancelledBannerBody}
                      </p>
                      {onResetStoreOffers && (
                        <button
                          type="button"
                          onClick={() => {
                            onResetStoreOffers();
                            setOfferDraft(DEFAULT_STORE_OFFERS);
                            triggerOfferNotice('reset');
                          }}
                          className="mt-2.5 inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-[#1A4D2E] bg-white px-3 py-1 text-[11px] font-semibold text-[#143D24] transition-colors hover:bg-[#EFF2EA]"
                        >
                          <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{t.officer.resetOffersBtn}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {offerNotice && (
                    <div
                      className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                        offerNotice === 'cancelled' || offerNotice === 'product_cancelled'
                          ? 'border-[#9B3B1B]/30 bg-[#FDF3F0] text-[#9B3B1B]'
                          : 'border-[#1A4D2E]/30 bg-[#EFF2EA] text-[#143D24]'
                      }`}
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {offerNotice === 'saved'
                          ? t.officer.offersSavedNotice
                          : offerNotice === 'reset'
                            ? t.officer.offersResetNotice
                            : offerNotice === 'badge_applied'
                              ? t.officer.badgeAppliedAllNotice
                              : offerNotice === 'cancelled'
                                ? t.officer.storeOfferCancelledNotice
                                : offerNotice === 'product_cancelled'
                                  ? t.officer.productOfferCancelledNotice
                                  : t.officer.productOfferUpdatedNotice}
                      </span>
                    </div>
                  )}

                  {/* Section 1: Storewide Offer Details */}
                  <form
                    onSubmit={handleSaveStoreOffersSubmit}
                    className="space-y-3.5 rounded-xl border border-[#DCE2D4] bg-white p-4"
                  >
                    <div className="flex items-center gap-2 border-b border-[#EFF2EA] pb-2.5">
                      <Tag className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
                      <h4 className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
                        {t.officer.storewideOffersHeading}
                      </h4>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2.5 text-xs font-medium text-[#141A15]">
                      <input
                        type="checkbox"
                        checked={offerDraft.bannerEnabled}
                        onChange={(e) =>
                          setOfferDraft((prev) => ({
                            ...prev,
                            bannerEnabled: e.target.checked,
                          }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-[#C6D0BD] accent-[#1A4D2E]"
                      />
                      <span>{t.officer.showBannerLabel}</span>
                    </label>

                    <div className="space-y-2.5">
                      <div>
                        <label
                          htmlFor="offer-banner-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.bannerEnLabel}
                        </label>
                        <input
                          id="offer-banner-en"
                          type="text"
                          value={offerDraft.bannerText.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              bannerText: { ...prev.bannerText, en: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="offer-banner-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.bannerTaLabel}
                        </label>
                        <input
                          id="offer-banner-ta"
                          type="text"
                          value={offerDraft.bannerText.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              bannerText: { ...prev.bannerText, ta: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="offer-first-label-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.firstOfferLabelEnLabel}
                        </label>
                        <input
                          id="offer-first-label-en"
                          type="text"
                          value={offerDraft.firstPurchaseLabel.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              firstPurchaseLabel: {
                                ...prev.firstPurchaseLabel,
                                en: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="offer-first-value-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.firstOfferValueEnLabel}
                        </label>
                        <input
                          id="offer-first-value-en"
                          type="text"
                          value={offerDraft.firstPurchaseValue.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              firstPurchaseValue: {
                                ...prev.firstPurchaseValue,
                                en: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="offer-first-label-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.firstOfferLabelTaLabel}
                        </label>
                        <input
                          id="offer-first-label-ta"
                          type="text"
                          value={offerDraft.firstPurchaseLabel.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              firstPurchaseLabel: {
                                ...prev.firstPurchaseLabel,
                                ta: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="offer-first-value-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.firstOfferValueTaLabel}
                        </label>
                        <input
                          id="offer-first-value-ta"
                          type="text"
                          value={offerDraft.firstPurchaseValue.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              firstPurchaseValue: {
                                ...prev.firstPurchaseValue,
                                ta: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="offer-launch-label-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.launchOfferLabelEnLabel}
                        </label>
                        <input
                          id="offer-launch-label-en"
                          type="text"
                          value={offerDraft.launchOfferLabel.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              launchOfferLabel: {
                                ...prev.launchOfferLabel,
                                en: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="offer-launch-value-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.launchOfferValueEnLabel}
                        </label>
                        <input
                          id="offer-launch-value-en"
                          type="text"
                          value={offerDraft.launchOfferValue.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              launchOfferValue: {
                                ...prev.launchOfferValue,
                                en: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="offer-launch-label-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.launchOfferLabelTaLabel}
                        </label>
                        <input
                          id="offer-launch-label-ta"
                          type="text"
                          value={offerDraft.launchOfferLabel.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              launchOfferLabel: {
                                ...prev.launchOfferLabel,
                                ta: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="offer-launch-value-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.launchOfferValueTaLabel}
                        </label>
                        <input
                          id="offer-launch-value-ta"
                          type="text"
                          value={offerDraft.launchOfferValue.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              launchOfferValue: {
                                ...prev.launchOfferValue,
                                ta: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="offer-badge-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.productBadgeEnLabel}
                        </label>
                        <input
                          id="offer-badge-en"
                          type="text"
                          value={offerDraft.productOfferBadge.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              productOfferBadge: {
                                ...prev.productOfferBadge,
                                en: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="offer-badge-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.productBadgeTaLabel}
                        </label>
                        <input
                          id="offer-badge-ta"
                          type="text"
                          value={offerDraft.productOfferBadge.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              productOfferBadge: {
                                ...prev.productOfferBadge,
                                ta: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="offer-checkout-en"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.checkoutSummaryEnLabel}
                        </label>
                        <input
                          id="offer-checkout-en"
                          type="text"
                          value={offerDraft.checkoutOfferSummary.en}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              checkoutOfferSummary: {
                                ...prev.checkoutOfferSummary,
                                en: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="offer-checkout-ta"
                          className="block text-[11px] font-semibold text-[#465347]"
                        >
                          {t.officer.checkoutSummaryTaLabel}
                        </label>
                        <input
                          id="offer-checkout-ta"
                          type="text"
                          value={offerDraft.checkoutOfferSummary.ta}
                          onChange={(e) =>
                            setOfferDraft((prev) => ({
                              ...prev,
                              checkoutOfferSummary: {
                                ...prev.checkoutOfferSummary,
                                ta: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="offer-hero-en"
                        className="block text-[11px] font-semibold text-[#465347]"
                      >
                        {t.officer.heroOfferNoteEnLabel}
                      </label>
                      <textarea
                        id="offer-hero-en"
                        rows={2}
                        value={offerDraft.heroOfferNote.en}
                        onChange={(e) =>
                          setOfferDraft((prev) => ({
                            ...prev,
                            heroOfferNote: { ...prev.heroOfferNote, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full resize-none rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="offer-hero-ta"
                        className="block text-[11px] font-semibold text-[#465347]"
                      >
                        {t.officer.heroOfferNoteTaLabel}
                      </label>
                      <textarea
                        id="offer-hero-ta"
                        rows={2}
                        value={offerDraft.heroOfferNote.ta}
                        onChange={(e) =>
                          setOfferDraft((prev) => ({
                            ...prev,
                            heroOfferNote: { ...prev.heroOfferNote, ta: e.target.value },
                          }))
                        }
                        className="mt-1 w-full resize-none rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.officer.saveOffersBtn}</span>
                        </button>

                        {onApplyOfferBadgeToAllProducts && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyOfferBadgeToAllProducts(offerDraft.productOfferBadge);
                              triggerOfferNotice('badge_applied');
                            }}
                            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-3.5 py-2 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                          >
                            <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.officer.applyBadgeAllBtn}</span>
                          </button>
                        )}
                      </div>

                      {onCancelStoreOffers && (
                        <button
                          type="button"
                          onClick={() => {
                            onCancelStoreOffers();
                            closeOfferEditor();
                            triggerOfferNotice('cancelled');
                          }}
                          className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#9B3B1B]/40 bg-[#FDF3F0] px-4 py-2 text-xs font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-[#9B3B1B] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.officer.cancelStoreOfferBtn}</span>
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Section 2: Per-Product Offer Details */}
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                        {t.officer.productOffersHeading} ({offerProducts.length})
                      </h4>
                      <p className="mt-0.5 text-xs text-[#5B685C]">
                        {t.officer.productOffersSubtitle}
                      </p>
                    </div>

                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7A877B]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={offerProdSearchQuery}
                        onChange={(e) => setOfferProdSearchQuery(e.target.value)}
                        placeholder={t.officer.productSearchPlaceholder}
                        className="w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-3 pl-8.5 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-2.5">
                      {offerProducts.map((prod) => {
                        const isEditing = editingPriceProductId === prod.id;
                        const discountPct =
                          prod.oldPrice > prod.newPrice
                            ? Math.round(((prod.oldPrice - prod.newPrice) / prod.oldPrice) * 100)
                            : 0;
                        const hasActiveOffer =
                          prod.newPrice < prod.oldPrice ||
                          Boolean(prod.offerNote?.en?.trim() || prod.offerNote?.ta?.trim());
                        const displayBadge =
                          prod.offerNote?.[lang]?.trim() ||
                          (!storeOffers.offersCancelled && prod.newPrice < prod.oldPrice
                            ? offerDraft.productOfferBadge[lang]
                            : '');
                        return (
                          <div
                            key={prod.id}
                            className="space-y-2.5 rounded-xl border border-[#DCE2D4] bg-white p-3.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#141A15]">
                                  {prod.name[lang]}{' '}
                                  <span className="text-xs font-normal text-[#5B685C]">
                                    · {prod.unit[lang]}
                                  </span>
                                </p>
                                <p className="tabular-nums mt-0.5 text-xs font-bold text-[#143D24]">
                                  Rs {prod.newPrice}{' '}
                                  {prod.oldPrice > prod.newPrice && (
                                    <span className="font-normal text-[#7A877B] line-through">
                                      Rs {prod.oldPrice}
                                    </span>
                                  )}
                                  {discountPct > 0 && (
                                    <span className="ml-1.5 font-semibold text-[#B65B12]">
                                      · {discountPct}% OFF
                                    </span>
                                  )}
                                </p>
                                <p
                                  className={`mt-0.5 truncate text-[11px] font-medium ${
                                    displayBadge ? 'text-[#1A4D2E]' : 'text-[#7A877B]'
                                  }`}
                                >
                                  {displayBadge || t.officer.noActiveOfferLabel}
                                </p>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditing ? closeOfferEditor() : openOfferEditor(prod)
                                  }
                                  className={`inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    isEditing
                                      ? 'border-[#1A4D2E] bg-[#1A4D2E] text-white'
                                      : 'border-[#DCE2D4] bg-[#EFF2EA] text-[#143D24] hover:border-[#1A4D2E] hover:bg-white'
                                  }`}
                                >
                                  <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{t.officer.editOfferBtn}</span>
                                </button>

                                {hasActiveOffer && onCancelProductOffer && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onCancelProductOffer(prod.id);
                                      if (isEditing) closeOfferEditor();
                                      triggerOfferNotice('product_cancelled');
                                    }}
                                    className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#9B3B1B]/35 bg-[#FDF3F0] px-2.5 py-1 text-[11px] font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-[#9B3B1B] hover:text-white"
                                  >
                                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    <span>{t.officer.cancelProductOfferBtn}</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {isEditing && (
                              <form
                                onSubmit={(e) => handleSaveProductOfferSubmit(e, prod.id)}
                                className="space-y-2.5 rounded-lg border border-[#1A4D2E]/30 bg-[#F7F8F4] p-3"
                              >
                                <p className="text-[11px] font-semibold tracking-wide text-[#143D24] uppercase">
                                  {t.officer.editOfferHeading}
                                </p>

                                <div className="grid grid-cols-2 gap-2.5">
                                  <div>
                                    <label
                                      htmlFor={`offer-prod-new-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productNewPriceLabel}
                                    </label>
                                    <input
                                      id={`offer-prod-new-${prod.id}`}
                                      type="number"
                                      min="1"
                                      required
                                      value={editNewPrice}
                                      onChange={(e) => {
                                        setEditNewPrice(e.target.value);
                                        if (editPriceError) setEditPriceError(null);
                                      }}
                                      className="tabular-nums mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label
                                      htmlFor={`offer-prod-old-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productOldPriceLabel}
                                    </label>
                                    <input
                                      id={`offer-prod-old-${prod.id}`}
                                      type="number"
                                      min="1"
                                      value={editOldPrice}
                                      onChange={(e) => {
                                        setEditOldPrice(e.target.value);
                                        if (editPriceError) setEditPriceError(null);
                                      }}
                                      className="tabular-nums mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <span className="block text-[11px] font-semibold text-[#465347]">
                                    {t.officer.quickDiscountLabel}
                                  </span>
                                  <div className="mt-1 flex flex-wrap gap-1.5">
                                    {[10, 20, 25, 30, 50].map((pct) => (
                                      <button
                                        key={pct}
                                        type="button"
                                        onClick={() => {
                                          const baseOld = Math.max(
                                            1,
                                            Math.round(Number(editOldPrice) || prod.oldPrice)
                                          );
                                          const nextNew = Math.max(
                                            1,
                                            Math.round(baseOld * (1 - pct / 100))
                                          );
                                          setEditOldPrice(String(baseOld));
                                          setEditNewPrice(String(nextNew));
                                          setEditPriceError(null);
                                        }}
                                        className="tabular-nums cursor-pointer rounded border border-[#C6D0BD] bg-white px-2 py-1 text-[11px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                                      >
                                        -{pct}%
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                  <div>
                                    <label
                                      htmlFor={`offer-prod-note-en-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productOfferNoteEnLabel}
                                    </label>
                                    <input
                                      id={`offer-prod-note-en-${prod.id}`}
                                      type="text"
                                      value={editOfferNoteEn}
                                      onChange={(e) => setEditOfferNoteEn(e.target.value)}
                                      className="mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label
                                      htmlFor={`offer-prod-note-ta-${prod.id}`}
                                      className="block text-[11px] font-semibold text-[#465347]"
                                    >
                                      {t.officer.productOfferNoteTaLabel}
                                    </label>
                                    <input
                                      id={`offer-prod-note-ta-${prod.id}`}
                                      type="text"
                                      value={editOfferNoteTa}
                                      onChange={(e) => setEditOfferNoteTa(e.target.value)}
                                      className="mt-1 w-full rounded-md border border-[#DCE2D4] bg-white px-2.5 py-1.5 text-xs text-[#141A15] focus:border-[#1A4D2E] focus:outline-none"
                                    />
                                  </div>
                                </div>

                                {editPriceError && (
                                  <p role="alert" className="text-[11px] font-medium text-[#9B3B1B]">
                                    {editPriceError}
                                  </p>
                                )}

                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="submit"
                                    className="inline-flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#1A4D2E] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                                  >
                                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{t.officer.saveOfferBtn}</span>
                                  </button>
                                  {hasActiveOffer && onCancelProductOffer && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onCancelProductOffer(prod.id);
                                        closeOfferEditor();
                                        triggerOfferNotice('product_cancelled');
                                      }}
                                      className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#9B3B1B]/40 bg-[#FDF3F0] px-3 py-1.5 text-xs font-semibold text-[#9B3B1B] transition-colors hover:border-[#9B3B1B] hover:bg-[#9B3B1B] hover:text-white"
                                    >
                                      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      <span>{t.officer.cancelProductOfferBtn}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={closeOfferEditor}
                                    className="inline-flex min-h-[34px] cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-[#DCE2D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#4E5B50] transition-colors hover:border-[#1A4D2E] hover:text-[#141A15]"
                                  >
                                    {t.officer.cancelEditPriceBtn}
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        ) : selectedReceiptOrder ? (
          /* Full Receipt View from Order History */
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DCE2D4] bg-white px-5 py-3">
              <button
                type="button"
                onClick={() => setSelectedReceiptOrderId(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#143D24] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {activeTab === 'payments'
                    ? t.menuBar.payments
                    : isOfficer
                      ? activeTab === 'deliveryHistory'
                        ? t.officer.menuDeliveryHistory
                        : activeTab === 'trackingHistory'
                          ? t.officer.menuTrackingHistory
                          : t.officer.menuOrders
                      : t.menuBar.history}
                </span>
              </button>
              <span className="tabular-nums text-xs font-semibold text-[#5B685C]">
                {resolveReceiptNo(selectedReceiptOrder)}
              </span>
            </div>

            {(selectedReceiptOrder.paymentStatus ?? 'Paid') !== 'Paid' ? (
              <div className="flex flex-1 flex-col justify-between px-5 py-6">
                <div className="rounded-xl border border-[#DCE2D4] bg-white p-5">
                  <div className="flex items-start gap-3">
                    <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#9B3B1B]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-[#9B3B1B]">
                        {t.history.paymentPendingStatus}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#4E5B50]">
                        {COPY[lang].drawer.receiptLockedNotice}
                      </p>
                    </div>
                  </div>
                </div>

                {isOfficer && onConfirmOrderPayment && (
                  <button
                    type="button"
                    onClick={() => onConfirmOrderPayment(selectedReceiptOrder.id)}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                  >
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.officer.confirmPaymentBtn}</span>
                  </button>
                )}
              </div>
            ) : selectedReceiptOrder.receiptStatus === 'Generating' ? (
              <div className="flex flex-1 flex-col justify-between px-5 py-6">
                <div className="rounded-xl border border-[#DCE2D4] bg-white p-5">
                  <p className="text-sm font-bold text-[#143D24]">
                    {COPY[lang].drawer.paymentCompletedTitle}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#4E5B50]">
                    {COPY[lang].drawer.generatingReceiptHint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onMarkReceiptGenerated(selectedReceiptOrder.id)}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                >
                  <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{COPY[lang].drawer.generateNowBtn}</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-5">
                  <PaymentReceiptCard order={selectedReceiptOrder} lang={lang} />
                </div>

                <div className="border-t border-[#DCE2D4] bg-white px-5 py-4">
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={sharingWhatsappOrderId === selectedReceiptOrder.id}
                      onClick={() => handleShareReceiptImageToWhatsapp(selectedReceiptOrder)}
                      className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143D24] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{COPY[lang].drawer.shareWhatsappReceiptBtn}</span>
                    </button>

                    {whatsappImageStatus?.orderId === selectedReceiptOrder.id && (
                      <p className="rounded-lg border border-[#1A4D2E]/25 bg-[#EFF2EA] px-3 py-2 text-xs leading-relaxed font-medium text-[#143D24]">
                        {whatsappImageStatus.status === 'shared'
                          ? COPY[lang].drawer.whatsappImageSharedNotice
                          : COPY[lang].drawer.whatsappImageFallbackNotice}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => downloadReceiptPng(selectedReceiptOrder, lang)}
                        className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{COPY[lang].drawer.downloadReceiptBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyReceipt(selectedReceiptOrder)}
                        className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                      >
                        {receiptCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{COPY[lang].drawer.copiedReceiptBtn}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{COPY[lang].drawer.copyReceiptBtn}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : activeTab === 'payments' ? (
          /* Payment History & Details Tab */
          (() => {
            const paidOrders = orderHistory.filter((o) => (o.paymentStatus ?? 'Paid') === 'Paid');
            const pendingPaymentOrders = orderHistory.filter(
              (o) => (o.paymentStatus ?? 'Paid') !== 'Paid'
            );
            const totalPaidAmount = paidOrders.reduce((sum, o) => sum + o.payableTotal, 0);
            const statusFilteredPayments =
              paymentFilter === 'paid'
                ? paidOrders
                : paymentFilter === 'pending'
                  ? pendingPaymentOrders
                  : orderHistory;
            const cleanedPaySearch = paymentSearchQuery.trim().replace(/^#/, '').toLowerCase();
            const compactPaySearch = cleanedPaySearch.replace(/[^a-z0-9]/g, '');
            const filteredPayments = cleanedPaySearch
              ? statusFilteredPayments.filter((order) => {
                  const trackingNo = resolveTrackingNumber(order).toLowerCase();
                  const receiptNo = resolveReceiptNo(order).toLowerCase();
                  const paymentNo = resolvePaymentNo(order).toLowerCase();
                  const payerName = resolvePayerName(order).toLowerCase();
                  return (
                    trackingNo.includes(cleanedPaySearch) ||
                    (compactPaySearch.length > 0 &&
                      trackingNo.replace(/[^a-z0-9]/g, '').includes(compactPaySearch)) ||
                    order.id.toLowerCase().includes(cleanedPaySearch) ||
                    receiptNo.includes(cleanedPaySearch) ||
                    paymentNo.includes(cleanedPaySearch) ||
                    payerName.includes(cleanedPaySearch) ||
                    order.customerName.toLowerCase().includes(cleanedPaySearch) ||
                    order.customerPhone.toLowerCase().includes(cleanedPaySearch)
                  );
                })
              : statusFilteredPayments;

            return (
              <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
                <div className="space-y-5">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#141A15]">
                      {t.payments.heading}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                      {t.payments.subtitle}
                    </p>
                  </div>

                  {/* Summary Metrics */}
                  <div className="grid grid-cols-3 divide-x divide-[#EFF2EA] rounded-xl border border-[#DCE2D4] bg-white p-3.5">
                    <div className="pr-2">
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.payments.statsTotalPaid}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#143D24]">
                        Rs {totalPaidAmount}
                      </p>
                    </div>
                    <div className="px-2.5">
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.payments.statsPaidCount}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
                        {paidOrders.length}
                      </p>
                    </div>
                    <div className="pl-2.5">
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.payments.statsPendingCount}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#9B3B1B]">
                        {pendingPaymentOrders.length}
                      </p>
                    </div>
                  </div>

                  {/* Saved Customer & Store Verified Payment Details */}
                  <div className="space-y-4 rounded-xl border border-[#DCE2D4] bg-white p-4">
                    <div className="flex items-center justify-between gap-2 border-b border-[#EFF2EA] pb-2.5">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-[#1A4D2E]" aria-hidden="true" />
                        <h4 className="text-xs font-semibold tracking-wide text-[#143D24] uppercase">
                          {t.payments.customerDetailsHeading}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (onGoToPaymentSection) {
                            onGoToPaymentSection();
                          } else {
                            onClose();
                          }
                        }}
                        className="cursor-pointer whitespace-nowrap text-xs font-semibold text-[#1A4D2E] hover:underline"
                      >
                        {t.payments.editDetailsBtn}
                      </button>
                    </div>

                    <dl className="divide-y divide-[#EFF2EA] text-xs">
                      <div className="flex items-center justify-between gap-3 py-2">
                        <dt className="text-[#5B685C]">{t.payments.accountHolderLabel}</dt>
                        <dd className="font-semibold text-[#141A15]">{profile.name}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-2">
                        <dt className="text-[#5B685C]">{t.payments.phoneLabel}</dt>
                        <dd className="tabular-nums font-medium text-[#141A15]">{profile.phone}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-2">
                        <dt className="text-[#5B685C]">{t.payments.preferredModeLabel}</dt>
                        <dd className="font-semibold text-[#143D24]">
                          {t.paymentModes[profile.preferredPaymentMode ?? 'gpay']}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-2">
                        <dt className="text-[#5B685C]">{t.payments.savedUpiLabel}</dt>
                        <dd className="tabular-nums font-medium text-[#141A15]">
                          {profile.savedUpiId?.trim() || t.profileOverview.notSetLabel}
                        </dd>
                      </div>
                    </dl>

                    <div className="border-t border-[#EFF2EA] pt-3">
                      <p className="text-[11px] font-semibold tracking-wide text-[#4E5B50] uppercase">
                        {t.payments.storeDetailsHeading}
                      </p>
                      <dl className="mt-2 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F8F4] px-3 py-2">
                          <div>
                            <dt className="text-[11px] text-[#5B685C]">
                              {t.payments.storePayPhoneLabel}
                            </dt>
                            <dd className="tabular-nums font-semibold text-[#141A15]">
                              {STORE_INFO.phoneDisplay}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPaymentField('storePhone', STORE_INFO.phoneDisplay)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded border border-[#DCE2D4] bg-white px-2 py-1 text-[11px] font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                          >
                            {copiedPaymentField === 'storePhone' ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>{t.payments.copiedBtn}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>{t.payments.copyBtn}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F8F4] px-3 py-2">
                          <div>
                            <dt className="text-[11px] text-[#5B685C]">
                              {t.payments.storeUpiLabel}
                            </dt>
                            <dd className="tabular-nums font-semibold text-[#141A15]">
                              {STORE_INFO.upiId}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyPaymentField('storeUpi', STORE_INFO.upiId)}
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded border border-[#DCE2D4] bg-white px-2 py-1 text-[11px] font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                          >
                            {copiedPaymentField === 'storeUpi' ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>{t.payments.copiedBtn}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>{t.payments.copyBtn}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F8F4] px-3 py-2">
                          <div className="min-w-0">
                            <dt className="text-[11px] text-[#5B685C]">
                              {t.payments.storeBankLabel}
                            </dt>
                            <dd className="tabular-nums font-medium text-[#141A15]">
                              {STORE_INFO.bank.name} · A/C {STORE_INFO.bank.accountNo} · IFSC{' '}
                              {STORE_INFO.bank.ifsc}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPaymentField(
                                'storeBank',
                                `${STORE_INFO.bank.accountName} - ${STORE_INFO.bank.name} A/C ${STORE_INFO.bank.accountNo} IFSC ${STORE_INFO.bank.ifsc}`
                              )
                            }
                            className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded border border-[#DCE2D4] bg-white px-2 py-1 text-[11px] font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                          >
                            {copiedPaymentField === 'storeBank' ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>{t.payments.copiedBtn}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>{t.payments.copyBtn}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {/* Filterable Payment History List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold tracking-wide text-[#4E5B50] uppercase">
                        {t.payments.historyHeading} ({filteredPayments.length})
                      </p>
                    </div>

                    <div className="grid grid-cols-3 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5">
                      {(
                        [
                          { id: 'all', label: `${t.payments.filterAll} (${orderHistory.length})` },
                          { id: 'paid', label: `${t.payments.filterPaid} (${paidOrders.length})` },
                          {
                            id: 'pending',
                            label: `${t.payments.filterPending} (${pendingPaymentOrders.length})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPaymentFilter(tab.id)}
                          className={`min-h-[32px] cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                            paymentFilter === tab.id
                              ? 'bg-white text-[#143D24] shadow-xs'
                              : 'text-[#4E5B50] hover:text-[#141A15]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {orderHistory.length > 0 && (
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={paymentSearchQuery}
                          onChange={(e) => setPaymentSearchQuery(e.target.value)}
                          placeholder={t.history.trackSearchPlaceholder}
                          aria-label={t.history.trackSearchPlaceholder}
                          className="tabular-nums min-h-[38px] w-full rounded-lg border border-[#DCE2D4] bg-white py-1.5 pr-14 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                        />
                        {paymentSearchQuery.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setPaymentSearchQuery('')}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[11px] font-semibold text-[#1A4D2E] hover:underline"
                          >
                            {t.history.clearSearchBtn}
                          </button>
                        )}
                      </div>
                    )}

                    {orderHistory.length === 0 ? (
                      <div className="rounded-xl border border-[#DCE2D4] bg-white p-5 text-center">
                        <CreditCard
                          className="mx-auto h-8 w-8 text-[#8E9B8F]"
                          aria-hidden="true"
                        />
                        <p className="mt-3 text-sm font-semibold text-[#141A15]">
                          {t.payments.emptyTitle}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#5B685C]">
                          {t.payments.emptyBody}
                        </p>
                      </div>
                    ) : filteredPayments.length === 0 ? (
                      <div className="rounded-xl border border-[#DCE2D4] bg-white p-5 text-center">
                        <p className="text-xs font-medium text-[#5B685C]">
                          {t.payments.noMatchingFilter}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredPayments.map((order) => {
                          const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';
                          const isGeneratingReceipt = isPaid && order.receiptStatus === 'Generating';
                          const isReceiptReady = isPaid && !isGeneratingReceipt;
                          const receiptNo = resolveReceiptNo(order);
                          const paymentNo = resolvePaymentNo(order);
                          const payerName = resolvePayerName(order);
                          const payerPhone = order.payerPhone || order.customerPhone;
                          const paymentTimestamp = order.paidAt || order.createdAt;

                          return (
                            <article
                              key={order.id}
                              className="rounded-xl border border-[#DCE2D4] bg-white p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="tabular-nums text-sm font-bold text-[#141A15]">
                                    {paymentNo}
                                  </p>
                                  <p className="tabular-nums mt-0.5 text-xs text-[#5B685C]">
                                    {t.payments.orderLabel} #{order.id} ·{' '}
                                    {formatOrderDate(paymentTimestamp, lang)}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <p className="tabular-nums text-sm font-bold text-[#143D24]">
                                    Rs {order.payableTotal}
                                  </p>
                                  <p
                                    className={`mt-0.5 text-[11px] font-semibold ${
                                      !isPaid
                                        ? 'text-[#9B3B1B]'
                                        : isGeneratingReceipt
                                          ? 'text-[#B65B12]'
                                          : 'text-[#143D24]'
                                    }`}
                                  >
                                    {!isPaid
                                      ? t.payments.statusPending
                                      : isGeneratingReceipt
                                        ? t.payments.statusGenerating
                                        : t.payments.statusPaid}
                                  </p>
                                </div>
                              </div>

                              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-[#F7F8F4] p-3 text-xs">
                                <div>
                                  <dt className="text-[11px] text-[#5B685C]">
                                    {t.payments.modeLabel}
                                  </dt>
                                  <dd className="font-semibold text-[#141A15]">
                                    {order.paymentMode}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-[11px] text-[#5B685C]">
                                    {t.payments.receiptNoLabel}
                                  </dt>
                                  <dd className="tabular-nums font-medium text-[#141A15]">
                                    {isReceiptReady ? receiptNo : '—'}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-[11px] text-[#5B685C]">
                                    {t.payments.payerLabel}
                                  </dt>
                                  <dd className="tabular-nums truncate font-medium text-[#141A15]">
                                    {[payerName, payerPhone].filter(Boolean).join(' · ')}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-[11px] text-[#5B685C]">
                                    {t.payments.txnRefLabel}
                                  </dt>
                                  <dd className="tabular-nums truncate font-medium text-[#141A15]">
                                    {order.transactionRef || '—'}
                                  </dd>
                                </div>
                                <div className="col-span-2 flex items-center justify-between border-t border-[#DCE2D4]/70 pt-2">
                                  <dt className="text-[11px] text-[#5B685C]">
                                    {t.payments.trackingNoLabel}
                                  </dt>
                                  <dd className="tabular-nums font-bold text-[#143D24]">
                                    {resolveTrackingNumber(order)}
                                  </dd>
                                </div>
                                <div className="col-span-2 flex items-center justify-between border-t border-[#DCE2D4]/70 pt-2">
                                  <dt className="text-[11px] text-[#5B685C]">
                                    {t.payments.orderStatusLabel}
                                  </dt>
                                  <dd className="font-semibold text-[#143D24]">
                                    {t.history.statuses[order.orderStatus ?? 'Pending']}
                                  </dd>
                                </div>
                              </dl>

                              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EFF2EA] pt-3">
                                {isOfficer && !isPaid && onConfirmOrderPayment ? (
                                  <button
                                    type="button"
                                    onClick={() => onConfirmOrderPayment(order.id)}
                                    className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                                  >
                                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{t.officer.confirmPaymentBtn}</span>
                                  </button>
                                ) : isReceiptReady ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedReceiptOrderId(order.id)}
                                    className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                                  >
                                    <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{t.history.viewReceiptBtn}</span>
                                  </button>
                                ) : isPaid ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedReceiptOrderId(order.id)}
                                    className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1.5 text-xs font-semibold text-[#B65B12] transition-colors hover:border-[#1A4D2E]"
                                  >
                                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{COPY[lang].drawer.generateNowBtn}</span>
                                  </button>
                                ) : (
                                  <span className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1.5 text-xs font-semibold text-[#9B3B1B]">
                                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{t.payments.statusPending}</span>
                                  </span>
                                )}

                                {isReceiptReady && (
                                  <button
                                    type="button"
                                    disabled={sharingWhatsappOrderId === order.id}
                                    onClick={() => handleShareReceiptImageToWhatsapp(order)}
                                    className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA] disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    <MessageCircle
                                      className="h-3.5 w-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{t.history.whatsappReceiptBtn}</span>
                                  </button>
                                )}
                              </div>

                              {whatsappImageStatus?.orderId === order.id && (
                                <p className="mt-2 rounded-lg border border-[#1A4D2E]/25 bg-[#EFF2EA] px-2.5 py-1.5 text-[11px] leading-relaxed font-medium text-[#143D24]">
                                  {whatsappImageStatus.status === 'shared'
                                    ? COPY[lang].drawer.whatsappImageSharedNotice
                                    : COPY[lang].drawer.whatsappImageFallbackNotice}
                                </p>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()
        ) : isOfficer && activeTab === 'trackingHistory' ? (
          /* Officer Customer Tracking Number History Tab */
          (() => {
            const pendingCount = orderHistory.filter(
              (o) => (o.orderStatus ?? 'Pending') === 'Pending'
            ).length;
            const shippedCount = orderHistory.filter((o) => o.orderStatus === 'Shipped').length;
            const deliveredCount = deliveredOrders.length;

            const statusFiltered =
              trackingStatusFilter === 'all'
                ? orderHistory
                : orderHistory.filter(
                    (o) => (o.orderStatus ?? 'Pending') === trackingStatusFilter
                  );

            const cleanedTrkQuery = trackingSearchQuery.trim().replace(/^#/, '').toLowerCase();
            const compactTrkQuery = cleanedTrkQuery.replace(/[^a-z0-9]/g, '');
            const filteredTrackingOrders = cleanedTrkQuery
              ? statusFiltered.filter((order) => {
                  const trackingNo = resolveTrackingNumber(order).toLowerCase();
                  const receiptNo = resolveReceiptNo(order).toLowerCase();
                  const paymentNo = resolvePaymentNo(order).toLowerCase();
                  const itemsMatch = order.items.some(
                    (it) =>
                      it.nameEn.toLowerCase().includes(cleanedTrkQuery) ||
                      it.nameTa.toLowerCase().includes(cleanedTrkQuery)
                  );
                  return (
                    trackingNo.includes(cleanedTrkQuery) ||
                    (compactTrkQuery.length > 0 &&
                      trackingNo.replace(/[^a-z0-9]/g, '').includes(compactTrkQuery)) ||
                    order.id.toLowerCase().includes(cleanedTrkQuery) ||
                    receiptNo.includes(cleanedTrkQuery) ||
                    paymentNo.includes(cleanedTrkQuery) ||
                    order.customerName.toLowerCase().includes(cleanedTrkQuery) ||
                    order.customerPhone.toLowerCase().includes(cleanedTrkQuery) ||
                    order.customerAddress.toLowerCase().includes(cleanedTrkQuery) ||
                    itemsMatch
                  );
                })
              : statusFiltered;

            return (
              <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#141A15]">
                      {t.officer.trackingHistoryHeading}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4E5B50]">
                      {t.officer.trackingHistorySubtitle}
                    </p>
                  </div>

                  {/* Summary Metrics */}
                  <div className="grid grid-cols-3 divide-x divide-[#EFF2EA] rounded-xl border border-[#DCE2D4] bg-white p-3.5">
                    <div className="pr-2">
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.officer.trackingTotalLabel}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
                        {orderHistory.length}
                      </p>
                    </div>
                    <div className="px-2.5">
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.officer.trackingInTransitLabel}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#B65B12]">
                        {pendingCount + shippedCount}
                      </p>
                    </div>
                    <div className="pl-2.5">
                      <p className="text-[11px] font-medium text-[#5B685C]">
                        {t.officer.statsDelivered}
                      </p>
                      <p className="tabular-nums mt-0.5 text-base font-bold text-[#143D24]">
                        {deliveredCount}
                      </p>
                    </div>
                  </div>

                  {orderHistory.length === 0 ? (
                    <div className="rounded-xl border border-[#DCE2D4] bg-white p-6 text-center">
                      <PackageSearch className="mx-auto h-9 w-9 text-[#8E9B8F]" aria-hidden="true" />
                      <h4 className="mt-3 text-sm font-semibold text-[#141A15]">
                        {t.officer.trackingEmptyTitle}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4E5B50]">
                        {t.officer.trackingEmptyBody}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Status Filter Bar */}
                      <div className="grid grid-cols-4 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5">
                        {(
                          [
                            {
                              id: 'all',
                              label: `${t.officer.trackingFilterAll} (${orderHistory.length})`,
                            },
                            {
                              id: 'Pending',
                              label: `${t.history.statuses.Pending} (${pendingCount})`,
                            },
                            {
                              id: 'Shipped',
                              label: `${t.history.statuses.Shipped} (${shippedCount})`,
                            },
                            {
                              id: 'Delivered',
                              label: `${t.history.statuses.Delivered} (${deliveredCount})`,
                            },
                          ] as const
                        ).map((filterTab) => (
                          <button
                            key={filterTab.id}
                            type="button"
                            onClick={() => setTrackingStatusFilter(filterTab.id)}
                            className={`min-h-[32px] cursor-pointer truncate rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                              trackingStatusFilter === filterTab.id
                                ? 'bg-white text-[#143D24] shadow-xs'
                                : 'text-[#4E5B50] hover:text-[#141A15]'
                            }`}
                          >
                            {filterTab.label}
                          </button>
                        ))}
                      </div>

                      {/* Search Box */}
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A877B]"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={trackingSearchQuery}
                          onChange={(e) => setTrackingSearchQuery(e.target.value)}
                          placeholder={t.officer.trackingSearchPlaceholder}
                          aria-label={t.officer.trackingSearchPlaceholder}
                          className="tabular-nums min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-14 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                        />
                        {trackingSearchQuery.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setTrackingSearchQuery('')}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[11px] font-semibold text-[#1A4D2E] hover:underline"
                          >
                            {t.history.clearSearchBtn}
                          </button>
                        )}
                      </div>

                      {filteredTrackingOrders.length === 0 ? (
                        <div className="rounded-xl border border-[#DCE2D4] bg-white p-6 text-center">
                          <Search className="mx-auto h-7 w-7 text-[#8E9B8F]" aria-hidden="true" />
                          <p className="mt-2.5 text-xs font-semibold text-[#4E5B50]">
                            {t.officer.trackingNoMatches}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setTrackingSearchQuery('');
                              setTrackingStatusFilter('all');
                            }}
                            className="mt-3 inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                          >
                            {t.history.clearSearchBtn}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredTrackingOrders.map((order) => {
                            const status: OrderStatus = order.orderStatus ?? 'Pending';
                            const trackingNo = resolveTrackingNumber(order);
                            const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';
                            const isGeneratingReceipt = isPaid && order.receiptStatus === 'Generating';
                            const isReceiptReady = isPaid && !isGeneratingReceipt;

                            return (
                              <article
                                key={order.id}
                                className="rounded-xl border border-[#DCE2D4] bg-white p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="tabular-nums text-sm font-bold text-[#143D24]">
                                        {trackingNo}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            await navigator.clipboard.writeText(trackingNo);
                                            setCopiedTrackingOrderId(order.id);
                                            window.setTimeout(() => {
                                              setCopiedTrackingOrderId((prev) =>
                                                prev === order.id ? null : prev
                                              );
                                            }, 2000);
                                          } catch {
                                            // Ignore clipboard errors
                                          }
                                        }}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DCE2D4] bg-[#F7F8F4] px-1.5 py-0.5 text-[10px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
                                      >
                                        {copiedTrackingOrderId === order.id ? (
                                          <>
                                            <Check className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                            <span>{t.payments.copiedBtn}</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                            <span>{t.payments.copyBtn}</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                    <p className="tabular-nums mt-0.5 text-xs font-medium text-[#5B685C]">
                                      {t.history.orderIdLabel} #{order.id} ·{' '}
                                      {formatOrderDate(order.createdAt, lang)}
                                    </p>
                                  </div>

                                  <div className="shrink-0 text-right">
                                    <p className="tabular-nums text-sm font-bold text-[#141A15]">
                                      Rs {order.payableTotal}
                                    </p>
                                    <p
                                      className={`mt-0.5 text-[11px] font-semibold ${
                                        status === 'Delivered'
                                          ? 'text-[#143D24]'
                                          : status === 'Shipped'
                                            ? 'text-[#1A4D2E]'
                                            : 'text-[#B65B12]'
                                      }`}
                                    >
                                      {t.history.statuses[status]}
                                    </p>
                                  </div>
                                </div>

                                <div className="mt-2.5 rounded-lg bg-[#F7F8F4] px-3 py-2 text-xs text-[#465347]">
                                  <p className="tabular-nums font-semibold text-[#141A15]">
                                    {t.officer.customerContactLabel}:{' '}
                                    {[order.customerName, order.customerPhone]
                                      .filter((part) => part && part.trim().length > 0)
                                      .join(' · ')}
                                  </p>
                                  {order.customerAddress && (
                                    <p className="mt-0.5 leading-relaxed text-[#5B685C]">
                                      {order.customerAddress}
                                    </p>
                                  )}
                                </div>

                                <DeliveryProgressBar
                                  status={status}
                                  estimatedDelivery={order.estimatedDelivery}
                                  lang={lang}
                                />

                                <div className="mt-3 rounded-lg border border-[#EFF2EA] bg-[#F7F8F4] p-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-[11px] font-semibold text-[#465347]">
                                      {t.officer.updateStatusLabel}
                                    </p>
                                    {status === 'Delivered' && order.deliveredAt && (
                                      <p className="tabular-nums text-[10px] font-medium text-[#143D24]">
                                        {t.officer.deliveredAtLabel}:{' '}
                                        {formatOrderDate(order.deliveredAt, lang)}
                                      </p>
                                    )}
                                  </div>
                                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                                    {(['Pending', 'Shipped', 'Delivered'] as const).map(
                                      (nextStatus) => {
                                        const active = status === nextStatus;
                                        return (
                                          <button
                                            key={nextStatus}
                                            type="button"
                                            onClick={() => {
                                              onUpdateOrderStatus(order.id, nextStatus);
                                              setStatusDispatchTarget({
                                                orderId: order.id,
                                                status: nextStatus,
                                              });
                                            }}
                                            className={`min-h-[32px] cursor-pointer whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                                              active
                                                ? 'bg-[#1A4D2E] text-white'
                                                : 'border border-[#DCE2D4] bg-white text-[#4E5B50] hover:border-[#1A4D2E] hover:text-[#143D24]'
                                            }`}
                                          >
                                            {t.history.statuses[nextStatus]}
                                          </button>
                                        );
                                      }
                                    )}
                                  </div>
                                </div>

                                <ul className="mt-2.5 space-y-1 text-xs text-[#465347]">
                                  {order.items.map((item) => (
                                    <li
                                      key={`${order.id}-${item.productId}`}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="truncate">
                                        {lang === 'ta' ? item.nameTa : item.nameEn} (
                                        {lang === 'ta' ? item.unitTa : item.unitEn}) ×{' '}
                                        <span className="tabular-nums font-medium">{item.qty}</span>
                                      </span>
                                      <span className="tabular-nums shrink-0 font-medium text-[#141A15]">
                                        Rs {item.unitPrice * item.qty}
                                      </span>
                                    </li>
                                  ))}
                                </ul>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFF2EA] pt-2.5 text-xs">
                                  <span className="text-[11px] font-medium text-[#5B685C]">
                                    {order.paymentMode} ·{' '}
                                    <span className={isPaid ? 'text-[#143D24]' : 'text-[#9B3B1B]'}>
                                      {isPaid ? t.payments.statusPaid : t.payments.statusPending}
                                    </span>
                                  </span>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setStatusDispatchTarget((prev) =>
                                          prev?.orderId === order.id
                                            ? null
                                            : { orderId: order.id, status }
                                        )
                                      }
                                      className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-2.5 py-1 text-[11px] font-semibold text-[#143D24] hover:bg-[#1A4D2E] hover:text-white"
                                    >
                                      <MessageCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      <span>{COPY[lang].orderStatusNotify.openDispatchBtn}</span>
                                    </button>

                                    {isReceiptReady && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedReceiptOrderId(order.id)}
                                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-[#C6D0BD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#143D24] hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                                      >
                                        <Receipt className="h-3 w-3 shrink-0" aria-hidden="true" />
                                        <span>{t.history.viewReceiptBtn}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {statusDispatchTarget?.orderId === order.id && (
                                  <div className="mt-3">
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
                                  </div>
                                )}
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          /* Order History / Officer Store Orders / Officer Delivery History Tab */
          (() => {
            const isDeliveryHistoryTab = isOfficer && activeTab === 'deliveryHistory';
            const visibleOrders = isOfficer
              ? isDeliveryHistoryTab
                ? deliveredOrders
                : activeOrders
              : orderHistory;
            const cleanedOrderSearch = orderSearchQuery.trim().replace(/^#/, '').toLowerCase();
            const compactOrderSearch = cleanedOrderSearch.replace(/[^a-z0-9]/g, '');
            const filteredVisibleOrders = cleanedOrderSearch
              ? visibleOrders.filter((order) => {
                  const trackingNo = resolveTrackingNumber(order).toLowerCase();
                  const receiptNo = resolveReceiptNo(order).toLowerCase();
                  const paymentNo = resolvePaymentNo(order).toLowerCase();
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
                    receiptNo.includes(cleanedOrderSearch) ||
                    paymentNo.includes(cleanedOrderSearch) ||
                    order.customerName.toLowerCase().includes(cleanedOrderSearch) ||
                    order.customerPhone.toLowerCase().includes(cleanedOrderSearch) ||
                    itemsMatch
                  );
                })
              : visibleOrders;

            return (
              <div className="flex flex-1 flex-col overflow-hidden">
                {movedToDeliveryOrderId && isOfficer && !isDeliveryHistoryTab && (
                  <div className="mx-5 mt-4 flex items-center justify-between gap-2 rounded-lg border border-[#1A4D2E]/30 bg-[#EFF2EA] px-3.5 py-2.5 text-xs font-semibold text-[#143D24]">
                    <div className="flex min-w-0 items-center gap-2">
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        #{movedToDeliveryOrderId} {t.officer.movedToDeliveryNotice}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMovedToDeliveryOrderId(null);
                        onChangeTab('deliveryHistory');
                      }}
                      className="shrink-0 cursor-pointer whitespace-nowrap text-xs font-bold text-[#143D24] underline"
                    >
                      {t.officer.viewDeliveryHistoryBtn}
                    </button>
                  </div>
                )}

                {statusDispatchTarget &&
                  !filteredVisibleOrders.some((o) => o.id === statusDispatchTarget.orderId) &&
                  (() => {
                    const movedOrder = orderHistory.find(
                      (o) => o.id === statusDispatchTarget.orderId
                    );
                    if (!movedOrder) return null;
                    return (
                      <div className="mx-5 mt-3">
                        <OrderStatusDispatchCard
                          order={movedOrder}
                          status={statusDispatchTarget.status}
                          registeredMobile={resolveOrderRegisteredMobile(
                            movedOrder,
                            customerAccounts
                          )}
                          lang={lang}
                          onDismiss={() => setStatusDispatchTarget(null)}
                        />
                      </div>
                    );
                  })()}

                {visibleOrders.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                    {isDeliveryHistoryTab ? (
                      <Truck className="h-10 w-10 text-[#8E9B8F]" aria-hidden="true" />
                    ) : (
                      <Package className="h-10 w-10 text-[#8E9B8F]" aria-hidden="true" />
                    )}
                    <h3 className="mt-4 text-base font-semibold text-[#141A15]">
                      {isDeliveryHistoryTab
                        ? t.officer.noDeliveredTitle
                        : isOfficer
                          ? orderHistory.length > 0
                            ? t.officer.allDeliveredTitle
                            : t.officer.noOrdersTitle
                          : t.history.emptyTitle}
                    </h3>
                    <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#4E5B50]">
                      {isDeliveryHistoryTab
                        ? t.officer.noDeliveredBody
                        : isOfficer
                          ? orderHistory.length > 0
                            ? t.officer.allDeliveredBody
                            : t.officer.noOrdersBody
                          : t.history.emptyBody}
                    </p>
                    {isOfficer && !isDeliveryHistoryTab && deliveredOrders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChangeTab('deliveryHistory')}
                        className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                      >
                        <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {t.officer.viewDeliveryHistoryBtn} ({deliveredOrders.length})
                        </span>
                      </button>
                    )}
                    {!isOfficer && (
                      <a
                        href="#harvest"
                        onClick={onClose}
                        className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#1A4D2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143D24]"
                      >
                        {t.history.browseHarvestBtn}
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                    {isOfficer && !isDeliveryHistoryTab && (
                      <div className="grid grid-cols-3 divide-x divide-[#EFF2EA] rounded-xl border border-[#DCE2D4] bg-white p-3.5">
                        <div className="pr-2">
                          <p className="text-[11px] font-medium text-[#5B685C]">
                            {t.officer.statsActiveOrders}
                          </p>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
                            {activeOrders.length}
                          </p>
                        </div>
                        <div className="px-2.5">
                          <p className="text-[11px] font-medium text-[#5B685C]">
                            {t.officer.statsPending}
                          </p>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-[#B65B12]">
                            {
                              activeOrders.filter(
                                (item) => (item.orderStatus ?? 'Pending') === 'Pending'
                              ).length
                            }
                          </p>
                        </div>
                        <div className="pl-2.5">
                          <p className="text-[11px] font-medium text-[#5B685C]">
                            {t.officer.statsShipped}
                          </p>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-[#143D24]">
                            {activeOrders.filter((item) => item.orderStatus === 'Shipped').length}
                          </p>
                        </div>
                      </div>
                    )}

                    {isOfficer && isDeliveryHistoryTab && (
                      <div className="grid grid-cols-3 divide-x divide-[#EFF2EA] rounded-xl border border-[#DCE2D4] bg-white p-3.5">
                        <div className="pr-2">
                          <p className="text-[11px] font-medium text-[#5B685C]">
                            {t.officer.statsDelivered}
                          </p>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-[#143D24]">
                            {deliveredOrders.length}
                          </p>
                        </div>
                        <div className="px-2.5">
                          <p className="text-[11px] font-medium text-[#5B685C]">
                            {t.officer.statsDeliveredRevenue}
                          </p>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-[#143D24]">
                            Rs{' '}
                            {deliveredOrders
                              .filter((item) => (item.paymentStatus ?? 'Paid') === 'Paid')
                              .reduce((sum, item) => sum + item.payableTotal, 0)}
                          </p>
                        </div>
                        <div className="pl-2.5">
                          <p className="text-[11px] font-medium text-[#5B685C]">
                            {t.history.statuses.Delivered}
                          </p>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-[#141A15]">
                            {
                              deliveredOrders.filter(
                                (item) => (item.paymentStatus ?? 'Paid') === 'Paid'
                              ).length
                            }
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="relative">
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
                        className="tabular-nums min-h-[40px] w-full rounded-lg border border-[#DCE2D4] bg-white py-2 pr-14 pl-9 text-xs text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:outline-none"
                      />
                      {orderSearchQuery.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => setOrderSearchQuery('')}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[11px] font-semibold text-[#1A4D2E] hover:underline"
                        >
                          {t.history.clearSearchBtn}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#5B685C]">
                        {t.history.paymentLabel}
                      </span>
                      <button
                        type="button"
                        onClick={
                          isOfficer
                            ? isDeliveryHistoryTab
                              ? onClearDeliveredOrders
                              : onClearActiveOrders
                            : onClearHistory
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7A877B] transition-colors hover:text-[#9B3B1B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isOfficer
                            ? isDeliveryHistoryTab
                              ? t.officer.clearDeliveredHistoryBtn
                              : t.officer.clearActiveOrdersBtn
                            : t.history.clearHistoryBtn}
                        </span>
                      </button>
                    </div>

                    {filteredVisibleOrders.length === 0 ? (
                      <div className="rounded-xl border border-[#DCE2D4] bg-white p-6 text-center">
                        <Search className="mx-auto h-7 w-7 text-[#8E9B8F]" aria-hidden="true" />
                        <p className="mt-2.5 text-xs font-semibold text-[#4E5B50]">
                          {t.history.noMatchingOrders}
                        </p>
                        <button
                          type="button"
                          onClick={() => setOrderSearchQuery('')}
                          className="mt-3 inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#C6D0BD] bg-[#F7F8F4] px-3 py-1.5 text-xs font-semibold text-[#143D24] hover:border-[#1A4D2E]"
                        >
                          {t.history.clearSearchBtn}
                        </button>
                      </div>
                    ) : filteredVisibleOrders.map((order) => {
                  const status: OrderStatus = order.orderStatus ?? 'Pending';
                  const trackingNo = resolveTrackingNumber(order);
                  const receiptNo = resolveReceiptNo(order);
                  const paymentNo = resolvePaymentNo(order);
                  const payerName = resolvePayerName(order);
                  const isPaid = (order.paymentStatus ?? 'Paid') === 'Paid';
                  const isGeneratingReceipt = isPaid && order.receiptStatus === 'Generating';
                  const isReceiptReady = isPaid && !isGeneratingReceipt;

                  return (
                    <article
                      key={order.id}
                      className="rounded-xl border border-[#DCE2D4] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="tabular-nums text-sm font-bold text-[#141A15]">
                            {t.history.orderIdLabel} #{order.id}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="tabular-nums text-xs font-semibold text-[#143D24]">
                              {t.history.trackingNoLabel}: {trackingNo}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(trackingNo);
                                  setCopiedTrackingOrderId(order.id);
                                  window.setTimeout(() => {
                                    setCopiedTrackingOrderId((prev) =>
                                      prev === order.id ? null : prev
                                    );
                                  }, 2000);
                                } catch {
                                  // Ignore clipboard errors
                                }
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DCE2D4] bg-[#F7F8F4] px-1.5 py-0.5 text-[10px] font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E]"
                            >
                              {copiedTrackingOrderId === order.id ? (
                                <>
                                  <Check className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                  <span>{t.payments.copiedBtn}</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                  <span>{t.payments.copyBtn}</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs text-[#5B685C]">
                            {formatOrderDate(order.createdAt, lang)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="tabular-nums text-sm font-bold text-[#143D24]">
                            Rs {order.payableTotal}
                          </p>
                          <p className="tabular-nums text-[11px] font-medium text-[#B65B12]">
                            {t.history.savingsLabel} Rs {order.savings}
                          </p>
                        </div>
                      </div>

                      {isOfficer && (order.customerName || order.customerPhone || order.customerAddress) && (
                        <div className="mt-2.5 rounded-lg bg-[#F7F8F4] px-3 py-2 text-xs text-[#465347]">
                          <p className="tabular-nums font-semibold text-[#141A15]">
                            {t.officer.customerContactLabel}:{' '}
                            {[order.customerName, order.customerPhone]
                              .filter((part) => part && part.trim().length > 0)
                              .join(' · ')}
                          </p>
                          {order.customerAddress && (
                            <p className="mt-0.5 leading-relaxed text-[#5B685C]">
                              {order.customerAddress}
                            </p>
                          )}
                        </div>
                      )}

                      <DeliveryProgressBar
                        status={status}
                        estimatedDelivery={order.estimatedDelivery}
                        lang={lang}
                      />

                      {isOfficer && (
                        <div className="mt-3 rounded-lg border border-[#EFF2EA] bg-[#F7F8F4] p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold text-[#465347]">
                              {t.officer.updateStatusLabel}
                            </p>
                            {status === 'Delivered' && order.deliveredAt && (
                              <p className="tabular-nums text-[10px] font-medium text-[#143D24]">
                                {t.officer.deliveredAtLabel}: {formatOrderDate(order.deliveredAt, lang)}
                              </p>
                            )}
                          </div>
                          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                            {(['Pending', 'Shipped', 'Delivered'] as const).map((nextStatus) => {
                              const active = status === nextStatus;
                              return (
                                <button
                                  key={nextStatus}
                                  type="button"
                                  onClick={() => {
                                    onUpdateOrderStatus(order.id, nextStatus);
                                    setStatusDispatchTarget({
                                      orderId: order.id,
                                      status: nextStatus,
                                    });
                                    if (nextStatus === 'Delivered' && !isDeliveryHistoryTab) {
                                      setMovedToDeliveryOrderId(order.id);
                                      window.setTimeout(() => {
                                        setMovedToDeliveryOrderId((prev) =>
                                          prev === order.id ? null : prev
                                        );
                                      }, 5000);
                                    }
                                  }}
                                  className={`min-h-[32px] cursor-pointer whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                                    active
                                      ? 'bg-[#1A4D2E] text-white'
                                      : 'border border-[#DCE2D4] bg-white text-[#4E5B50] hover:border-[#1A4D2E] hover:text-[#143D24]'
                                  }`}
                                >
                                  {t.history.statuses[nextStatus]}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <p className="tabular-nums mt-2.5 text-[11px] text-[#5B685C]">
                        {isReceiptReady ? `${receiptNo} · ` : ''}
                        {COPY[lang].drawer.receiptPaymentNoLabel}: {paymentNo} ·{' '}
                        {COPY[lang].drawer.receiptPayerName}: {payerName} ·{' '}
                        <span
                          className={
                            !isPaid
                              ? 'font-semibold text-[#9B3B1B]'
                              : isGeneratingReceipt
                                ? 'font-semibold text-[#B65B12]'
                                : 'font-semibold text-[#143D24]'
                          }
                        >
                          {!isPaid
                            ? t.history.paymentPendingStatus
                            : isGeneratingReceipt
                              ? t.history.receiptGenerating
                              : t.history.receiptReady}
                        </span>
                      </p>

                      <ul className="mt-3 space-y-1.5 text-xs text-[#465347]">
                        {order.items.map((item) => (
                          <li
                            key={`${order.id}-${item.productId}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate">
                              {lang === 'ta' ? item.nameTa : item.nameEn} (
                              {lang === 'ta' ? item.unitTa : item.unitEn}) ×{' '}
                              <span className="tabular-nums font-medium">{item.qty}</span>
                            </span>
                            <span className="tabular-nums shrink-0 font-medium text-[#141A15]">
                              Rs {item.unitPrice * item.qty}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EFF2EA] pt-3">
                        {isOfficer ? (
                          !isPaid && onConfirmOrderPayment ? (
                            <button
                              type="button"
                              onClick={() => onConfirmOrderPayment(order.id)}
                              className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                            >
                              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{t.officer.confirmPaymentBtn}</span>
                            </button>
                          ) : (
                            isGeneratingReceipt && (
                              <button
                                type="button"
                                onClick={() => onMarkReceiptGenerated(order.id)}
                                className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                              >
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{t.officer.issueReceiptBtn}</span>
                              </button>
                            )
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => onReorder(order)}
                            className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A4D2E] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#143D24]"
                          >
                            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.history.reorderBtn}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setStatusDispatchTarget((prev) =>
                              prev?.orderId === order.id ? null : { orderId: order.id, status }
                            )
                          }
                          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1A4D2E] bg-[#EFF2EA] px-2.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:bg-[#1A4D2E] hover:text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{COPY[lang].orderStatusNotify.openDispatchBtn}</span>
                        </button>

                        {isReceiptReady ? (
                          <button
                            type="button"
                            onClick={() => setSelectedReceiptOrderId(order.id)}
                            className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA]"
                          >
                            <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.history.viewReceiptBtn}</span>
                          </button>
                        ) : isPaid ? (
                          <button
                            type="button"
                            onClick={() => setSelectedReceiptOrderId(order.id)}
                            className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1.5 text-xs font-semibold text-[#B65B12] transition-colors hover:border-[#1A4D2E]"
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{COPY[lang].drawer.generateNowBtn}</span>
                          </button>
                        ) : (
                          <span className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-2.5 py-1.5 text-xs font-semibold text-[#9B3B1B]">
                            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.history.paymentPendingStatus}</span>
                          </span>
                        )}

                        {isReceiptReady && (
                          <button
                            type="button"
                            disabled={sharingWhatsappOrderId === order.id}
                            onClick={() => handleShareReceiptImageToWhatsapp(order)}
                            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6D0BD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#143D24] transition-colors hover:border-[#1A4D2E] hover:bg-[#EFF2EA] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.history.whatsappReceiptBtn}</span>
                          </button>
                        )}
                      </div>

                      {statusDispatchTarget?.orderId === order.id && (
                        <div className="mt-3">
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
                        </div>
                      )}

                      {whatsappImageStatus?.orderId === order.id && (
                        <p className="mt-2 rounded-lg border border-[#1A4D2E]/25 bg-[#EFF2EA] px-2.5 py-1.5 text-[11px] leading-relaxed font-medium text-[#143D24]">
                          {whatsappImageStatus.status === 'shared'
                            ? COPY[lang].drawer.whatsappImageSharedNotice
                            : COPY[lang].drawer.whatsappImageFallbackNotice}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
