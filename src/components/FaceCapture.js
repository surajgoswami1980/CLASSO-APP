import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

/**
 * Front-camera capture with a guided liveness challenge.
 *
 * mode="register" → one straight selfie.
 * mode="verify"   → "look straight" photo, then "turn your head <direction>" photo.
 * The server checks that both photos contain one face and that the head pose
 * actually changed, so a printed photo or a phone screen held up to the camera fails.
 *
 * onDone({ straight, turned }) receives compressed base64 JPEGs (~640px wide).
 */
export default function FaceCapture({ visible, mode = 'verify', direction = 'left', onDone, onClose }) {
  const [permission, requestPermission] = useCameraPermissions();
  const camRef = useRef(null);
  const [step, setStep] = useState('straight'); // straight | turn | busy
  const [count, setCount] = useState(null);
  const shots = useRef({});

  useEffect(() => {
    if (visible) {
      setStep('straight');
      setCount(null);
      shots.current = {};
    }
  }, [visible]);

  const compress = async (uri) => {
    const out = await manipulateAsync(uri, [{ resize: { width: 640 } }], { compress: 0.6, format: SaveFormat.JPEG, base64: true });
    return out.base64;
  };

  const snap = async () => {
    if (!camRef.current) return null;
    const pic = await camRef.current.takePictureAsync({ quality: 0.7, skipProcessing: false, shutterSound: false });
    return compress(pic.uri);
  };

  // Short countdown so the user has time to hold the pose.
  const capture = (which) => {
    let n = 3;
    setCount(n);
    const t = setInterval(async () => {
      n -= 1;
      if (n > 0) return setCount(n);
      clearInterval(t);
      setCount(null);
      try {
        setStep('busy');
        const img = await snap();
        if (!img) throw new Error('no image');
        shots.current[which] = img;
        if (which === 'straight' && mode === 'verify') {
          setStep('turn');
        } else {
          onDone?.({ straight: shots.current.straight, turned: shots.current.turned || null });
        }
      } catch {
        setStep(which);
      }
    }, 700);
  };

  if (!visible) return null;

  const instruction =
    step === 'turn'
      ? `Now slowly turn your head to the ${direction.toUpperCase()}`
      : mode === 'register'
        ? 'Look straight at the camera. Good light, no cap or sunglasses.'
        : 'Look straight at the camera and blink';

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.close} accessibilityLabel="Close camera">
            <Ionicons name="close" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>{mode === 'register' ? 'Register your face' : 'Face check'}</Text>
          <View style={{ width: 40 }} />
        </View>

        {!permission ? (
          <View style={styles.center}><ActivityIndicator color="#fff" /></View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <Ionicons name="camera-outline" size={48} color="#fff" />
            <Text style={styles.permText}>Camera access is needed for face attendance.</Text>
            <TouchableOpacity style={styles.btn} onPress={requestPermission}><Text style={styles.btnText}>Allow camera</Text></TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.cameraBox}>
              <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing="front" mirror />
              <View pointerEvents="none" style={styles.oval} />
              {count !== null && (
                <View pointerEvents="none" style={styles.countWrap}><Text style={styles.count}>{count}</Text></View>
              )}
              {step === 'turn' && count === null && (
                <View pointerEvents="none" style={[styles.arrow, direction === 'left' ? { left: 18 } : { right: 18 }]}>
                  <Ionicons name={direction === 'left' ? 'arrow-back' : 'arrow-forward'} size={40} color="#fff" />
                </View>
              )}
            </View>

            <View style={styles.footer}>
              <View style={styles.dots}>
                <View style={[styles.dot, styles.dotOn]} />
                {mode === 'verify' && <View style={[styles.dot, step === 'turn' && styles.dotOn]} />}
              </View>
              <Text style={styles.instruction}>{instruction}</Text>
              {step === 'busy' ? (
                <ActivityIndicator color="#fff" style={{ marginTop: 18 }} />
              ) : (
                <TouchableOpacity
                  style={[styles.shutter, count !== null && { opacity: 0.5 }]}
                  disabled={count !== null}
                  onPress={() => capture(step === 'turn' ? 'turned' : 'straight')}
                  accessibilityLabel="Take photo"
                >
                  <View style={styles.shutterInner} />
                </TouchableOpacity>
              )}
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0B1220' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 48, paddingHorizontal: 12, paddingBottom: 12 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 17, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  permText: { color: '#CBD5E1', fontSize: 15, textAlign: 'center' },
  btn: { backgroundColor: colors.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: radius.lg },
  btnText: { color: '#fff', fontWeight: '700' },
  cameraBox: { flex: 1, marginHorizontal: 16, borderRadius: 28, overflow: 'hidden', backgroundColor: '#000' },
  oval: { position: 'absolute', top: '12%', left: '15%', right: '15%', bottom: '18%', borderRadius: 999, borderWidth: 3, borderColor: 'rgba(255,255,255,0.85)' },
  countWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  count: { color: '#fff', fontSize: 96, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 12 },
  arrow: { position: 'absolute', top: '45%', backgroundColor: 'rgba(37,99,235,0.85)', borderRadius: 999, padding: 10 },
  footer: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 18, paddingBottom: 40 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  dot: { width: 22, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotOn: { backgroundColor: '#60A5FA' },
  instruction: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center', minHeight: 44 },
  shutter: { marginTop: 14, width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff' },
});
