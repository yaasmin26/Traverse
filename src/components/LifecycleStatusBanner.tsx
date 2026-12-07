/**
 * ============================================================================
 * [SPRINT 10 - TASK 03: LIFECYCLE STATUS BANNER]
 * Menampilkan respons visual singkat ketika aplikasi kembali ke foreground
 * setelah berpindah dari background/aplikasi lain, sekaligus memastikan
 * pengguna melihat bahwa state penting tetap konsisten.
 * ============================================================================
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface LifecycleStatusBannerProps {
  message: string | null;
  onPress?: () => void;
  onDismiss: () => void;
}

export const LifecycleStatusBanner: React.FC<LifecycleStatusBannerProps> = ({
  message,
  onPress,
  onDismiss,
}) => {
  if (!message) return null;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        style={styles.banner}
      >
        <View style={styles.iconBadge}>
          <Ionicons name="sync-circle" size={20} color="#ffffff" />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>APP LIFECYCLE • FOREGROUND</Text>
          <Text style={styles.message} numberOfLines={2}>
            {message}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={16} color="#d9e6c3" />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 92,
    left: 14,
    right: 14,
    zIndex: 9998,
  },
  banner: {
    backgroundColor: '#2f4520',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#98b473',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 8,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#586d42',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d9e6c3',
    letterSpacing: 0.4,
    marginBottom: 1,
  },
  message: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeBtn: {
    padding: 4,
    marginLeft: 6,
  },
});
