import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Linking, RefreshControl } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import Toast from 'react-native-toast-message';
import { format } from 'date-fns';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import FaceCapture from '../../src/components/FaceCapture';
import { Card, Loading, ErrorState, describeError } from '../../src/components/ui';
import { getDeviceInfo } from '../../src/services/device';
import { colors, radius } from '../../src/theme';

const to12 = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const time = (d) => (d ? format(new Date(d), 'h:mm a') : '—');

function distanceM(a, b, c, d) {
  const R = 6371000, r = (x) => (x * Math.PI) / 180;
  const x = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(x)));
}

export default function CheckIn() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(''); // human-readable progress
  const [face, setFace] = useState(null); // { mode, direction, challenge_id, type }
  const [loc, setLoc] = useState(null);
  const [locErr, setLocErr] = useState(null);

  const { data: s, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['self-attendance'],
    queryFn: async () => (await api.get('/attendance/self/status')).data.data,
    refetchInterval: 60_000,
  });

  // Live distance preview while the screen is open.
  useEffect(() => {
    let sub;
    (async () => {
      if (!s?.enabled || !s?.rules?.require_location || !s?.rules?.location_set) return;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setLocErr('Location permission denied.');
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5 }, (p) => {
        setLocErr(null);
        setLoc(p);
      });
    })();
    return () => sub?.remove?.();
  }, [s?.enabled, s?.rules?.require_location, s?.rules?.location_set]);

  const preview = useMemo(() => {
    if (!loc || !s?.rules?.location_set) return null;
    const d = distanceM(loc.coords.latitude, loc.coords.longitude, Number(s.rules.school_lat), Number(s.rules.school_lng));
    return { distance: d, inside: d <= s.rules.radius_m, accuracy: Math.round(loc.coords.accuracy || 0), mocked: !!loc.mocked };
  }, [loc, s]);

  const getFix = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') throw new Error('Allow location access to mark attendance.');
    if (!(await Location.hasServicesEnabledAsync())) throw new Error('Turn on GPS / Location.');
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
    return { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, mocked: !!p.mocked };
  };

  const submit = async (type, facePhotos = null, challengeId = null) => {
    setBusy(true);
    try {
      const body = { ...(await getDeviceInfo()) };
      if (s.rules.require_location) {
        setStage('Getting your location…');
        Object.assign(body, await getFix());
      }
      if (facePhotos) {
        Object.assign(body, { challenge_id: challengeId, face_straight: facePhotos.straight, face_turned: facePhotos.turned });
      }
      setStage(facePhotos ? 'Verifying your face…' : 'Marking attendance…');
      const res = await api.post(`/attendance/self/${type === 'in' ? 'check-in' : 'check-out'}`, body);
      Toast.show({ type: 'success', text1: res.data?.data?.message || 'Done' });
      qc.invalidateQueries({ queryKey: ['self-attendance'] });
      qc.invalidateQueries({ queryKey: ['attendance-monthly'] });
      qc.invalidateQueries({ queryKey: ['teacher-attendance'] });
    } catch (e) {
      Toast.show({ type: 'error', text1: e?.response ? describeError(e) : e.message, visibilityTime: 5000 });
    } finally {
      setBusy(false);
      setStage('');
    }
  };

  const start = async (type) => {
    if (s.rules.require_face && type === 'in') {
      if (s.face.status !== 'approved') return setFace({ mode: 'register', type });
      try {
        const c = (await api.post('/attendance/self/challenge')).data.data;
        setFace({ mode: 'verify', direction: c.direction, challenge_id: c.challenge_id, type });
      } catch (e) {
        Toast.show({ type: 'error', text1: describeError(e) });
      }
      return;
    }
    submit(type);
  };

  const onFace = async (photos) => {
    const f = face;
    setFace(null);
    if (f.mode === 'register') {
      setBusy(true);
      try {
        const res = await api.post('/attendance/self/face/register', { image: photos.straight, consent: true });
        Toast.show({ type: 'success', text1: res.data?.data?.message || 'Submitted' });
        qc.invalidateQueries({ queryKey: ['self-attendance'] });
      } catch (e) {
        Toast.show({ type: 'error', text1: describeError(e) });
      } finally {
        setBusy(false);
      }
      return;
    }
    submit(f.type, photos, f.challenge_id);
  };

  if (isLoading) return <Wrap><Loading /></Wrap>;
  if (error) return <Wrap><ErrorState error={error} onRetry={refetch} /></Wrap>;

  const t = s.today;
  const done = !!t?.check_in_time;
  const canOut = done && !t?.check_out_time && s.rules.require_checkout;
  const statusColor = { present: colors.green, late: colors.amber, half_day: colors.amber, absent: colors.red, leave: colors.primary }[t?.status] || colors.textMuted;

  return (
    <Wrap>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}>
        {/* Today header */}
        <View style={styles.hero}>
          <Text style={styles.heroDate}>{format(new Date(`${s.date}T00:00:00`), 'EEEE, d MMMM')}</Text>
          <Text style={styles.heroTime}>School {to12(s.timing.start)} – {to12(s.timing.end)}</Text>
          <Text style={styles.heroSub}>On time until {to12(s.timing.late_after)}</Text>
        </View>

        {!s.enabled ? (
          <Card style={styles.center}>
            <Ionicons name="lock-closed-outline" size={34} color={colors.textLight} />
            <Text style={styles.h}>Self attendance is off</Text>
            <Text style={styles.muted}>Your school admin marks attendance for you.</Text>
          </Card>
        ) : s.day_off ? (
          <Card style={[styles.center, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' }]}>
            <Ionicons name="sunny-outline" size={36} color="#E11D48" />
            <Text style={styles.h}>{s.day_off.kind === 'holiday' ? s.day_off.title : 'Weekly off'}</Text>
            <Text style={styles.muted}>No attendance needed today. Enjoy!</Text>
          </Card>
        ) : (
          <>
            {/* Status */}
            {done && (
              <Card>
                <View style={styles.row}>
                  <View style={[styles.badge, { backgroundColor: `${statusColor}1A` }]}>
                    <Ionicons name="checkmark-circle" size={18} color={statusColor} />
                    <Text style={[styles.badgeText, { color: statusColor }]}>{t.status === 'half_day' ? 'Half day' : t.status[0].toUpperCase() + t.status.slice(1)}</Text>
                  </View>
                  {t.late_minutes > 0 && <Text style={{ color: colors.amber, fontSize: 12, fontWeight: '600' }}>{t.late_minutes} min late</Text>}
                </View>
                <View style={[styles.row, { marginTop: 14 }]}>
                  <TimeBox icon="log-in-outline" label="Check in" value={time(t.check_in_time)} />
                  <TimeBox icon="log-out-outline" label="Check out" value={time(t.check_out_time)} />
                </View>
              </Card>
            )}

            {/* Location preview */}
            {s.rules.require_location && (
              <Card>
                <View style={styles.row}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons name="location-outline" size={18} color={colors.primary} />
                    <Text style={styles.label}>School area</Text>
                  </View>
                  {!s.rules.location_set ? (
                    <Text style={{ color: colors.red, fontSize: 12 }}>Not set by admin</Text>
                  ) : preview ? (
                    <Text style={{ color: preview.inside ? colors.green : colors.red, fontWeight: '700', fontSize: 13 }}>
                      {preview.inside ? 'Inside' : 'Outside'} · {preview.distance} m
                    </Text>
                  ) : (
                    <Text style={styles.muted}>{locErr || 'Finding you…'}</Text>
                  )}
                </View>
                {preview && (
                  <Text style={[styles.muted, { marginTop: 6 }]}>
                    GPS accuracy ±{preview.accuracy} m · allowed within {s.rules.radius_m} m
                    {preview.mocked ? ' · ⚠️ fake GPS detected' : ''}
                  </Text>
                )}
                {locErr && (
                  <TouchableOpacity onPress={() => Linking.openSettings()}><Text style={styles.link}>Open settings</Text></TouchableOpacity>
                )}
              </Card>
            )}

            {/* Face status */}
            {s.rules.require_face && s.face.status !== 'approved' && (
              <Card style={{ backgroundColor: colors.amberBg, borderColor: '#FDE68A' }}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Ionicons name="happy-outline" size={22} color={colors.amber} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      {s.face.status === 'pending' ? 'Face photo waiting for approval' : s.face.status === 'rejected' ? 'Face photo rejected' : 'Register your face'}
                    </Text>
                    <Text style={[styles.muted, { marginTop: 2 }]}>
                      {s.face.status === 'pending'
                        ? 'You can check in once the admin approves it.'
                        : s.face.status === 'rejected'
                          ? `Reason: ${s.face.reject_reason || 'not clear'}. Please take a new photo.`
                          : 'One clear selfie is needed before your first face check-in.'}
                    </Text>
                  </View>
                </View>
                {s.face.status !== 'pending' && (
                  <TouchableOpacity style={styles.secondaryBtn} disabled={busy} onPress={() => setFace({ mode: 'register', type: 'in' })}>
                    <Text style={styles.secondaryText}>{s.face.status === 'rejected' ? 'Take new photo' : 'Register face'}</Text>
                  </TouchableOpacity>
                )}
              </Card>
            )}

            {/* Main action */}
            {!done ? (
              <TouchableOpacity
                style={[styles.bigBtn, (busy || (s.rules.require_face && s.face.status === 'pending')) && { opacity: 0.55 }]}
                disabled={busy || (s.rules.require_face && s.face.status === 'pending')}
                onPress={() => start('in')}
                accessibilityRole="button"
              >
                <Ionicons name={s.rules.require_face ? 'scan-outline' : 'finger-print-outline'} size={46} color="#fff" />
                <Text style={styles.bigText}>{busy ? stage || 'Please wait…' : 'Check in'}</Text>
                <Text style={styles.bigSub}>
                  {[s.rules.require_location && 'Location', s.rules.require_face && 'Face'].filter(Boolean).join(' + ') || 'Tap to mark present'}
                </Text>
              </TouchableOpacity>
            ) : canOut ? (
              <TouchableOpacity style={[styles.bigBtn, { backgroundColor: '#0F172A' }, busy && { opacity: 0.55 }]} disabled={busy} onPress={() => start('out')}>
                <Ionicons name="log-out-outline" size={44} color="#fff" />
                <Text style={styles.bigText}>{busy ? stage || 'Please wait…' : 'Check out'}</Text>
                <Text style={styles.bigSub}>School ends at {to12(s.timing.end)}</Text>
              </TouchableOpacity>
            ) : (
              <Card style={styles.center}>
                <Ionicons name="checkmark-done-circle" size={40} color={colors.green} />
                <Text style={styles.h}>All done for today</Text>
              </Card>
            )}

            {s.rules.bind_device && (
              <Text style={[styles.muted, { textAlign: 'center' }]}>
                {s.device ? `Linked to ${s.device.device_name}` : 'Your first check-in links this phone to your account.'}
              </Text>
            )}
          </>
        )}
      </ScrollView>

      <FaceCapture
        visible={!!face}
        mode={face?.mode}
        direction={face?.direction}
        onDone={onFace}
        onClose={() => setFace(null)}
      />
    </Wrap>
  );
}

