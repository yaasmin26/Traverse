import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated, Platform, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { AppProvider, useApp } from './src/context/AppContext';
import { WebContainer } from './src/components/WebContainer';
import { BottomTabBar } from './src/components/BottomTabBar';
import { InAppNotificationBanner } from './src/components/InAppNotificationBanner';
import { LifecycleStatusBanner } from './src/components/LifecycleStatusBanner';
import { notificationService } from './src/services/notificationService';

// Auth Screens (Modul 1: Splash, Login, Create Account, Forgot Password)
import { SplashScreen } from './src/screens/auth/SplashScreen';
import { LoginLandingScreen } from './src/screens/auth/LoginLandingScreen';
import { SignInScreen } from './src/screens/auth/SignInScreen';
import { CreateAccountScreen } from './src/screens/auth/CreateAccountScreen';
import { ForgotPasswordScreen } from './src/screens/auth/ForgotPasswordScreen';
import { VerifyNumberScreen } from './src/screens/auth/VerifyNumberScreen';
import { ProfileSetupScreen } from './src/screens/profile-setup/ProfileSetupScreen';

// Main Tab Screens
import { HomeScreen } from './src/screens/tabs/HomeScreen';
import { TravelPlanScreen } from './src/screens/tabs/TravelPlanScreen';
import { TicketScreen } from './src/screens/tabs/TicketScreen';
import { PromotionScreen } from './src/screens/tabs/PromotionScreen';
import { ProfileScreen } from './src/screens/tabs/ProfileScreen';

// Booking & Profile Subscreens
import { TicketPlacesScreen } from './src/screens/booking/TicketPlacesScreen';
import { TicketBookingListScreen } from './src/screens/booking/TicketBookingListScreen';
import { TicketBookingDetailScreen } from './src/screens/booking/TicketBookingDetailScreen';
import { TicketAddonsScreen } from './src/screens/booking/TicketAddonsScreen';
import { PaymentReceiptScreen } from './src/screens/booking/PaymentReceiptScreen';
import { QRISPaymentScreen } from './src/screens/booking/QRISPaymentScreen';
import { PaymentSuccessScreen } from './src/screens/booking/PaymentSuccessScreen';
import { TravelRecapScreen } from './src/screens/profile/TravelRecapScreen';
import { NotificationDetailScreen } from './src/screens/profile/NotificationDetailScreen';
import { ExploreMapScreen } from './src/screens/profile/ExploreMapScreen';
import { SettingsScreen } from './src/screens/profile/SettingsScreen';

/**
 * ============================================================================
 * [TUGAS ORANG 1: ROOT NAVIGATOR DENGAN PROTECT SESSION]
 * Melindungi rute aplikasi dan memvalidasi token otentikasi sebelum akses tab
 * ============================================================================
 */
