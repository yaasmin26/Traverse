/**
 * ============================================================================
 * [CROSS-PLATFORM CAMERA & GALLERY PICKER MODAL]
 * Mendukung Kamera & Galeri di Android/iOS (expo-image-picker) serta
 * Live Camera Viewfinder (getUserMedia) + File Picker di Web Browser.
 * Menyediakan CameraPickerContent (inline) agar aman dipakai di dalam Modal lain.
 * ============================================================================
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cameraService } from '../services/cameraService';

interface CameraPickerContentProps {
  active: boolean;
  title?: string;
  onClose: () => void;
  onImageSelected: (uri: string) => void;
}

export const CameraPickerContent: React.FC<CameraPickerContentProps> = ({
  active,
  title = 'Ambil atau Pilih Foto',
  onClose,
  onImageSelected,
}) => {
  const [webCameraActive, setWebCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopWebStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!active) {
      stopWebStream();
      setWebCameraActive(false);
      setCapturedPreview(null);
      setCameraError(null);
      setIsBusy(false);
    }
    return () => {
      stopWebStream();
    };
  }, [active]);

  const startWebCamera = async (mode: 'user' | 'environment' = facingMode) => {
    if (Platform.OS !== 'web') return;
    setCameraError(null);
    setCapturedPreview(null);
    stopWebStream();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        'Browser tidak mendukung akses kamera langsung (atau butuh HTTPS/localhost). Gunakan tombol Pilih dari Galeri di bawah.'
      );
      setWebCameraActive(true);
      return;
    }

    setWebCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Izin kamera ditolak di browser. Izinkan kamera di ikon gembok address bar, atau pilih foto dari Galeri.'
          : 'Kamera tidak terdeteksi di perangkat ini. Silakan pilih foto dari Galeri.'
      );
    }
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    startWebCamera(next);
  };

  const handleCaptureWebPhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 640;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedPreview(dataUrl);
      stopWebStream();
    }
  };

  const handleConfirmWebPhoto = () => {
    if (capturedPreview) {
      onImageSelected(capturedPreview);
      onClose();
    }
  };

  const handleOpenCamera = async () => {
    if (Platform.OS === 'web') {
      await startWebCamera();
      return;
    }

    setIsBusy(true);
    try {
      const res = await cameraService.takePhoto();
      if (!res.cancelled && res.uri) {
        onImageSelected(res.uri);
        onClose();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenGallery = async () => {
    setIsBusy(true);
    try {
      const res = await cameraService.pickFromGallery();
      if (!res.cancelled && res.uri) {
        onImageSelected(res.uri);
        onClose();
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <TouchableOpacity
          onPress={() => {
            stopWebStream();
            onClose();
          }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={22} color="#4e603c" />
        </TouchableOpacity>
      </View>

      {webCameraActive && Platform.OS === 'web' ? (
        <View style={styles.webCameraBox}>
          {capturedPreview ? (
            <>
              <Image
                source={{ uri: capturedPreview }}
                style={styles.previewImage}
                resizeMode="cover"
              />
              <View style={styles.webActionRow}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => startWebCamera(facingMode)}
                >
                  <Ionicons name="refresh" size={16} color="#586d42" />
                  <Text style={styles.secondaryBtnText}>Foto Ulang</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleConfirmWebPhoto}
                >
                  <Ionicons name="checkmark" size={17} color="#ffffff" />
                  <Text style={styles.primaryBtnText}>Gunakan Foto</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : cameraError ? (
            <View style={styles.errorBox}>
              <Ionicons name="videocam-off-outline" size={34} color="#b85d19" />
              <Text style={styles.errorText}>{cameraError}</Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleOpenGallery}
              >
                <Ionicons name="images-outline" size={17} color="#ffffff" />
                <Text style={styles.primaryBtnText}>Pilih dari Galeri</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.videoFrame}>
                <video
                  ref={videoRef as any}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: 240,
                    objectFit: 'cover',
                    borderRadius: 14,
                    backgroundColor: '#111',
                  }}
                />
              </View>
              <View style={styles.webActionRow}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={handleFlipCamera}
                >
                  <Ionicons name="camera-reverse-outline" size={18} color="#586d42" />
                  <Text style={styles.secondaryBtnText}>Putar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.shutterBtn}
                  onPress={handleCaptureWebPhoto}
                >
                  <Ionicons name="camera" size={22} color="#ffffff" />
                  <Text style={styles.primaryBtnText}>Ambil Foto</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={styles.optionsList}>
          <Text style={styles.subtitle}>
            Pilih sumber foto untuk profil atau rencana perjalanan Anda:
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenCamera}
            disabled={isBusy}
            style={styles.optionCard}
          >
            <View style={[styles.optionIcon, { backgroundColor: '#e6f3d8' }]}>
              <Ionicons name="camera" size={22} color="#3d5a27" />
            </View>
            <View style={styles.optionTextWrap}>
              <Text style={styles.optionTitle}>Buka Kamera</Text>
              <Text style={styles.optionDesc}>
                Ambil foto langsung menggunakan kamera perangkat
              </Text>
            </View>
            {isBusy ? (
              <ActivityIndicator size="small" color="#586d42" />
            ) : (
              <Ionicons name="chevron-forward" size={18} color="#586d42" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenGallery}
            disabled={isBusy}
            style={styles.optionCard}
          >
            <View style={[styles.optionIcon, { backgroundColor: '#dbeafe' }]}>
              <Ionicons name="images" size={22} color="#1d4ed8" />
            </View>
            <View style={styles.optionTextWrap}>
              <Text style={styles.optionTitle}>Pilih dari Galeri</Text>
              <Text style={styles.optionDesc}>
                Ambil gambar yang sudah tersimpan di perangkat
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#586d42" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

interface CameraPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onImageSelected: (uri: string) => void;
  title?: string;
}

export const CameraPickerModal: React.FC<CameraPickerModalProps> = ({
  visible,
  onClose,
  onImageSelected,
  title = 'Ambil atau Pilih Foto',
}) => {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <CameraPickerContent
            active={visible}
            title={title}
            onClose={onClose}
            onImageSelected={onImageSelected}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fbfce8',
    borderRadius: 22,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#283818',
  },
  closeBtn: {
    padding: 4,
  },
  subtitle: {
    fontSize: 12.5,
    color: '#5a6b48',
    marginBottom: 12,
    lineHeight: 17,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dce6ca',
    gap: 12,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#283818',
  },
  optionDesc: {
    fontSize: 11.5,
    color: '#657754',
    marginTop: 2,
  },
  webCameraBox: {
    gap: 12,
  },
  videoFrame: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  previewImage: {
    width: '100%',
    height: 240,
    borderRadius: 14,
  },
  webActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 11,
  },
  secondaryBtnText: {
    color: '#586d42',
    fontWeight: '700',
    fontSize: 13,
  },
  primaryBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  shutterBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#3b5228',
    borderRadius: 12,
    paddingVertical: 11,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  errorBox: {
    backgroundColor: '#fff7ed',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  errorText: {
    fontSize: 12.5,
    color: '#9a3412',
    textAlign: 'center',
    lineHeight: 18,
  },
});
