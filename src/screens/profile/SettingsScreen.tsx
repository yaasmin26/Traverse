/**
 * ============================================================================
 * [SPRINT 10 - TASK 01, 02 & 03: GLOBAL STATE, PERSISTENCE & APP LIFECYCLE]
 * Halaman Settings yang berbagi Global State (Context API) bersama Home & Profile,
 * menyimpan & memulihkan preferensi/akun lewat AsyncStorage, serta memantau
 * transisi Foreground/Background melalui React Native AppState.
 * ============================================================================
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { AppAssets } from '../../assets';
import { colors } from '../../theme/colors';

export const SettingsScreen: React.FC = () => {
  const {
    goBack,
    navigate,
    user,
    updateUser,
    userPreferences,
    updatePreferences,
    resetPreferences,
    isStorageHydrated,
    lastPersistedAt,
    savePreferencesNow,
    appLifecycleState,
    lastBackgroundAt,
    lastForegroundAt,
    lastBackgroundDurationSec,
    foregroundResumeCount,
    lifecycleEvents,
    lifecycleFeedback,
    clearLifecycleEvents,
  } = useApp();

  const [quickName, setQuickName] = useState(user.name);
  const [quickEmail, setQuickEmail] = useState(user.email);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [prefFeedback, setPrefFeedback] = useState<string | null>(null);

  // Sinkronkan input apabila data pengguna diubah dari Profile atau dipulihkan dari AsyncStorage
  useEffect(() => {
    setQuickName(user.name);
    setQuickEmail(user.email);
  }, [user.name, user.email]);

  const handleSaveAccountFromSettings = async () => {
    const trimmedName = quickName.trim();
    const trimmedEmail = quickEmail.trim();
    if (!trimmedName) {
      Alert.alert('Perhatian', 'Nama pengguna tidak boleh kosong.');
      return;
    }
    updateUser({
      name: trimmedName,
      username: trimmedName,
      email: trimmedEmail || user.email,
    });
    await savePreferencesNow();
    setSaveFeedback('Tersimpan ke AsyncStorage & tersinkron ke Home, Profile, dan Settings.');
    setTimeout(() => setSaveFeedback(null), 3500);
  };

  const handleSavePreferencesToStorage = async () => {
    const ok = await savePreferencesNow();
    if (ok) {
      setPrefFeedback('Preferensi berhasil disimpan ke AsyncStorage. Tutup & buka ulang aplikasi untuk verifikasi.');
      setTimeout(() => setPrefFeedback(null), 4000);
    } else {
      Alert.alert('Gagal Menyimpan', 'Terjadi kendala saat menyimpan preferensi ke AsyncStorage.');
    }
  };

  const formattedBalance =
    userPreferences.preferredCurrency === 'USD'
      ? `$ ${(user.balance / 15500).toFixed(2)}`
      : `Rp ${user.balance.toLocaleString('id-ID')}`;

  return (
    <LinearGradient
      colors={['#faf9d5', '#b9cb9c', '#7f9c5d']}
      style={styles.container}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.topBanner}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={goBack}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={26} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>Settings</Text>
            <Text style={styles.bannerSubtitle}>
              Data akun & preferensi tersinkron lintas halaman
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigate('MainTabs', 'home')}
            style={styles.homeShortcut}
          >
            <Ionicons name="home-outline" size={20} color="#586d42" />
          </TouchableOpacity>
        </View>

        {/* 1. Data Pengguna dari Global State (tersinkron dengan Home & Profile) */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Akun Pengguna</Text>
            <TouchableOpacity
              onPress={() => navigate('MainTabs', 'profile')}
              style={styles.linkPill}
            >
              <Text style={styles.linkPillText}>Buka Profile →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.userRow}>
            <Image
              source={user.avatarUri ? { uri: user.avatarUri } : AppAssets.avatarYaasmin}
              style={styles.avatar}
              resizeMode="cover"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <View style={styles.tierRow}>
                <Text style={styles.tierBadge}>★ {user.tier}</Text>
                <Text style={styles.balanceText}>{formattedBalance}</Text>
              </View>
            </View>
          </View>

          <Text style={styles.inputLabel}>Nama Tampilan</Text>
          <TextInput
            style={styles.input}
            value={quickName}
            onChangeText={setQuickName}
            placeholder="Nama pengguna"
            placeholderTextColor="#94a3b8"
          />

          <Text style={styles.inputLabel}>Email Akun</Text>
          <TextInput
            style={styles.input}
            value={quickEmail}
            onChangeText={setQuickEmail}
            placeholder="Email pengguna"
            keyboardType="email-address"
            placeholderTextColor="#94a3b8"
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSaveAccountFromSettings}
            style={styles.saveBtn}
          >
            <Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />
            <Text style={styles.saveBtnText}>Simpan & Sinkronkan</Text>
          </TouchableOpacity>

          {saveFeedback && (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackText}>{saveFeedback}</Text>
            </View>
          )}
        </View>

        {/* 2. Preferensi Aplikasi (Global State + AsyncStorage Persistence) */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Preferensi Aplikasi</Text>
            <View style={styles.storagePill}>
              <Ionicons
                name={isStorageHydrated ? 'cloud-done-outline' : 'sync-outline'}
                size={13}
                color="#2f4b1f"
              />
              <Text style={styles.storagePillText}>
                {isStorageHydrated
                  ? lastPersistedAt
                    ? `AsyncStorage • ${lastPersistedAt}`
                    : 'AsyncStorage Siap'
                  : 'Memuat...'}
              </Text>
            </View>
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.switchTitle}>Notifikasi Perjalanan & Promo</Text>
              <Text style={styles.switchSub}>
                Terima pengingat e-ticket dan penawaran wisata
              </Text>
            </View>
            <Switch
              value={userPreferences.notificationsEnabled}
              onValueChange={(val) =>
                updatePreferences({ notificationsEnabled: val })
              }
              trackColor={{ false: '#cbd5e1', true: '#7f9c5d' }}
              thumbColor={userPreferences.notificationsEnabled ? '#3b5228' : '#f8fafc'}
            />
          </View>

          <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.switchTitle}>Deteksi Lokasi GPS Otomatis</Text>
              <Text style={styles.switchSub}>
                Gunakan lokasi saat ini untuk rute dan destinasi terdekat
              </Text>
            </View>
            <Switch
              value={userPreferences.locationTrackingEnabled}
              onValueChange={(val) =>
                updatePreferences({ locationTrackingEnabled: val })
              }
              trackColor={{ false: '#cbd5e1', true: '#7f9c5d' }}
              thumbColor={
                userPreferences.locationTrackingEnabled ? '#3b5228' : '#f8fafc'
              }
            />
          </View>

          <Text style={styles.inputLabel}>Bahasa Aplikasi</Text>
          <View style={styles.segmentRow}>
            {(
              [
                { key: 'id', label: 'Bahasa Indonesia' },
                { key: 'en', label: 'English' },
              ] as const
            ).map((lang) => {
              const active = userPreferences.preferredLanguage === lang.key;
              return (
                <TouchableOpacity
                  key={lang.key}
                  onPress={() => updatePreferences({ preferredLanguage: lang.key })}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}
                  >
                    {lang.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>Mata Uang Tampilan</Text>
          <View style={styles.segmentRow}>
            {(
              [
                { key: 'IDR', label: 'IDR (Rupiah)' },
                { key: 'USD', label: 'USD (Dollar)' },
              ] as const
            ).map((curr) => {
              const active = userPreferences.preferredCurrency === curr.key;
              return (
                <TouchableOpacity
                  key={curr.key}
                  onPress={() => updatePreferences({ preferredCurrency: curr.key })}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}
                  >
                    {curr.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSavePreferencesToStorage}
            style={[styles.saveBtn, { marginTop: 12 }]}
          >
            <Ionicons name="save-outline" size={18} color="#ffffff" />
            <Text style={styles.saveBtnText}>Simpan Preferensi (AsyncStorage)</Text>
          </TouchableOpacity>

          {prefFeedback && (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackText}>{prefFeedback}</Text>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={resetPreferences}
            style={styles.resetPrefBtn}
          >
            <Text style={styles.resetPrefText}>Kembalikan Preferensi Default</Text>
          </TouchableOpacity>
        </View>

        {/* 3. Status App Lifecycle (Task 03 - React Native AppState) */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Lifecycle Aplikasi (AppState)</Text>
            <View
              style={[
                styles.lifecycleBadge,
                appLifecycleState === 'active'
                  ? styles.lifecycleBadgeActive
                  : styles.lifecycleBadgeBg,
              ]}
            >
              <Ionicons
                name={
                  appLifecycleState === 'active'
                    ? 'radio-button-on'
                    : 'pause-circle-outline'
                }
                size={12}
                color={appLifecycleState === 'active' ? '#1f4d27' : '#9a4d09'}
              />
              <Text
                style={[
                  styles.lifecycleBadgeText,
                  appLifecycleState !== 'active' && { color: '#9a4d09' },
                ]}
              >
                {appLifecycleState === 'active'
                  ? 'ACTIVE (Foreground)'
                  : appLifecycleState.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.lifecycleGrid}>
            <View style={styles.lifecycleStatBox}>
              <Text style={styles.lifecycleStatLabel}>Kembali ke Foreground</Text>
              <Text style={styles.lifecycleStatValue}>{foregroundResumeCount}x</Text>
            </View>
            <View style={styles.lifecycleStatBox}>
              <Text style={styles.lifecycleStatLabel}>Durasi Background</Text>
              <Text style={styles.lifecycleStatValue}>
                {lastBackgroundDurationSec !== null
                  ? `${lastBackgroundDurationSec} detik`
                  : '-'}
              </Text>
            </View>
            <View style={styles.lifecycleStatBox}>
              <Text style={styles.lifecycleStatLabel}>Terakhir Background</Text>
              <Text style={styles.lifecycleStatValue}>
                {lastBackgroundAt || 'Belum ada'}
              </Text>
            </View>
            <View style={styles.lifecycleStatBox}>
              <Text style={styles.lifecycleStatLabel}>Terakhir Aktif</Text>
              <Text style={styles.lifecycleStatValue}>
                {lastForegroundAt || 'Belum ada'}
              </Text>
            </View>
          </View>

          {lifecycleFeedback && (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackText}>{lifecycleFeedback}</Text>
            </View>
          )}

          <View style={styles.lifecycleHintBox}>
            <Ionicons name="information-circle-outline" size={16} color="#4e603c" />
            <Text style={styles.lifecycleHintText}>
              Uji: Pindah ke aplikasi lain atau tab browser lain, lalu kembali ke Traverse. Data akun, preferensi, & UI otomatis tersimpan saat background dan tetap konsisten saat kembali aktif.
            </Text>
          </View>

          <Text style={styles.inputLabel}>Riwayat Transisi AppState</Text>
          {lifecycleEvents.length === 0 ? (
            <Text style={styles.lifecycleEmptyText}>
              Belum ada perpindahan foreground/background pada sesi ini.
            </Text>
          ) : (
            <View style={styles.lifecycleLogList}>
              {lifecycleEvents.slice(0, 5).map((ev) => (
                <View key={ev.id} style={styles.lifecycleLogItem}>
                  <View style={styles.lifecycleLogHeader}>
                    <Text style={styles.lifecycleLogTransition}>
                      {ev.fromState} → {ev.toState}
                    </Text>
                    <Text style={styles.lifecycleLogTime}>{ev.timestamp}</Text>
                  </View>
                  <Text style={styles.lifecycleLogAction}>{ev.actionTaken}</Text>
                </View>
              ))}
            </View>
          )}

          {lifecycleEvents.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={clearLifecycleEvents}
              style={styles.resetPrefBtn}
            >
              <Text style={styles.resetPrefText}>Bersihkan Log Lifecycle</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 50 }} />
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 46,
  },
  topBanner: {
    backgroundColor: '#566e43',
    borderRadius: 24,
    paddingVertical: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  bannerSubtitle: {
    fontSize: 11.5,
    color: '#e6f3d8',
    marginTop: 2,
  },
  homeShortcut: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#fbfce8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fbfce8',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  linkPill: {
    backgroundColor: '#e6f3d8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  linkPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3d5a27',
  },
  storagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e6f3d8',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  storagePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#2f4b1f',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dce6ca',
    marginBottom: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  userEmail: {
    fontSize: 12,
    color: '#5a6b48',
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  tierBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3b5228',
  },
  balanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#586d42',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4e603c',
    marginBottom: 5,
    marginTop: 6,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d7e2c5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: colors.primaryDark,
    marginBottom: 6,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 6,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  feedbackBox: {
    marginTop: 8,
    backgroundColor: '#e6f3d8',
    borderRadius: 10,
    padding: 9,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#283818',
    textAlign: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2e4',
    gap: 10,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  switchSub: {
    fontSize: 11.5,
    color: '#5a6b48',
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  segmentBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#586d42',
    borderColor: '#586d42',
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  segmentTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  resetPrefBtn: {
    marginTop: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  resetPrefText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#b85d19',
  },
  lifecycleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  lifecycleBadgeActive: {
    backgroundColor: '#dff4e2',
  },
  lifecycleBadgeBg: {
    backgroundColor: '#fdebd3',
  },
  lifecycleBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1f4d27',
  },
  lifecycleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  lifecycleStatBox: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#dce6ca',
  },
  lifecycleStatLabel: {
    fontSize: 10.5,
    color: '#5a6b48',
    fontWeight: '600',
  },
  lifecycleStatValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 2,
  },
  lifecycleHintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#eef5e2',
    borderRadius: 10,
    padding: 9,
    marginTop: 8,
    marginBottom: 6,
  },
  lifecycleHintText: {
    flex: 1,
    fontSize: 11.5,
    color: '#3d4d29',
    lineHeight: 16,
  },
  lifecycleEmptyText: {
    fontSize: 12,
    color: '#6b7a59',
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  lifecycleLogList: {
    gap: 6,
    marginTop: 4,
  },
  lifecycleLogItem: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: '#e2ead4',
  },
  lifecycleLogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  lifecycleLogTransition: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3b5228',
  },
  lifecycleLogTime: {
    fontSize: 11,
    color: '#6b7a59',
    fontWeight: '600',
  },
  lifecycleLogAction: {
    fontSize: 11.5,
    color: '#4e603c',
  },
});
