/**
 * ============================================================================
 * [SPRINT 10 - TASK 02: IMPLEMENT STATE PERSISTENCE (AsyncStorage)]
 * Menyimpan dan memulihkan data penting aplikasi menggunakan AsyncStorage
 * agar tetap bertahan setelah aplikasi ditutup dan dibuka kembali.
 *
 * Data yang dipertahankan (Persistent):
 * - Preferensi aplikasi (notifikasi, lokasi GPS, bahasa, mata uang)
 * - Profil pengguna (nama, email, telepon, alamat, foto avatar, saldo, tier)
 * - Rencana perjalanan aktif & daftar saved plans
 * - Riwayat booking tiket
 * - Token sesi autentikasi
 *
 * Data yang TIDAK dipertahankan (Transient UI State):
 * - Riwayat navigasi screen, modal terbuka/tertutup, banner notifikasi aktif
 * ============================================================================
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CompletedBooking,
  SavedPlan,
  TravelPlanState,
  UserProfile,
} from '../context/AppContext';
import type { UserPreferences } from '../types/apiTypes';

export const PERSISTENCE_KEYS = {
  USER_PREFERENCES: '@traverse:user_preferences',
  USER_PROFILE: '@traverse:user_profile',
  TRAVEL_PLAN: '@traverse:travel_plan',
  SAVED_PLANS: '@traverse:saved_plans',
  BOOKING_HISTORY: '@traverse:booking_history',
  AUTH_TOKEN: '@traverse:auth_token',
  LAST_SAVED_AT: '@traverse:last_saved_at',
} as const;

export interface PersistedAppState {
  userPreferences: UserPreferences | null;
  user: UserProfile | null;
  travelPlan: TravelPlanState | null;
  savedPlans: SavedPlan[] | null;
  bookingHistory: CompletedBooking[] | null;
  authToken: string | null;
  hasStoredAuthToken: boolean;
  lastSavedAt: string | null;
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function formatSavedTimestamp(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

class PersistenceService {
  /**
   * Muat seluruh data persisten dari AsyncStorage saat aplikasi dimulai.
   */
  public async loadPersistedState(): Promise<PersistedAppState> {
    try {
      const entries = await AsyncStorage.multiGet([
        PERSISTENCE_KEYS.USER_PREFERENCES,
        PERSISTENCE_KEYS.USER_PROFILE,
        PERSISTENCE_KEYS.TRAVEL_PLAN,
        PERSISTENCE_KEYS.SAVED_PLANS,
        PERSISTENCE_KEYS.BOOKING_HISTORY,
        PERSISTENCE_KEYS.AUTH_TOKEN,
        PERSISTENCE_KEYS.LAST_SAVED_AT,
      ]);

      const map = new Map<string, string | null>(entries);
      const rawToken = map.get(PERSISTENCE_KEYS.AUTH_TOKEN);

      return {
        userPreferences: safeParseJson<UserPreferences>(
          map.get(PERSISTENCE_KEYS.USER_PREFERENCES) ?? null
        ),
        user: safeParseJson<UserProfile>(
          map.get(PERSISTENCE_KEYS.USER_PROFILE) ?? null
        ),
        travelPlan: safeParseJson<TravelPlanState>(
          map.get(PERSISTENCE_KEYS.TRAVEL_PLAN) ?? null
        ),
        savedPlans: safeParseJson<SavedPlan[]>(
          map.get(PERSISTENCE_KEYS.SAVED_PLANS) ?? null
        ),
        bookingHistory: safeParseJson<CompletedBooking[]>(
          map.get(PERSISTENCE_KEYS.BOOKING_HISTORY) ?? null
        ),
        authToken: rawToken !== undefined ? rawToken : null,
        hasStoredAuthToken: rawToken !== undefined && rawToken !== null,
        lastSavedAt: map.get(PERSISTENCE_KEYS.LAST_SAVED_AT) ?? null,
      };
    } catch {
      return {
        userPreferences: null,
        user: null,
        travelPlan: null,
        savedPlans: null,
        bookingHistory: null,
        authToken: null,
        hasStoredAuthToken: false,
        lastSavedAt: null,
      };
    }
  }

  private async writeJsonWithTimestamp(key: string, value: unknown): Promise<string> {
    const timestamp = formatSavedTimestamp();
    try {
      await AsyncStorage.multiSet([
        [key, JSON.stringify(value)],
        [PERSISTENCE_KEYS.LAST_SAVED_AT, timestamp],
      ]);
    } catch {
      // Abaikan error storage agar tidak menghentikan interaksi UI
    }
    return timestamp;
  }

  public saveUserPreferences(preferences: UserPreferences): Promise<string> {
    return this.writeJsonWithTimestamp(PERSISTENCE_KEYS.USER_PREFERENCES, preferences);
  }

  public saveUserProfile(user: UserProfile): Promise<string> {
    return this.writeJsonWithTimestamp(PERSISTENCE_KEYS.USER_PROFILE, user);
  }

  public saveTravelPlan(plan: TravelPlanState): Promise<string> {
    return this.writeJsonWithTimestamp(PERSISTENCE_KEYS.TRAVEL_PLAN, plan);
  }

  public saveSavedPlans(plans: SavedPlan[]): Promise<string> {
    return this.writeJsonWithTimestamp(PERSISTENCE_KEYS.SAVED_PLANS, plans);
  }

  public saveBookingHistory(bookings: CompletedBooking[]): Promise<string> {
    return this.writeJsonWithTimestamp(PERSISTENCE_KEYS.BOOKING_HISTORY, bookings);
  }

  public async saveAuthToken(token: string | null): Promise<void> {
    try {
      if (token) {
        await AsyncStorage.setItem(PERSISTENCE_KEYS.AUTH_TOKEN, token);
      } else {
        await AsyncStorage.removeItem(PERSISTENCE_KEYS.AUTH_TOKEN);
      }
    } catch {}
  }

  public async saveAllImportantState(payload: {
    userPreferences: UserPreferences;
    user: UserProfile;
    travelPlan: TravelPlanState;
    savedPlans: SavedPlan[];
    bookingHistory: CompletedBooking[];
  }): Promise<string> {
    const timestamp = formatSavedTimestamp();
    try {
      await AsyncStorage.multiSet([
        [PERSISTENCE_KEYS.USER_PREFERENCES, JSON.stringify(payload.userPreferences)],
        [PERSISTENCE_KEYS.USER_PROFILE, JSON.stringify(payload.user)],
        [PERSISTENCE_KEYS.TRAVEL_PLAN, JSON.stringify(payload.travelPlan)],
        [PERSISTENCE_KEYS.SAVED_PLANS, JSON.stringify(payload.savedPlans)],
        [PERSISTENCE_KEYS.BOOKING_HISTORY, JSON.stringify(payload.bookingHistory)],
        [PERSISTENCE_KEYS.LAST_SAVED_AT, timestamp],
      ]);
    } catch {}
    return timestamp;
  }

  public async clearAllPersistedData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        PERSISTENCE_KEYS.USER_PREFERENCES,
        PERSISTENCE_KEYS.USER_PROFILE,
        PERSISTENCE_KEYS.TRAVEL_PLAN,
        PERSISTENCE_KEYS.SAVED_PLANS,
        PERSISTENCE_KEYS.BOOKING_HISTORY,
        PERSISTENCE_KEYS.LAST_SAVED_AT,
      ]);
    } catch {}
  }
}

export const persistenceService = new PersistenceService();
