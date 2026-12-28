import {
  type AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type SoundKey = 'select' | 'found' | 'hint' | 'wrong' | 'win' | 'timeout';

const SOUND_SOURCES: Record<SoundKey, number> = {
  select: require('../../assets/sounds/select.wav'),
  found: require('../../assets/sounds/found.wav'),
  hint: require('../../assets/sounds/hint.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  win: require('../../assets/sounds/win.wav'),
  timeout: require('../../assets/sounds/timeout.wav'),
};

class FeedbackService {
  private players: Partial<Record<SoundKey, AudioPlayer>> = {};
  private initialized = false;
  private soundEnabled = true;
  private hapticsEnabled = true;

  configure(options: { soundEnabled: boolean; hapticsEnabled: boolean }) {
    this.soundEnabled = options.soundEnabled;
    this.hapticsEnabled = options.hapticsEnabled;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
      });
    } catch {
      // Ignore if platform rejects audio mode setup (e.g. restricted web context)
    }

    (Object.keys(SOUND_SOURCES) as SoundKey[]).forEach((key) => {
      try {
        const player = createAudioPlayer(SOUND_SOURCES[key]);
        player.volume = key === 'select' ? 0.35 : 0.72;
        this.players[key] = player;
      } catch {
        // Fallback gracefully without audio
      }
    });
  }

  playSound(key: SoundKey) {
    if (!this.soundEnabled) return;
    const player = this.players[key];
    if (!player) return;
    try {
      player.seekTo(0).catch(() => {});
      player.play();
    } catch {
      // Non-fatal: e.g. autoplay policy on web before first gesture
    }
  }

  haptic(kind: 'selection' | 'light' | 'success' | 'warning' | 'error') {
    if (!this.hapticsEnabled || Platform.OS === 'web') return;
    try {
      switch (kind) {
        case 'selection':
          Haptics.selectionAsync().catch(() => {});
          break;
        case 'light':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          break;
        case 'success':
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
          break;
        case 'warning':
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Warning
          ).catch(() => {});
          break;
        case 'error':
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error
          ).catch(() => {});
          break;
      }
    } catch {
      // Non-fatal
    }
  }

  onCellStep() {
    this.playSound('select');
    this.haptic('selection');
  }

  onWordFound() {
    this.playSound('found');
    this.haptic('success');
  }

  onWrongSelection() {
    this.playSound('wrong');
    this.haptic('error');
  }

  onHint() {
    this.playSound('hint');
    this.haptic('warning');
  }

  onWin() {
    this.playSound('win');
    this.haptic('success');
  }

  onTimeout() {
    this.playSound('timeout');
    this.haptic('warning');
  }

  onButtonTap() {
    this.haptic('light');
  }

  dispose() {
    Object.values(this.players).forEach((player) => {
      try {
        player?.remove();
      } catch {
        // Ignore
      }
    });
    this.players = {};
    this.initialized = false;
  }
}

export const feedback = new FeedbackService();
