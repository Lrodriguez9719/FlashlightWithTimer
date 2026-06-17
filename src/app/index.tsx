import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useState, useEffect } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type AppState = 'idle' | 'on' | 'cooldown';

const DEFAULT_ON_DURATION = 30;
const DEFAULT_COOLDOWN = 10;

export default function FlashlightScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [appState, setAppState] = useState<AppState>('idle');
  const [countdown, setCountdown] = useState(0);
  const [onDuration, setOnDuration] = useState(DEFAULT_ON_DURATION);
  const [cooldownDuration, setCooldownDuration] = useState(DEFAULT_COOLDOWN);
  const [showSettings, setShowSettings] = useState(false);
  const [tempOn, setTempOn] = useState(String(DEFAULT_ON_DURATION));
  const [tempCooldown, setTempCooldown] = useState(String(DEFAULT_COOLDOWN));

  // Drives countdown and state transitions for both 'on' and 'cooldown' phases.
  useEffect(() => {
    if (appState === 'idle') return;

    const duration = appState === 'on' ? onDuration : cooldownDuration;
    setCountdown(duration);
    let remaining = duration;

    const interval = setInterval(() => {
      remaining--;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        setAppState(prev => (prev === 'on' ? 'cooldown' : 'idle'));
      }
    }, 1000);

    return () => clearInterval(interval);
    // onDuration / cooldownDuration only change while appState === 'idle',
    // so values are always fresh when this effect fires.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appState]);

  const handlePress = () => {
    if (appState === 'idle') {
      setAppState('on');
    }
  };

  const openSettings = () => {
    setTempOn(String(onDuration));
    setTempCooldown(String(cooldownDuration));
    setShowSettings(true);
  };

  const saveSettings = () => {
    const newOn = parseInt(tempOn, 10);
    const newCooldown = parseInt(tempCooldown, 10);
    if (!newOn || newOn < 1) {
      Alert.alert('Invalid value', 'On duration must be at least 1 second.');
      return;
    }
    if (!newCooldown || newCooldown < 1) {
      Alert.alert('Invalid value', 'Cooldown must be at least 1 second.');
      return;
    }
    setOnDuration(newOn);
    setCooldownDuration(newCooldown);
    setShowSettings(false);
  };

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionScreen}>
          <Text style={styles.permissionText}>
            Camera permission is required to control the flashlight LED.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isTorchOn = appState === 'on';

  const buttonBorderColor =
    appState === 'on' ? '#FFD700' : appState === 'cooldown' ? '#FF4D4D' : '#4CAF50';

  const stateLabel =
    appState === 'on' ? 'ON' : appState === 'cooldown' ? 'RECHARGING' : 'TAP TO START';

  const countdownLabel =
    appState === 'on'
      ? `Turns off in ${countdown}s`
      : appState === 'cooldown'
        ? `Ready in ${countdown}s`
        : null;

  return (
    <View style={styles.container}>
      {/* Camera fills the background — required for torch API to work */}
      <CameraView style={StyleSheet.absoluteFill} enableTorch={isTorchOn} facing="back" />

      {/* Dark overlay hides the camera feed */}
      <View style={[StyleSheet.absoluteFill, styles.overlay]} />

      <SafeAreaView style={styles.safeArea}>
        {/* Settings gear — disabled while flashlight is active */}
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={openSettings}
          disabled={appState !== 'idle'}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={[styles.settingsIcon, appState !== 'idle' && styles.dimmed]}>⚙</Text>
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.title}>Flashlight</Text>

          <TouchableOpacity
            style={[styles.flashButton, { borderColor: buttonBorderColor }]}
            onPress={handlePress}
            disabled={appState !== 'idle'}
            activeOpacity={0.75}
          >
            <Text style={[styles.flashIcon, { color: buttonBorderColor }]}>⚡</Text>
            <Text style={[styles.stateLabel, { color: buttonBorderColor }]}>{stateLabel}</Text>
          </TouchableOpacity>

          {countdownLabel && <Text style={styles.countdownText}>{countdownLabel}</Text>}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>On: {onDuration}s</Text>
          <Text style={styles.footerDivider}>·</Text>
          <Text style={styles.footerText}>Cooldown: {cooldownDuration}s</Text>
        </View>
      </SafeAreaView>

      <Modal visible={showSettings} animationType="slide" transparent statusBarTranslucent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Timer Settings</Text>

            <Text style={styles.modalLabel}>Flashlight on duration (seconds)</Text>
            <TextInput
              style={styles.modalInput}
              value={tempOn}
              onChangeText={setTempOn}
              keyboardType="number-pad"
              maxLength={4}
              selectTextOnFocus
            />

            <Text style={styles.modalLabel}>Cooldown before next use (seconds)</Text>
            <TextInput
              style={styles.modalInput}
              value={tempCooldown}
              onChangeText={setTempCooldown}
              keyboardType="number-pad"
              maxLength={4}
              selectTextOnFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowSettings(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveSettings}>
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.88)',
  },
  safeArea: {
    flex: 1,
  },
  settingsButton: {
    alignSelf: 'flex-end',
    padding: 16,
    marginRight: 8,
  },
  settingsIcon: {
    fontSize: 26,
    color: 'rgba(255,255,255,0.7)',
  },
  dimmed: {
    opacity: 0.25,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 3,
    marginBottom: 52,
    textTransform: 'uppercase',
  },
  flashButton: {
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginBottom: 36,
  },
  flashIcon: {
    fontSize: 72,
    marginBottom: 4,
  },
  stateLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
  },
  countdownText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#fff',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 24,
  },
  footerText: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 13,
  },
  footerDivider: {
    color: 'rgba(255,255,255,0.15)',
    fontSize: 16,
  },
  permissionScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  permissionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 28,
  },
  permissionButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 10,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalSheet: {
    backgroundColor: '#111',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 28,
    paddingBottom: 44,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 24,
  },
  modalLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalInput: {
    backgroundColor: '#222',
    color: '#fff',
    fontSize: 20,
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#222',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 16,
  },
  saveButton: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
