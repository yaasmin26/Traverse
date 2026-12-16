/**
 * ============================================================================
 * [TUGAS ORANG 2 & ORANG 1: MODEL DATA (TYPE & INTERFACE)]
 * Definisi struktur data untuk API, Autentikasi, Destinasi, dan Media
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// [TUGAS ORANG 1: MODEL DATA AUTHENTICATION & SESSION]
// ----------------------------------------------------------------------------
export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'guest';
}

export interface AuthSession {
  token: string;
  user: AuthUser;
  expiresAt: number;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface AuthTokenResponse {
  success: boolean;
  token?: string;
  user?: AuthUser;
  message?: string;
}

// ----------------------------------------------------------------------------
// [TUGAS ORANG 2: MODEL DATA DESTINASI, BERITA, & RENCANA PERJALANAN]
// ----------------------------------------------------------------------------
export interface DestinationItem {
  readonly id: string;
  name: string;
  image: any;
  province?: string;
  rating?: number;
  description?: string;
  price?: string;
}

export interface StreetNewsItem {
  readonly id: string;
  title: string;
  image: any;
  location: string;
  category?: string;
  publishedAt?: string;
}

export interface TravelPlanItem {
  readonly id: string;
  destination: string;
  date: string;
  transport: string;
  notes?: string;
  imageUri?: string;
}

// ----------------------------------------------------------------------------
// [TUGAS ORANG 3: MODEL DATA RESPONSE, ERROR & NETWORK]
// ----------------------------------------------------------------------------
export type ApiErrorCode =
  | 'OFFLINE'
  | 'TIMEOUT'
  | 'HTTP_400'
  | 'HTTP_401'
  | 'HTTP_403'
  | 'HTTP_404'
  | 'HTTP_500'
  | 'HTTP_503'
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'PARSE_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  status?: number;
  message: string;
  details?: string;
  timestamp: string;
  endpoint?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  isFromCache?: boolean;
}

// ----------------------------------------------------------------------------
// [WEEK 11: PUSH NOTIFICATION (TASK 01, TASK 02, TASK 03)]
// ----------------------------------------------------------------------------
export type NotificationAppState = 'foreground' | 'background' | 'killed';

export type NotificationTargetScreen =
  | 'NotificationDetail'
  | 'Home'
  | 'Promotion'
  | 'Ticket'
  | 'TravelPlan'
  | 'TicketPlaces'
  | 'TravelRecap'
  | 'Profile'
  | 'ExploreMap';

export interface NotificationPayload {
  screen: NotificationTargetScreen;
  category?: string;
  bookingId?: string;
  promoName?: string;
  placeId?: string;
  actionLabel?: string;
  sentAt?: string;
  [key: string]: unknown;
}

export interface PushNotificationRecord {
  id: string;
  title: string;
  body: string;
  data: NotificationPayload;
  receivedAt: string;
  appState?: NotificationAppState;
  read: boolean;
  provider?: string;
}

export interface SendPushNotificationRequest {
  to: string;
  title: string;
  body: string;
  data?: NotificationPayload;
  delaySeconds?: number;
  backendUrl?: string;
}

export interface SendPushNotificationResponse {
  success: boolean;
  provider: 'expo_push_api' | 'backend_server' | 'local_expo_scheduler' | 'web_in_app_dispatcher';
  message: string;
  ticketId?: string;
  sentAt: string;
}

export interface DeviceRegistrationResult {
  success: boolean;
  token: string | null;
  permissionStatus: string;
  isDemoToken: boolean;
  backendRegistered: boolean;
  message: string;
}

// ----------------------------------------------------------------------------
// [INTERACTIVE MAPS & GPS LOCATION]
// ----------------------------------------------------------------------------
export type MapCategory = 'Semua' | 'Wisata' | 'Transportasi' | 'Kuliner';

export interface UserLocationCoords {
  latitude: number;
  longitude: number;
  cityName: string;
  addressLabel: string;
  isRealGps: boolean;
}

export interface MapDestination {
  id: string;
  placeId?: string;
  name: string;
  subtitle: string;
  category: Exclude<MapCategory, 'Semua'>;
  latitude: number;
  longitude: number;
  rating: number;
  priceLabel: string;
  openHours: string;
  image: any;
  description: string;
}

// ----------------------------------------------------------------------------
// [SPRINT 10 - TASK 01: GLOBAL STATE PREFERENCES]
// ----------------------------------------------------------------------------
export interface UserPreferences {
  notificationsEnabled: boolean;
  locationTrackingEnabled: boolean;
  preferredLanguage: 'id' | 'en';
  preferredCurrency: 'IDR' | 'USD';
}

// ----------------------------------------------------------------------------
// [SPRINT 11 - TASK 01: MONITOR PERFORMANCE & BASELINE]
// ----------------------------------------------------------------------------
export interface DeviceHardwareInfo {
  deviceLabel: string;
  osLabel: string;
  totalRamLabel: string;
  cpuCoresLabel: string;
}

export interface PerformanceSample {
  fps: number;
  cpuPercent: number;
  ramMb: number;
  ramTotalMb: number;
  ramSource: 'js_heap' | 'estimated';
  avgFrameTimeMs: number;
  droppedFrames: number;
  jsLagMs: number;
  timestamp: string;
}

export interface PerformanceBaseline {
  id: string;
  label: string;
  screenName: string;
  fps: number;
  cpuPercent: number;
  ramMb: number;
  avgFrameTimeMs: number;
  droppedFrames: number;
  recordedAt: string;
  note?: string;
}
