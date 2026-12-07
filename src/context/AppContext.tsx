import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { Alert, AppState, AppStateStatus } from 'react-native';
import { AppAssets } from '../assets';
import { notificationService } from '../services/notificationService';
import { persistenceService } from '../services/persistenceService';
import {
  AppLifecycleState,
  DeviceRegistrationResult,
  LifecycleEventRecord,
  LifecycleTransitionType,
  NotificationAppState,
  NotificationPayload,
  PushNotificationRecord,
  SendPushNotificationRequest,
  SendPushNotificationResponse,
  UserPreferences,
} from '../types/apiTypes';

export type ScreenName =
  | 'Splash'
  | 'Onboarding'
  | 'LoginLanding'
  | 'SignIn'
  | 'CreateAccount'
  | 'ForgotPassword'
  | 'VerifyNumber'
  | 'ProfileSetup'
  | 'MainTabs'
  | 'TicketPlaces'
  | 'TicketBookingList'
  | 'TicketBookingDetail'
  | 'TicketAddons'
  | 'PaymentReceipt'
  | 'QRISPayment'
  | 'PaymentSuccess'
  | 'TravelRecap'
  | 'NotificationDetail'
  | 'ExploreMap'
  | 'Settings';

export type TabName = 'home' | 'calendar' | 'ticket' | 'promo' | 'profile';

export interface UserProfile {
  name: string;
  username: string;
  phone: string;
  email: string;
  address: string;
  dob: string;
  gender: string;
  avatarUri: string | null;
  balance: number;
  tier: string;
}

export interface TravelPlanState {
  destination: string;
  date: string;
  budget: string;
  numPeople: number;
  categories: {
    all: boolean;
    landmark: boolean;
    cullinary: boolean;
    nature: boolean;
    viral: boolean;
  };
}

export interface SavedPlan {
  id: string;
  name: string;
  destination: string;
  date: string;
  budget: string;
  numPeople: number;
  category: string;
  image: any;
  notes?: string;
}

export interface AddonItem {
  id: string;
  title: string;
  unitPrice: number;
  unitLabel: string;
  count: number;
}

export interface SplitUser {
  id: string;
  handle: string;
  role: string;
  avatarKey: string;
  selected: boolean;
}

export interface ScheduleItem {
  id: string;
  badge: 'Departure' | 'Return';
  date: string;
  from: string;
  to: string;
  depTime: string;
  arrTime: string;
  duration: string;
  vehicle: 'train' | 'bus';
  operator: string;
  seats: string;
  seatsColor: string;
  price: number;
}

export interface CompletedBooking {
  id: string;
  destination: string;
  date: string;
  fromCode: string;
  toCode: string;
  depTime: string;
  arrTime: string;
  duration: string;
  operator: string;
  passengers: string[];
  totalPrice: number;
  paymentMethod: string;
  status: 'Upcoming' | 'Completed';
  notes?: string;
}

interface AppContextType {
  currentScreen: ScreenName;
  currentTab: TabName;
  screenHistory: ScreenName[];
  navigate: (screen: ScreenName, tab?: TabName) => void;
  goBack: () => void;
  setTab: (tab: TabName) => void;

  user: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  updateUser: (updated: Partial<UserProfile>) => void;
  resetUserData: () => void;

  onboardingStep: number;
  setOnboardingStep: (step: number) => void;
  profileStep: number;
  setProfileStep: (step: number) => void;

  // [TUGAS ORANG 1: AUTHENTICATION, TOKEN & PROTECT SESSION]
  authToken: string | null;
  setAuthToken: (token: string | null) => void;
  isAuthenticated: boolean;
  logout: () => void;
  getAuthHeaders: () => Record<string, string>;

  // Travel Plan
  travelPlan: TravelPlanState;
  setTravelPlan: React.Dispatch<React.SetStateAction<TravelPlanState>>;

  // Saved Plans CRUD
  savedPlans: SavedPlan[];
  setSavedPlans: React.Dispatch<React.SetStateAction<SavedPlan[]>>;
  addSavedPlan: (plan: Omit<SavedPlan, 'id'>) => void;
  updateSavedPlan: (id: string, updated: Partial<SavedPlan>) => void;
  deleteSavedPlan: (id: string) => void;

  // Booking Flow
  selectedPlaceId: string;
  setSelectedPlaceId: (id: string) => void;

  selectedDepartureTicket: ScheduleItem;
  setSelectedDepartureTicket: React.Dispatch<React.SetStateAction<ScheduleItem>>;

  selectedReturnTicket: ScheduleItem | null;
  setSelectedReturnTicket: React.Dispatch<React.SetStateAction<ScheduleItem | null>>;

  // Passengers CRUD
  passengers: string[];
  setPassengers: React.Dispatch<React.SetStateAction<string[]>>;
  addPassenger: (name: string) => void;
  removePassenger: (index: number) => void;
  updatePassenger: (index: number, name: string) => void;