function Wrap({ children }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Check in" />
      {children}
    </SafeAreaView>
  );
}

function TimeBox({ icon, label, value }) {
  return (
    <View style={styles.timeBox}>
      <Ionicons name={icon} size={16} color={colors.textMuted} />
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.timeValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: 18 },
  heroDate: { color: '#fff', fontSize: 18, fontWeight: '800' },
  heroTime: { color: '#DBEAFE', fontSize: 13, marginTop: 4 },
  heroSub: { color: '#BFDBFE', fontSize: 12, marginTop: 2 },
  center: { alignItems: 'center', paddingVertical: 26, gap: 6 },
  h: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 12, color: colors.textMuted },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  link: { color: colors.primary, fontWeight: '600', fontSize: 13, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full },
  badgeText: { fontWeight: '700', fontSize: 13 },
  timeBox: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.md, padding: 12, gap: 2 },
  timeValue: { fontSize: 17, fontWeight: '800', color: colors.text },
  bigBtn: { backgroundColor: colors.primary, borderRadius: 28, paddingVertical: 34, alignItems: 'center', gap: 6, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  bigText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  bigSub: { color: '#DBEAFE', fontSize: 13 },
  secondaryBtn: { marginTop: 12, alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#FDE68A' },
  secondaryText: { color: colors.amber, fontWeight: '700', fontSize: 13 },
});
