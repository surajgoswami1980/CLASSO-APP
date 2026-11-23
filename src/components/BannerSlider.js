import React, { useEffect, useRef, useState } from 'react';
import { View, Image, ScrollView, TouchableOpacity, Text, Modal, Dimensions, StyleSheet, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { colors, radius, shadows } from '../theme';

const W = Dimensions.get('window').width - 32; // card width inside 16px padding

/**
 * Home banner carousel + one-time popup for the mobile app. Mirrors the web
 * BannerSlider, driven by the API /banner endpoints.
 */
export default function BannerSlider() {
  const router = useRouter();
  const scrollRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [popupOpen, setPopupOpen] = useState(false);
  const seenPopup = useRef(false);

  const { data: sliders = [] } = useQuery({
    queryKey: ['banners', 'slider'],
    queryFn: async () => (await api.get('/banner/list?placement=slider')).data?.data || [],
  });
  const { data: popup } = useQuery({
    queryKey: ['banners', 'popup'],
    queryFn: async () => (await api.get('/banner/popup')).data?.data || null,
  });

  useEffect(() => {
    if (popup && !seenPopup.current) { seenPopup.current = true; setPopupOpen(true); }
  }, [popup]);

  useEffect(() => {
    if (sliders.length <= 1) return;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % sliders.length;
        scrollRef.current?.scrollTo({ x: next * W, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(t);
  }, [sliders.length]);

  const tap = (b) => {
    if (b.link_type === 'event' && b.event_id) router.push('/(app)/events');
    else if (b.link_type === 'url' && b.link_url) Linking.openURL(b.link_url);
  };

  if (!sliders.length && !popup) return null;

  return (
    <>
      {sliders.length > 0 && (
        <View>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / W))}
          >
            {sliders.map((b) => (
              <TouchableOpacity
                key={b.id}
                accessibilityRole="button"
                accessibilityLabel={b.title || 'Open announcement'}
                activeOpacity={0.88}
                onPress={() => tap(b)}
                style={{ width: W }}
              >
                <Image source={{ uri: b.image_url }} style={styles.img} />
                {b.title ? (
                  <View style={styles.caption}><Text style={styles.captionText}>{b.title}</Text></View>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>
          {sliders.length > 1 && (
            <View style={styles.dots}>
              {sliders.map((_, i) => (
                <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
              ))}
            </View>
          )}
        </View>
      )}

      <Modal visible={popupOpen} transparent animationType="fade" onRequestClose={() => setPopupOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setPopupOpen(false)}>
          <View style={styles.popup} onStartShouldSetResponder={() => true}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close announcement" style={styles.close} onPress={() => setPopupOpen(false)}>
              <Ionicons name="close" size={20} color={colors.white} />
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.9} onPress={() => { if (popup) tap(popup); setPopupOpen(false); }}>
              <Image source={{ uri: popup?.image_url }} style={styles.popupImg} />
              {popup?.title ? (
                <View style={{ padding: 14 }}>
                  <Text style={styles.popupTitle}>{popup.title}</Text>
                  {(popup.link_type === 'event' || popup.link_type === 'url') ? (
                    <Text style={styles.popupLink}>Tap to view →</Text>
                  ) : null}
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  img: { width: W, height: W * 0.42, borderRadius: radius.xl, backgroundColor: colors.borderLight, ...shadows.card },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(6,29,64,0.72)', borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, paddingHorizontal: 14, paddingVertical: 12 },
  captionText: { color: colors.white, fontWeight: '700', fontSize: 14, lineHeight: 19 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 18, backgroundColor: colors.primary },
  backdrop: { flex: 1, backgroundColor: 'rgba(6,29,64,0.64)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  popup: { width: '100%', maxWidth: 420, backgroundColor: colors.card, borderRadius: radius.xxl, overflow: 'hidden', ...shadows.raised },
  close: { position: 'absolute', right: 10, top: 10, zIndex: 10, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(6,29,64,0.72)', borderRadius: 20 },
  popupImg: { width: '100%', height: 220, backgroundColor: colors.borderLight },
  popupTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  popupLink: { fontSize: 13, color: colors.primary, marginTop: 4 },
});