  // Addons CRUD
  addons: AddonItem[];
  setAddons: React.Dispatch<React.SetStateAction<AddonItem[]>>;
  addAddon: (item: Omit<AddonItem, 'id'>) => void;
  updateAddon: (id: string, updated: Partial<AddonItem>) => void;
  deleteAddon: (id: string) => void;

  // Split Users CRUD
  splitUsers: SplitUser[];
  setSplitUsers: React.Dispatch<React.SetStateAction<SplitUser[]>>;
  addSplitUser: (handle: string, role?: string) => void;
  updateSplitUser: (id: string, updated: Partial<SplitUser>) => void;
  deleteSplitUser: (id: string) => void;
  toggleSplitUser: (id: string) => void;

  paymentMethod: string;
  setPaymentMethod: (method: string) => void;

  // Bookings CRUD
  bookingHistory: CompletedBooking[];
  addBooking: (booking: CompletedBooking) => void;
  updateBooking: (id: string, updated: Partial<CompletedBooking>) => void;
  deleteBooking: (id: string) => void;
  lastBookingId: string;

  // [WEEK 11: PUSH NOTIFICATION STATE & HANDLERS]
  expoPushToken: string | null;
  isPushRegistered: boolean;
  isDemoPushToken: boolean;
  pushPermissionStatus: string;
  pushBackendUrl: string;
  setPushBackendUrl: (url: string) => void;
  notificationHistory: PushNotificationRecord[];
  selectedNotification: PushNotificationRecord | null;
  setSelectedNotification: (record: PushNotificationRecord | null) => void;
  activeBannerNotification: PushNotificationRecord | null;
  dismissBannerNotification: () => void;
  unreadNotificationCount: number;
  registerPushNotifications: (backendUrl?: string) => Promise<DeviceRegistrationResult>;
  sendTestPushNotification: (
    req: Omit<SendPushNotificationRequest, 'to'> & { to?: string }
  ) => Promise<SendPushNotificationResponse>;
  recordIncomingNotification: (
    title: string,
    body: string,
    rawData: unknown,
    appState?: NotificationAppState,
    provider?: string
  ) => PushNotificationRecord;
  handleNotificationResponsePayload: (
    rawData: unknown,
    appState: NotificationAppState,
    title?: string,
    body?: string
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // [INTERACTIVE MAPS & GPS]
  selectedMapDestinationId: string | null;
  setSelectedMapDestinationId: (id: string | null) => void;

  // [SPRINT 10 - TASK 01 & 02: GLOBAL STATE & PERSISTENCE]
  userPreferences: UserPreferences;
  updatePreferences: (updated: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
  isStorageHydrated: boolean;
  lastPersistedAt: string | null;
  savePreferencesNow: () => Promise<boolean>;

  // [SPRINT 10 - TASK 03: APP LIFECYCLE HANDLING (AppState)]
  appLifecycleState: AppStateStatus;
  isAppInBackground: boolean;
  lastBackgroundAt: string | null;
  lastForegroundAt: string | null;
  lastBackgroundDurationSec: number | null;
  foregroundResumeCount: number;
  lifecycleEvents: LifecycleEventRecord[];
  lifecycleFeedback: string | null;
  dismissLifecycleFeedback: () => void;
  clearLifecycleEvents: () => void;
}

const defaultUserProfile: UserProfile = {
  name: 'Yaasmin',
  username: 'Yaasmin',
  phone: '+62 812 8976 9946',
  email: 'priasigma@gmail.com',
  address: 'Malang, Jawa Timur',
  dob: '11 Mei 2002',
  gender: 'Female',
  avatarUri: null,
  balance: 150000,
  tier: 'Platinum Member',
};

const defaultUserPreferences: UserPreferences = {
  notificationsEnabled: true,
  locationTrackingEnabled: true,
  preferredLanguage: 'id',
  preferredCurrency: 'IDR',
};

const defaultTravelPlan: TravelPlanState = {
  destination: 'Malang',
  date: '20 April 2026',
  budget: 'Rp 12.000.000',
  numPeople: 4,
  categories: {
    all: true,
    landmark: true,
    cullinary: true,
    nature: true,
    viral: true,
  },
};

const initialAddons: AddonItem[] = [
  { id: '1', title: 'Photo Box', unitPrice: 50000, unitLabel: '/session', count: 1 },
  { id: '2', title: 'Drawing Upin & Ipin', unitPrice: 10000, unitLabel: '/pax', count: 4 },
  { id: '3', title: 'Photo with Monkey', unitPrice: 10000, unitLabel: '/session', count: 4 },
  { id: '4', title: 'Mie Ayam Kayutangan', unitPrice: 30000, unitLabel: '/pax', count: 4 },
];

const initialSplitUsers: SplitUser[] = [
  { id: '1', handle: '@elviruy', role: 'Bintang Tamu', avatarKey: 'avatarElviruy', selected: true },
  { id: '2', handle: '@Dheayuk', role: 'Spotlight', avatarKey: 'avatarDheayuk', selected: true },
  { id: '3', handle: '@yaasminn', role: 'Bintang Tamu', avatarKey: 'avatarYaasminn', selected: true },
  { id: '4', handle: '@zhafran', role: 'Topping Keceee', avatarKey: 'avatarZhafran', selected: true },
];

const initialDepartureTicket: ScheduleItem = {
  id: '1',
  badge: 'Departure',
  date: '20 April 2026',
  from: 'MLG',
  to: 'BWI',
  depTime: '07.30',
  arrTime: '14:30',
  duration: '7h 30m',
  vehicle: 'train',
  operator: 'KAI  •  Panoramic Class',
  seats: '200 Seats Available',
  seatsColor: '#07a829',
  price: 150000,
};

const initialReturnTicket: ScheduleItem = {
  id: '2',
  badge: 'Return',
  date: '21 April 2026',
  from: 'BWI',
  to: 'MLG',
  depTime: '10.30',
  arrTime: '17:30',
  duration: '7h 30m',
  vehicle: 'train',
  operator: 'KAI  •  Panoramic Class',
  seats: '4 Seats Available',
  seatsColor: '#d32f2f',
  price: 150000,
};

const initialBookings: CompletedBooking[] = [
  {
    id: 'K3L455',
    destination: 'Kayutangan',
    date: '20 April 2026',
    fromCode: 'MLG',
    toCode: 'BWI',
    depTime: '07.30',
    arrTime: '14:30',
    duration: '7h 30m',
    operator: 'KAI • Economy',
    passengers: ['Dhea Ayu', 'Elvira Sangadji'],
    totalPrice: 300000,
    paymentMethod: 'Mandiri Virtual Account',
    status: 'Upcoming',
  },
  {
    id: '5IGM4S',
    destination: 'Bromo',
    date: '21 April 2026',
    fromCode: 'BWI',
    toCode: 'MLG',
    depTime: '10.30',
    arrTime: '17:30',
    duration: '7h 30m',
    operator: 'KAI • Economy',
    passengers: ['Yaasmin', 'Zhafran'],
    totalPrice: 300000,
    paymentMethod: 'T-Split Bill',
    status: 'Upcoming',
  },
];

const initialSavedPlans: SavedPlan[] = [
  {
    id: '1',
    name: 'Inggris',
    destination: 'London, UK',
    date: '10-15 Mei 2026',
    budget: 'Rp 25.000.000',
    numPeople: 2,
    category: 'Landmark',
    image: AppAssets.planInggris,
    notes: 'Kunjungi Big Ben & London Eye',
  },
  {
    id: '2',
    name: 'Paris',
    destination: 'Paris, France',
    date: '20-25 Juni 2026',
    budget: 'Rp 30.000.000',
    numPeople: 2,
    category: 'Landmark',
    image: AppAssets.planParis,
    notes: 'Tour Eiffel & Louvre Museum',
  },
  {
    id: '3',
    name: 'Jerman',
    destination: 'Berlin, Germany',
    date: '1-6 Juli 2026',
    budget: 'Rp 28.000.000',
    numPeople: 4,
    category: 'Landmark',
    image: AppAssets.planJerman,
    notes: 'Jalan-jalan di Brandenburg Gate',
  },
  {
    id: '4',
    name: 'Gondanglegi',
    destination: 'Gondanglegi, Malang',
    date: '15 April 2026',
    budget: 'Rp 500.000',
    numPeople: 4,
    category: 'Cullinary',
    image: AppAssets.planGondanglegi,
    notes: 'Wisata kuliner dan pasar tradisional',
  },
  {
    id: '5',
    name: 'Dau',
    destination: 'Dau, Malang',
    date: '22 April 2026',
    budget: 'Rp 450.000',
    numPeople: 4,
    category: 'Nature',
    image: AppAssets.planDau,
    notes: 'Petik jeruk dan santai di perbukitan',
  },
];

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('Splash');
  const [currentTab, setCurrentTab] = useState<TabName>('home');
  const [screenHistory, setScreenHistory] = useState<ScreenName[]>([]);

  const [onboardingStep, setOnboardingStep] = useState<number>(1);
  const [profileStep, setProfileStep] = useState<number>(1);

  // --------------------------------------------------------------------------
  // [TUGAS ORANG 1: IMPLEMENT TOKEN, ATTACH TOKEN & PROTECT SESSION]
  // --------------------------------------------------------------------------
  const [authToken, setAuthTokenState] = useState<string | null>('traverse_jwt_mock_token_2026');
  const isAuthenticated = !!authToken;

  const setAuthToken = (token: string | null) => {
    setAuthTokenState(token);
    persistenceService.saveAuthToken(token).catch(() => {});
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (token) {
          window.localStorage.setItem('traverse_auth_token', token);
        } else {
          window.localStorage.removeItem('traverse_auth_token');
        }
      }
    } catch {}
  };

  const getAuthHeaders = (): Record<string, string> => {
    return {
      'Content-Type': 'application/json',
      Authorization: authToken ? `Bearer ${authToken}` : '',
    };
  };

  const logout = () => {
    setAuthToken(null);
    setCurrentScreen('LoginLanding');
    Alert.alert('Sesi Berakhir', 'Anda telah berhasil logout. Token sesi telah dihapus.');
  };

  const [user, setUser] = useState<UserProfile>(defaultUserProfile);

  const [travelPlan, setTravelPlan] = useState<TravelPlanState>(defaultTravelPlan);
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>(initialSavedPlans);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('kayutangan');
  const [selectedDepartureTicket, setSelectedDepartureTicket] = useState<ScheduleItem>(initialDepartureTicket);
  const [selectedReturnTicket, setSelectedReturnTicket] = useState<ScheduleItem | null>(initialReturnTicket);
  const [passengers, setPassengers] = useState<string[]>([
    'Dhea Ayu',
    'Elvira Sangadji',
    'Yaasmini',
    'Zhafran',
  ]);

  const [addons, setAddons] = useState<AddonItem[]>(initialAddons);
  const [splitUsers, setSplitUsers] = useState<SplitUser[]>(initialSplitUsers);
  const [paymentMethod, setPaymentMethod] = useState<string>('T-Split Bill');
  const [bookingHistory, setBookingHistory] = useState<CompletedBooking[]>(initialBookings);
  const [lastBookingId, setLastBookingId] = useState<string>('5V43KF');

  // [WEEK 11: PUSH NOTIFICATION STATE & HANDLERS]
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [isPushRegistered, setIsPushRegistered] = useState<boolean>(false);
  const [isDemoPushToken, setIsDemoPushToken] = useState<boolean>(false);
  const [pushPermissionStatus, setPushPermissionStatus] = useState<string>('undetermined');
  const [pushBackendUrl, setPushBackendUrl] = useState<string>('');
  const [notificationHistory, setNotificationHistory] = useState<PushNotificationRecord[]>([
    {
      id: 'notif-seed-ticket',
      title: 'E-Ticket KAI MLG → BWI Siap Digunakan',
      body: 'Kode Booking 5V43KF untuk keberangkatan pukul 07.30 sudah aktif. Pastikan tiba di stasiun 30 menit sebelumnya.',
      data: {
        screen: 'Ticket',
        category: 'E-Ticket',
        bookingId: '5V43KF',
        actionLabel: 'Lihat E-Ticket',
      },
      receivedAt: '10 menit lalu',
      appState: 'foreground',
      read: false,
      provider: 'expo_push_api',
    },
    {
      id: 'notif-seed-promo',
      title: 'Diskon 30% Wisata Bromo & Kayutangan',
      body: 'Promo akhir pekan khusus member Platinum! Nikmati potongan harga tiket masuk dan transportasi lokal.',
      data: {
        screen: 'Promotion',
        category: 'Promo',
        promoName: 'Weekend Escape Malang 30%',
        actionLabel: 'Lihat Promo',
      },
      receivedAt: '1 jam lalu',
      appState: 'background',
      read: false,
      provider: 'expo_push_api',
    },
    {
      id: 'notif-seed-traffic',
      title: 'Info Lalu Lintas Kota Malang',
      body: 'Volume kendaraan di area Kayutangan meningkat menjelang sore. Pertimbangkan rute alternatif via kereta lokal.',
      data: {
        screen: 'TravelPlan',
        category: 'Info Perjalanan',
        actionLabel: 'Atur Rute Perjalanan',
      },
      receivedAt: 'Hari ini',
      appState: 'foreground',
      read: true,
      provider: 'expo_push_api',
    },
  ]);
  const [selectedNotification, setSelectedNotification] = useState<PushNotificationRecord | null>(null);
  const [activeBannerNotification, setActiveBannerNotification] = useState<PushNotificationRecord | null>(null);
  const [pendingNotificationNav, setPendingNotificationNav] = useState<NotificationPayload | null>(null);
  const [selectedMapDestinationId, setSelectedMapDestinationId] = useState<string | null>('kayutangan');
  const [userPreferences, setUserPreferences] = useState<UserPreferences>(defaultUserPreferences);
  const [isStorageHydrated, setIsStorageHydrated] = useState<boolean>(false);
  const [lastPersistedAt, setLastPersistedAt] = useState<string | null>(null);
  const hasHydratedRef = useRef<boolean>(false);

  // [SPRINT 10 - TASK 03: STATE & REFS UNTUK APP LIFECYCLE]
  const [appLifecycleState, setAppLifecycleState] = useState<AppStateStatus>(AppState.currentState);
  const [lastBackgroundAt, setLastBackgroundAt] = useState<string | null>(null);
  const [lastForegroundAt, setLastForegroundAt] = useState<string | null>(null);
  const [lastBackgroundDurationSec, setLastBackgroundDurationSec] = useState<number | null>(null);
  const [foregroundResumeCount, setForegroundResumeCount] = useState<number>(0);
  const [lifecycleEvents, setLifecycleEvents] = useState<LifecycleEventRecord[]>([]);
  const [lifecycleFeedback, setLifecycleFeedback] = useState<string | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const backgroundStartedMsRef = useRef<number | null>(null);
  const latestImportantStateRef = useRef({
    userPreferences,
    user,
    travelPlan,
    savedPlans,
    bookingHistory,
  });

  useEffect(() => {
    latestImportantStateRef.current = {
      userPreferences,
      user,
      travelPlan,
      savedPlans,
      bookingHistory,
    };
  }, [userPreferences, user, travelPlan, savedPlans, bookingHistory]);

  // [SPRINT 10 - TASK 02: LOAD PERSISTED STATE DARI ASYNCSTORAGE SAAT APP DIMULAI]
  useEffect(() => {
    let isMounted = true;
    persistenceService
      .loadPersistedState()
      .then((persisted) => {
        if (!isMounted) return;

        if (persisted.userPreferences) {
          setUserPreferences({
            ...defaultUserPreferences,
            ...persisted.userPreferences,
          });
        }
        if (persisted.user) {
          setUser({
            ...defaultUserProfile,
            ...persisted.user,
          });
        }
        if (persisted.travelPlan) {
          setTravelPlan({
            ...defaultTravelPlan,
            ...persisted.travelPlan,
            categories: {
              ...defaultTravelPlan.categories,
              ...(persisted.travelPlan.categories || {}),
            },
          });
        }
        if (persisted.savedPlans && Array.isArray(persisted.savedPlans)) {
          const restoredPlans = persisted.savedPlans.map((plan) => {
            const defaultPlan = initialSavedPlans.find((item) => item.id === plan.id);
            const safeImage =
              typeof plan.image === 'number' || !plan.image
                ? defaultPlan?.image || AppAssets.ticketPlaceKayutangan
                : plan.image;
            return { ...plan, image: safeImage };
          });
          setSavedPlans(restoredPlans);
        }
        if (persisted.bookingHistory && Array.isArray(persisted.bookingHistory)) {
          setBookingHistory(persisted.bookingHistory);
        }
        if (persisted.hasStoredAuthToken) {
          setAuthTokenState(persisted.authToken);
        }
        if (persisted.lastSavedAt) {
          setLastPersistedAt(persisted.lastSavedAt);
        }
      })
      .finally(() => {
        if (!isMounted) return;
        hasHydratedRef.current = true;
        setIsStorageHydrated(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Auto-persist setiap perubahan data penting ke AsyncStorage setelah hydration selesai
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    persistenceService.saveUserPreferences(userPreferences).then(setLastPersistedAt);
  }, [userPreferences]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    persistenceService.saveUserProfile(user).then(setLastPersistedAt);
  }, [user]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    persistenceService.saveTravelPlan(travelPlan).then(setLastPersistedAt);
  }, [travelPlan]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    persistenceService.saveSavedPlans(savedPlans).then(setLastPersistedAt);
  }, [savedPlans]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    persistenceService.saveBookingHistory(bookingHistory).then(setLastPersistedAt);
  }, [bookingHistory]);

  // [SPRINT 10 - TASK 03: DETEKSI PERPINDAHAN FOREGROUND & BACKGROUND VIA AppState]
  useEffect(() => {
    const formatLifecycleTime = () =>
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

    const subscription = AppState.addEventListener(
      'change',
      (nextAppState: AppStateStatus) => {
        const prevState = appStateRef.current;
        if (prevState === nextAppState) return;

        appStateRef.current = nextAppState;
        setAppLifecycleState(nextAppState);
        const nowLabel = formatLifecycleTime();

        const isGoingToBackground =
          nextAppState === 'background' || nextAppState === 'inactive';
        const isReturningToForeground =
          (prevState === 'background' || prevState === 'inactive') &&
          nextAppState === 'active';

        if (isGoingToBackground) {
          if (backgroundStartedMsRef.current === null) {
            backgroundStartedMsRef.current = Date.now();
          }
          setLastBackgroundAt(nowLabel);

          // Simpan state penting ke AsyncStorage sebelum aplikasi berpindah ke background
          if (hasHydratedRef.current) {
            persistenceService
              .saveAllImportantState(latestImportantStateRef.current)
              .then((savedTime) => {
                setLastPersistedAt(savedTime);
              })
              .catch(() => {});
          }

          const transitionType: LifecycleTransitionType =
            nextAppState === 'background' ? 'to_background' : 'inactive';
          const actionTaken =
            nextAppState === 'background'
              ? 'Menyimpan otomatis data penting ke AsyncStorage saat masuk background.'
              : 'Menyiapkan penyimpanan state saat transisi inactive.';

          setLifecycleEvents((prev) => [
            {
              id: `lc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              fromState: prevState as AppLifecycleState,
              toState: nextAppState as AppLifecycleState,
              transitionType,
              timestamp: nowLabel,
              actionTaken,
            },
            ...prev.slice(0, 14),
          ]);
          return;
        }

        if (isReturningToForeground) {
          const durationSec =
            backgroundStartedMsRef.current !== null
              ? Math.max(0, Math.round((Date.now() - backgroundStartedMsRef.current) / 1000))
              : 0;
          backgroundStartedMsRef.current = null;

          setLastForegroundAt(nowLabel);
          setLastBackgroundDurationSec(durationSec);
          setForegroundResumeCount((count) => count + 1);

          // Verifikasi timestamp penyimpanan AsyncStorage saat kembali ke foreground
          if (hasHydratedRef.current) {
            persistenceService
              .loadPersistedState()
              .then((persisted) => {
                if (persisted.lastSavedAt) {
                  setLastPersistedAt(persisted.lastSavedAt);
                }
              })
              .catch(() => {});
          }

          const resumeMsg =
            durationSec > 0
              ? `Kembali aktif (${nowLabel}) setelah ${durationSec} dtk di background. Data & UI tetap konsisten.`
              : `Kembali aktif (${nowLabel}). Data & UI tetap konsisten.`;
          setLifecycleFeedback(resumeMsg);

          setLifecycleEvents((prev) => [
            {
              id: `lc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              fromState: prevState as AppLifecycleState,
              toState: nextAppState as AppLifecycleState,
              transitionType: 'to_foreground',
              timestamp: nowLabel,
              durationInBackgroundSec: durationSec,
              actionTaken: `Aplikasi kembali ke foreground (${durationSec} dtk di background); state & UI tetap sinkron.`,
            },
            ...prev.slice(0, 14),
          ]);
          return;
        }

        setLifecycleEvents((prev) => [
          {
            id: `lc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            fromState: prevState as AppLifecycleState,
            toState: nextAppState as AppLifecycleState,
            transitionType: 'other',
            timestamp: nowLabel,
            actionTaken: `Perubahan status AppState: ${prevState} → ${nextAppState}.`,
          },
          ...prev.slice(0, 14),
        ]);
      }
    );

    // Lepaskan listener AppState ketika provider sudah tidak digunakan
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!lifecycleFeedback) return;
    const timer = setTimeout(() => {
      setLifecycleFeedback(null);
    }, 5500);
    return () => clearTimeout(timer);
  }, [lifecycleFeedback]);

  const registerPushNotifications = async (customBackendUrl?: string) => {
    const urlToUse = customBackendUrl !== undefined ? customBackendUrl : pushBackendUrl;
    const result = await notificationService.registerForPushNotificationsAsync(urlToUse);
    setPushPermissionStatus(result.permissionStatus);
    if (result.success && result.token) {
      setExpoPushToken(result.token);
      setIsPushRegistered(true);
      setIsDemoPushToken(result.isDemoToken);
    } else {
      setIsPushRegistered(false);
    }
    return result;
  };

  const recordIncomingNotification = (
    title: string,
    body: string,
    rawData: unknown,
    appState: NotificationAppState = 'foreground',
    provider?: string
  ): PushNotificationRecord => {
    const parsedData = notificationService.parseNotificationPayload(rawData);
    const newRecord: PushNotificationRecord = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title || 'Notifikasi Traverse',
      body: body || 'Anda memiliki pembaruan baru.',
      data: parsedData,
      receivedAt: new Date().toLocaleTimeString('id-ID'),
      appState,
      read: false,
      provider,
    };

    setNotificationHistory((prev) => [newRecord, ...prev]);
    setActiveBannerNotification(newRecord);
    return newRecord;
  };

  const dismissBannerNotification = () => {
    setActiveBannerNotification(null);
  };

  const markNotificationRead = (id: string) => {
    setNotificationHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  const markAllNotificationsRead = () => {
    setNotificationHistory((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const sendTestPushNotification = async (
    req: Omit<SendPushNotificationRequest, 'to'> & { to?: string }
  ) => {
    let targetToken = req.to || expoPushToken;
    if (!targetToken) {
      const reg = await registerPushNotifications(req.backendUrl);
      targetToken = reg.token;
    }

    return notificationService.sendPushNotification({
      ...req,
      to: targetToken || '',
      backendUrl: req.backendUrl !== undefined ? req.backendUrl : pushBackendUrl,
    });
  };

  const executePayloadNavigation = (payload: NotificationPayload) => {
    const target = notificationService.resolveNavigationTarget(payload);
    if (payload.screen === 'ExploreMap' && payload.placeId) {
      setSelectedMapDestinationId(payload.placeId);
    }
    if (target.screen === 'MainTabs') {
      setCurrentScreen('MainTabs');
      if (target.tab) {
        setCurrentTab(target.tab);
      }
      return;
    }
    setScreenHistory((prev) => [...prev, currentScreen]);
    setCurrentScreen(target.screen);
  };

  const handleNotificationResponsePayload = (
    rawData: unknown,
    appState: NotificationAppState,
    title?: string,
    body?: string
  ) => {
    const parsedData = notificationService.parseNotificationPayload(rawData);
    const record: PushNotificationRecord = {
      id: `notif_tap_${Date.now()}`,
      title: title || parsedData.promoName || 'Pengumuman Baru Traverse',
      body:
        body ||
        `Notifikasi dibuka dari kondisi ${appState.toUpperCase()} menuju ${parsedData.screen}.`,
      data: parsedData,
      receivedAt: new Date().toLocaleTimeString('id-ID'),
      appState,
      read: true,
    };

    setNotificationHistory((prev) => [record, ...prev]);
    setSelectedNotification(record);
    setActiveBannerNotification(null);

    // Jika aplikasi baru dibuka dari kondisi killed (masih di Splash/Login) atau belum terautentikasi,
    // tunda navigasi hingga user masuk ke MainTabs / terautentikasi.
    if (
      currentScreen === 'Splash' ||
      currentScreen === 'LoginLanding' ||
      currentScreen === 'SignIn' ||
      !authToken
    ) {
      setPendingNotificationNav(parsedData);
      if (authToken && currentScreen === 'Splash') {
        setCurrentScreen('MainTabs');
      }
      return;
    }

    executePayloadNavigation(parsedData);
  };

  // Eksekusi navigasi tertunda setelah Splash / Login selesai
  useEffect(() => {
    if (
      pendingNotificationNav &&
      authToken &&
      currentScreen !== 'Splash' &&
      currentScreen !== 'LoginLanding' &&
      currentScreen !== 'SignIn'
    ) {
      const payloadToOpen = pendingNotificationNav;
      setPendingNotificationNav(null);
      executePayloadNavigation(payloadToOpen);
    }
  }, [pendingNotificationNav, authToken, currentScreen]);

  // Auto-hide banner setelah 6 detik
  useEffect(() => {
    if (!activeBannerNotification) return;
    const timer = setTimeout(() => {
      setActiveBannerNotification(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeBannerNotification]);

  const unreadNotificationCount = notificationHistory.filter((n) => !n.read).length;

  // Plan CRUD
  const addSavedPlan = (plan: Omit<SavedPlan, 'id'>) => {
    const newPlan: SavedPlan = {
      ...plan,
      id: Date.now().toString(),
      image: plan.image || AppAssets.ticketPlaceKayutangan,
    };
    setSavedPlans((prev) => [newPlan, ...prev]);
  };

  const updateSavedPlan = (id: string, updated: Partial<SavedPlan>) => {
    setSavedPlans((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
    );
  };

  const deleteSavedPlan = (id: string) => {
    setSavedPlans((prev) => prev.filter((p) => p.id !== id));
  };

  // Passenger CRUD
  const addPassenger = (name: string) => {
    if (name.trim()) {
      setPassengers((prev) => [...prev, name.trim()]);
    }
  };

  const removePassenger = (index: number) => {
    setPassengers((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePassenger = (index: number, name: string) => {
    setPassengers((prev) => prev.map((p, i) => (i === index ? name : p)));
  };

  // Addons CRUD
  const addAddon = (item: Omit<AddonItem, 'id'>) => {
    const newItem: AddonItem = {
      ...item,
      id: Date.now().toString(),
    };
    setAddons((prev) => [...prev, newItem]);
  };

  const updateAddon = (id: string, updated: Partial<AddonItem>) => {
    setAddons((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updated } : a))
    );
  };

  const deleteAddon = (id: string) => {
    setAddons((prev) => prev.filter((a) => a.id !== id));
  };

  // Split Users CRUD
  const addSplitUser = (handle: string, role = 'Friend') => {
    const cleanHandle = handle.startsWith('@') ? handle : `@${handle}`;
    const newUser: SplitUser = {
      id: Date.now().toString(),
      handle: cleanHandle,
      role: role,
      avatarKey: 'avatarYaasmin',
      selected: true,
    };
    setSplitUsers((prev) => [...prev, newUser]);
  };

  const updateSplitUser = (id: string, updated: Partial<SplitUser>) => {
    setSplitUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updated } : u))
    );
  };

  const deleteSplitUser = (id: string) => {
    setSplitUsers((prev) => prev.filter((u) => u.id !== id));
  };

  const toggleSplitUser = (id: string) => {
    setSplitUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, selected: !u.selected } : u))
    );
  };

  // Booking CRUD
  const addBooking = (booking: CompletedBooking) => {
    setBookingHistory((prev) => [booking, ...prev]);
    setLastBookingId(booking.id);
  };

  const updateBooking = (id: string, updated: Partial<CompletedBooking>) => {
    setBookingHistory((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updated } : b))
    );
  };

  const deleteBooking = (id: string) => {
    setBookingHistory((prev) => prev.filter((b) => b.id !== id));
  };

  // User Profile CRUD
  const updateUser = (updated: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updated }));
  };

  // [SPRINT 10 - TASK 01 & 02: GLOBAL STATE PREFERENCES + ASYNCSTORAGE]
  const updatePreferences = (updated: Partial<UserPreferences>) => {
    setUserPreferences((prev) => ({ ...prev, ...updated }));
  };

  const resetPreferences = () => {
    setUserPreferences(defaultUserPreferences);
  };

  const savePreferencesNow = async (): Promise<boolean> => {
    try {
      const savedTime = await persistenceService.saveAllImportantState({
        userPreferences,
        user,
        travelPlan,
        savedPlans,
        bookingHistory,
      });
      setLastPersistedAt(savedTime);
      return true;
    } catch {
      return false;
    }
  };

  const dismissLifecycleFeedback = () => {
    setLifecycleFeedback(null);
  };

  const clearLifecycleEvents = () => {
    setLifecycleEvents([]);
  };

  const isAppInBackground =
    appLifecycleState === 'background' || appLifecycleState === 'inactive';

  const resetUserData = () => {
    setUser(defaultUserProfile);
    setUserPreferences(defaultUserPreferences);
    setTravelPlan(defaultTravelPlan);
    setBookingHistory(initialBookings);
    setSavedPlans(initialSavedPlans);
  };

  // [TUGAS ORANG 1: PROTECT SESSION NAVIGATOR GUARD]
  const navigate = (screen: ScreenName, tab?: TabName) => {
    // Daftar halaman yang membutuhkan sesi terautentikasi (Protected Routes)
    const protectedScreens: ScreenName[] = [
      'MainTabs',
      'ProfileSetup',
      'TravelRecap',
      'TicketBookingDetail',
      'QRISPayment',
      'PaymentReceipt',
      'NotificationDetail',
      'ExploreMap',
      'Settings',
    ];

    if (protectedScreens.includes(screen) && !authToken) {
      Alert.alert(
        'Akses Ditolak (Sesi Dilindungi)',
        'Sesi login tidak ditemukan. Harap login terlebih dahulu untuk mengakses menu ini.',
        [{ text: 'Ke Halaman Login', onPress: () => setCurrentScreen('SignIn') }]
      );
      setCurrentScreen('SignIn');
      return;
    }

    setScreenHistory((prev) => [...prev, currentScreen]);
    setCurrentScreen(screen);
    if (tab) {
      setCurrentTab(tab);
    }
  };

  const goBack = () => {
    if (screenHistory.length > 0) {
      const prevScreen = screenHistory[screenHistory.length - 1];
      setScreenHistory((prev) => prev.slice(0, prev.length - 1));
      setCurrentScreen(prevScreen);
    } else {
      setCurrentScreen('MainTabs');
    }
  };

  const setTab = (tab: TabName) => {
    setCurrentTab(tab);
    if (currentScreen !== 'MainTabs') {
      setCurrentScreen('MainTabs');
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        currentTab,
        screenHistory,
        navigate,
        goBack,
        setTab,
        // [TUGAS ORANG 1: AUTH & TOKEN PROVIDER VALUE]
        authToken,
        setAuthToken,
        isAuthenticated,
        logout,
        getAuthHeaders,
        user,
        setUser,
        updateUser,
        resetUserData,
        onboardingStep,
        setOnboardingStep,
        profileStep,
        setProfileStep,
        travelPlan,
        setTravelPlan,
        savedPlans,
        setSavedPlans,
        addSavedPlan,
        updateSavedPlan,
        deleteSavedPlan,
        selectedPlaceId,
        setSelectedPlaceId,
        selectedDepartureTicket,
        setSelectedDepartureTicket,
        selectedReturnTicket,
        setSelectedReturnTicket,
        passengers,
        setPassengers,
        addPassenger,
        removePassenger,
        updatePassenger,
        addons,
        setAddons,
        addAddon,
        updateAddon,
        deleteAddon,
        splitUsers,
        setSplitUsers,
        addSplitUser,
        updateSplitUser,
        deleteSplitUser,
        toggleSplitUser,
        paymentMethod,
        setPaymentMethod,
        bookingHistory,
        addBooking,
        updateBooking,
        deleteBooking,
        lastBookingId,
        // [WEEK 11: PUSH NOTIFICATION PROVIDER VALUES]
        expoPushToken,
        isPushRegistered,
        isDemoPushToken,
        pushPermissionStatus,
        pushBackendUrl,
        setPushBackendUrl,
        notificationHistory,
        selectedNotification,
        setSelectedNotification,
        activeBannerNotification,
        dismissBannerNotification,
        unreadNotificationCount,
        registerPushNotifications,
        sendTestPushNotification,
        recordIncomingNotification,
        handleNotificationResponsePayload,
        markNotificationRead,
        markAllNotificationsRead,
        selectedMapDestinationId,
        setSelectedMapDestinationId,
        userPreferences,
        updatePreferences,
        resetPreferences,
        isStorageHydrated,
        lastPersistedAt,
        savePreferencesNow,
        appLifecycleState,
        isAppInBackground,
        lastBackgroundAt,
        lastForegroundAt,
        lastBackgroundDurationSec,
        foregroundResumeCount,
        lifecycleEvents,
        lifecycleFeedback,
        dismissLifecycleFeedback,
        clearLifecycleEvents,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
