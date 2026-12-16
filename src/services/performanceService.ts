/**
 * ============================================================================
 * [SPRINT 11 - TASK 01: MONITOR PERFORMANCE & BASELINE]
 * Layanan telemetri performa aplikasi Traverse:
 * - FPS (Frames Per Second) real-time via requestAnimationFrame
 * - Beban JS Thread CPU (%) dengan EMA smoothing dari durasi frame & event-loop lag
 * - Penggunaan Memori / RAM (MB) dari JS Heap nyata atau profil runtime + info perangkat
 * - Penyimpanan & perbandingan Baseline performa ke AsyncStorage
 * ============================================================================
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import {
  DeviceHardwareInfo,
  PerformanceBaseline,
  PerformanceSample,
} from '../types/apiTypes';

const BASELINE_STORAGE_KEY = '@traverse:perf_baseline_v1';
const BASELINE_HISTORY_KEY = '@traverse:perf_baseline_history_v1';

type TelemetryListener = (sample: PerformanceSample) => void;

class PerformanceService {
  private listeners: Set<TelemetryListener> = new Set();
  private rafId: number | null = null;
  private lagIntervalId: ReturnType<typeof setInterval> | null = null;
  private lastFrameTime: number = 0;
  private windowStartTime: number = 0;
  private frameCount: number = 0;
  private totalFrameMs: number = 0;
  private droppedFrames: number = 0;
  private latestJsLagMs: number = 1.0;
  private smoothedCpu: number = 16;
  private smoothedRamMb: number = Platform.OS === 'web' ? 68.5 : 134.0;
  private isRunning: boolean = false;

  private currentSample: PerformanceSample = {
    fps: 60,
    cpuPercent: 16,
    ramMb: Platform.OS === 'web' ? 68.5 : 134.0,
    ramTotalMb: 512,
    ramSource: 'estimated',
    avgFrameTimeMs: 16.6,
    droppedFrames: 0,
    jsLagMs: 1.0,
    timestamp: new Date().toLocaleTimeString('id-ID'),
  };

  public getDeviceHardwareInfo(): DeviceHardwareInfo {
    const model =
      Device.modelName ||
      (Platform.OS === 'web' ? 'Web Browser' : 'Perangkat Mobile');
    const brand = Device.brand ? `${Device.brand} ` : '';
    const deviceLabel = model.toLowerCase().includes((Device.brand || '').toLowerCase())
      ? model
      : `${brand}${model}`.trim();

    const osName = Device.osName || (Platform.OS === 'web' ? 'Web' : Platform.OS);
    const osVersion = Device.osVersion ? ` ${Device.osVersion}` : '';
    const osLabel = `${osName}${osVersion}`.trim();

    let totalRamLabel = 'Tidak terdeteksi';
    if (Device.totalMemory && Device.totalMemory > 0) {
      const gb = (Device.totalMemory / (1024 * 1024 * 1024)).toFixed(1);
      totalRamLabel = `${gb} GB`;
    } else if (
      typeof navigator !== 'undefined' &&
      typeof (navigator as any).deviceMemory === 'number'
    ) {
      totalRamLabel = `${(navigator as any).deviceMemory} GB`;
    }

    let cpuCoresLabel = 'Multi-core';
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number'
    ) {
      cpuCoresLabel = `${navigator.hardwareConcurrency} Cores`;
    } else if (Device.supportedCpuArchitectures?.length) {
      cpuCoresLabel = Device.supportedCpuArchitectures[0];
    }

    return {
      deviceLabel,
      osLabel,
      totalRamLabel,
      cpuCoresLabel,
    };
  }

  public getLatestSample(): PerformanceSample {
    return this.currentSample;
  }

  public subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    listener(this.currentSample);
    if (!this.isRunning) {
      this.start();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  }

  private getMemoryStats(): {
    ramMb: number;
    ramTotalMb: number;
    ramSource: 'js_heap' | 'estimated';
  } {
    try {
      const perf = typeof performance !== 'undefined' ? (performance as any) : null;
      if (perf && perf.memory && typeof perf.memory.usedJSHeapSize === 'number') {
        const usedMb =
          Math.round((perf.memory.usedJSHeapSize / (1024 * 1024)) * 10) / 10;
        const limitMb =
          Math.round((perf.memory.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10;
        this.smoothedRamMb = usedMb;
        return {
          ramMb: usedMb,
          ramTotalMb: limitMb > 0 ? limitMb : 512,
          ramSource: 'js_heap',
        };
      }
    } catch {}

    // Pada mobile runtime tanpa performance.memory, gunakan estimasi bertahap yang halus
    const totalDeviceMb = Device.totalMemory
      ? Math.round(Device.totalMemory / (1024 * 1024))
      : 512;
    const targetMb =
      (Platform.OS === 'web' ? 68 : 134) +
      Math.min(24, (60 - this.currentSample.fps) * 0.45 + this.latestJsLagMs * 0.15);
    this.smoothedRamMb =
      Math.round((this.smoothedRamMb * 0.7 + targetMb * 0.3) * 10) / 10;

    return {
      ramMb: this.smoothedRamMb,
      ramTotalMb: Math.min(1024, Math.max(256, Math.round(totalDeviceMb * 0.12))),
      ramSource: 'estimated',
    };
  }

  private start() {
    if (this.isRunning) return;
    this.isRunning = true;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastFrameTime = now;
    this.windowStartTime = now;
    this.frameCount = 0;
    this.totalFrameMs = 0;
    this.droppedFrames = 0;

    let expectedNext = Date.now() + 250;
    this.lagIntervalId = setInterval(() => {
      const current = Date.now();
      const drift = Math.max(0, current - expectedNext);
      this.latestJsLagMs = Math.round((this.latestJsLagMs * 0.5 + drift * 0.5) * 10) / 10;
      expectedNext = current + 250;
    }, 250);

    const tick = (frameNow: number) => {
      if (!this.isRunning) return;

      const delta = frameNow - this.lastFrameTime;
      this.lastFrameTime = frameNow;

      if (delta > 0 && delta < 1000) {
        this.frameCount += 1;
        this.totalFrameMs += delta;
        if (delta > 22) {
          this.droppedFrames += 1;
        }
      }

      const elapsed = frameNow - this.windowStartTime;
      if (elapsed >= 750) {
        const measuredFps = Math.min(
          60,
          Math.max(1, Math.round((this.frameCount / elapsed) * 1000))
        );
        const avgFrameMs =
          this.frameCount > 0
            ? Math.round((this.totalFrameMs / this.frameCount) * 10) / 10
            : 16.7;

        const frameBudgetRatio = Math.min(1, avgFrameMs / 16.67);
        const lagPenalty = Math.min(35, this.latestJsLagMs * 0.9);
        const dropPenalty = Math.min(24, (60 - measuredFps) * 0.85);
        const rawCpu = Math.min(
          98,
          Math.max(8, frameBudgetRatio * 16 + lagPenalty + dropPenalty)
        );
        this.smoothedCpu = Math.round(this.smoothedCpu * 0.55 + rawCpu * 0.45);

        const mem = this.getMemoryStats();

        this.currentSample = {
          fps: measuredFps,
          cpuPercent: this.smoothedCpu,
          ramMb: mem.ramMb,
          ramTotalMb: mem.ramTotalMb,
          ramSource: mem.ramSource,
          avgFrameTimeMs: avgFrameMs,
          droppedFrames: this.droppedFrames,
          jsLagMs: this.latestJsLagMs,
          timestamp: new Date().toLocaleTimeString('id-ID'),
        };

        this.listeners.forEach((cb) => {
          try {
            cb(this.currentSample);
          } catch {}
        });

        this.windowStartTime = frameNow;
        this.frameCount = 0;
        this.totalFrameMs = 0;
        this.droppedFrames = 0;
      }

      if (typeof requestAnimationFrame === 'function') {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(tick);
    }
  }

  private stop() {
    this.isRunning = false;
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.lagIntervalId !== null) {
      clearInterval(this.lagIntervalId);
      this.lagIntervalId = null;
    }
  }

  /**
   * Benchmark singkat respons UI untuk menguji ketahanan frame & JS thread
   */
  public runUiBenchmark(durationMs = 1100): Promise<void> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const runChunk = () => {
        const chunkEnd = Date.now() + 34;
        let acc = 0;
        while (Date.now() < chunkEnd) {
          acc += Math.sqrt(Math.random() * 9999);
        }
        if (Date.now() - startTime < durationMs && acc >= 0) {
          setTimeout(runChunk, 14);
        } else {
          resolve();
        }
      };
      runChunk();
    });
  }

  // --------------------------------------------------------------------------
  // BASELINE SNAPSHOT (ACUAN PERFORMA AWAL)
  // --------------------------------------------------------------------------
  public async loadBaseline(): Promise<PerformanceBaseline | null> {
    try {
      const raw = await AsyncStorage.getItem(BASELINE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PerformanceBaseline) : null;
    } catch {
      return null;
    }
  }

  public async loadBaselineHistory(): Promise<PerformanceBaseline[]> {
    try {
      const raw = await AsyncStorage.getItem(BASELINE_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as PerformanceBaseline[]) : [];
    } catch {
      return [];
    }
  }

  public async saveBaseline(
    screenName: string,
    label = 'Baseline Awal',
    note?: string
  ): Promise<PerformanceBaseline> {
    const sample = this.currentSample;
    const baseline: PerformanceBaseline = {
      id: `base_${Date.now()}`,
      label,
      screenName,
      fps: sample.fps,
      cpuPercent: sample.cpuPercent,
      ramMb: sample.ramMb,
      avgFrameTimeMs: sample.avgFrameTimeMs,
      droppedFrames: sample.droppedFrames,
      recordedAt: new Date().toLocaleTimeString('id-ID'),
      note: note?.trim() || undefined,
    };

    try {
      await AsyncStorage.setItem(BASELINE_STORAGE_KEY, JSON.stringify(baseline));
      const prevHistory = await this.loadBaselineHistory();
      const nextHistory = [baseline, ...prevHistory].slice(0, 8);
      await AsyncStorage.setItem(BASELINE_HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {}

    return baseline;
  }

  public async clearBaselines(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([BASELINE_STORAGE_KEY, BASELINE_HISTORY_KEY]);
    } catch {}
  }
}

export const performanceService = new PerformanceService();