const RootNavigator: React.FC = () => {
  const {
    currentScreen,
    currentTab,
    authToken,
    navigate,
    registerPushNotifications,
    recordIncomingNotification,
    handleNotificationResponsePayload,
    activeBannerNotification,
    dismissBannerNotification,
    lifecycleFeedback,
    dismissLifecycleFeedback,
  } = useApp();
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const prevScreen = useRef(currentScreen);
  const appStateRef = useRef(AppState.currentState);
  const handledColdStartId = useRef<string | null>(null);

  // [WEEK 11: TASK 01, 02 & 03 - REGISTRASI DEVICE & LISTENER PUSH NOTIFICATION]
  useEffect(() => {
    registerPushNotifications().catch(() => {});

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      appStateRef.current = nextState;
    });

    // Listener untuk notifikasi in-app (Web / Simulator)
    const unsubInApp = notificationService.addInAppListener((record) => {
      recordIncomingNotification(
        record.title,
        record.body,
        record.data,
        record.appState || 'foreground',
        record.provider
      );
    });

    if (Platform.OS === 'web') {
      return () => {
        appStateSub.remove();
        unsubInApp();
      };
    }

    // Task 02: Listener saat notifikasi diterima ketika aplikasi sedang berjalan (Foreground)
    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      recordIncomingNotification(
        title || 'Notifikasi Traverse',
        body || '',
        data,
        'foreground',
        'expo_notifications'
      );
    });

    // Task 03: Listener saat pengguna menekan notifikasi (Foreground / Background)
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const { title, body, data } = response.notification.request.content;
      const detectedState =
        appStateRef.current === 'active' ? 'foreground' : 'background';
      handleNotificationResponsePayload(
        data,
        detectedState,
        title || undefined,
        body || undefined
      );
    });

    // Task 03: Tangani kondisi Killed / Cold Start saat aplikasi dibuka dari ketukan notifikasi
    const lastResponse = Notifications.getLastNotificationResponse();
    if (
      lastResponse &&
      lastResponse.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      const notifId = lastResponse.notification.request.identifier;
      if (handledColdStartId.current !== notifId) {
        handledColdStartId.current = notifId;
        const { title, body, data } = lastResponse.notification.request.content;
        handleNotificationResponsePayload(
          data,
          'killed',
          title || undefined,
          body || undefined
        );
        Notifications.clearLastNotificationResponse();
      }
    }

    return () => {
      appStateSub.remove();
      unsubInApp();
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  useEffect(() => {
    if (prevScreen.current !== currentScreen) {
      prevScreen.current = currentScreen;
      screenFadeAnim.setValue(0.25);
      Animated.timing(screenFadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }).start();
    }
  }, [currentScreen]);

  const renderTabContent = () => {
    switch (currentTab) {
      case 'home':
        return <HomeScreen />;
      case 'calendar':
        return <TravelPlanScreen />;
      case 'ticket':
        return <TicketScreen />;
      case 'promo':
        return <PromotionScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'Splash':
        return <SplashScreen />;
      case 'LoginLanding':
        return <LoginLandingScreen />;
      case 'SignIn':
        return <SignInScreen />;
      case 'CreateAccount':
        return <CreateAccountScreen />;
      case 'ForgotPassword':
        return <ForgotPasswordScreen />;
      case 'VerifyNumber':
        return <VerifyNumberScreen />;
      case 'ProfileSetup':
        return <ProfileSetupScreen />;
      case 'TicketPlaces':
        return <TicketPlacesScreen />;
      case 'TicketBookingList':
        return <TicketBookingListScreen />;
      case 'TicketBookingDetail':
        return <TicketBookingDetailScreen />;
      case 'TicketAddons':
        return <TicketAddonsScreen />;
      case 'PaymentReceipt':
        return <PaymentReceiptScreen />;
      case 'QRISPayment':
        return <QRISPaymentScreen />;
      case 'PaymentSuccess':
        return <PaymentSuccessScreen />;
      case 'TravelRecap':
        return <TravelRecapScreen />;
      case 'NotificationDetail':
        return <NotificationDetailScreen />;
      case 'ExploreMap':
        return <ExploreMapScreen />;
      case 'Settings':
        return <SettingsScreen />;
      case 'MainTabs':
      default:
        return renderTabContent();
    }
  };

  const showBottomBar = currentScreen === 'MainTabs';

  return (
    <View style={styles.appContainer}>
      <StatusBar style="dark" />
      <InAppNotificationBanner
        notification={activeBannerNotification}
        onPress={(notif) =>
          handleNotificationResponsePayload(
            notif.data,
            'foreground',
            notif.title,
            notif.body
          )
        }
        onDismiss={dismissBannerNotification}
      />
      <Animated.View style={[styles.screenContainer, { opacity: screenFadeAnim }]}>
        {renderScreen()}
      </Animated.View>

      <LifecycleStatusBanner
        message={
          currentScreen !== 'Splash' &&
          currentScreen !== 'Settings' &&
          !activeBannerNotification
            ? lifecycleFeedback
            : null
        }
        onPress={() => {
          dismissLifecycleFeedback();
          if (authToken) {
            navigate('Settings');
          }
        }}
        onDismiss={dismissLifecycleFeedback}
      />

      {showBottomBar && <BottomTabBar />}
    </View>
  );
};

export default function App() {
  return (
    <AppProvider>
      <WebContainer>
        <RootNavigator />
      </WebContainer>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    position: 'relative',
  },
  screenContainer: {
    flex: 1,
  },
});
