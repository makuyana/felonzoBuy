import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { color, font } from '@/constants/brand';

const PROMPTS = [
  'Look straight at the camera',
  'Turn your head slightly left',
  'Blink, then hold still',
];

export function LivenessCapture({
  onDone,
  onCancel,
}: {
  onDone: (frames: { uri: string; prompt: string }[]) => void;
  onCancel: () => void;
}) {
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState(0);
  const [frames, setFrames] = useState<{ uri: string; prompt: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const capture = async () => {
    if (!camera.current || busy) return;
    setBusy(true);
    setError('');
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.5 });
      if (!photo?.uri) {
        setError('The camera did not return a photo');
        return;
      }
      const next = [...frames, { uri: photo.uri, prompt: PROMPTS[step] }];
      setFrames(next);
      if (next.length >= PROMPTS.length) onDone(next);
      else setStep(next.length);
    } catch {
      setError('Could not capture that frame');
    } finally {
      setBusy(false);
    }
  };

  if (!permission) return <View style={styles.fill} />;
  if (!permission.granted) {
    return (
      <View style={styles.fill}>
        <Text style={styles.prompt}>The front camera is required for the selfie check.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Allow camera</Text>
        </Pressable>
        <Pressable onPress={onCancel}><Text style={styles.cancel}>Back</Text></Pressable>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <CameraView ref={camera} style={styles.camera} facing="front" mode="picture" mute />
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.oval} />
      </View>
      <View style={styles.footer}>
        <Text style={styles.step}>{step + 1} / {PROMPTS.length}</Text>
        <Text style={styles.prompt}>{PROMPTS[step]}</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={capture} disabled={busy}>
          <Text style={styles.buttonText}>{busy ? 'Hold still' : 'Capture'}</Text>
        </Pressable>
        <Pressable onPress={onCancel}><Text style={styles.cancel}>Cancel</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#111111' },
  camera: { flex: 1 },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  oval: {
    width: 220,
    height: 280,
    borderRadius: 140,
    borderWidth: 2,
    borderColor: color.accent,
    backgroundColor: 'transparent',
  },
  footer: { padding: 24, gap: 8, backgroundColor: '#111111' },
  step: { fontFamily: font.mono, fontSize: 12, color: '#ffffff' },
  prompt: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: '#ffffff', fontWeight: '500' },
  error: { fontFamily: font.regular, fontSize: 14, color: '#fecaca' },
  button: { height: 48, borderRadius: 8, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: font.medium, fontSize: 15, color: color.onAccent, fontWeight: '500' },
  cancel: { fontFamily: font.medium, fontSize: 14, color: '#ffffff', textAlign: 'center', fontWeight: '500' },
});
