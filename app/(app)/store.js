import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, RefreshControl, Dimensions, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, EmptyState, Badge } from '../../src/components/ui';
import RazorpayCheckout from '../../src/components/RazorpayCheckout';
import { colors, radius } from '../../src/theme';

const COL_W = (Dimensions.get('window').width - 16 * 2 - 12) / 2;

export default function Store() {
  const { user, school } = useSelector((s) => s.auth);
  const qc = useQueryClient();
  const [tab, setTab] = useState('shop');
  const [buying, setBuying] = useState(null);
  const [order, setOrder] = useState(null);
  const [activeItem, setActiveItem] = useState(null);
  const [invoiceHtml, setInvoiceHtml] = useState(null);
  const [loadingInvoice, setLoadingInvoice] = useState(null);

  const itemsQ = useQuery({
    queryKey: ['store-items'],
    queryFn: async () => (await api.get('/store/items')).data?.data || [],
  });
  const ordersQ = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get('/store/my-orders')).data?.data || [],
    enabled: tab === 'orders',
  });

  const buy = async (item) => {
    setBuying(item.id);
    try {
      const res = await api.post('/store/purchase', {
        item_id: item.id, quantity: 1,
        name: user?.name || '', email: user?.email || '', phone: user?.phone || '',
      });
      setActiveItem(item);
      setOrder(res.data.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Could not start purchase' });
    } finally { setBuying(null); }
  };

  const onPaid = async (resp) => {
    setOrder(null);
    try {
      await api.post('/store/purchase/verify', {
        razorpay_order_id: resp.razorpay_order_id,
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_signature: resp.razorpay_signature,
      });
      Toast.show({ type: 'success', text1: 'Purchased! Collect at the school counter.' });
      qc.invalidateQueries({ queryKey: ['store-orders'] });
      qc.invalidateQueries({ queryKey: ['store-items'] });
      setTab('orders');
    } catch { Toast.show({ type: 'error', text1: 'Verification failed.' }); }
  };

  // Invoice is auth-protected HTML — fetch it with the bearer token (via the
  // api instance) and render inside a WebView. The invoice page has its own
  // print/save button.
  const viewInvoice = async (o) => {
    setLoadingInvoice(o.id);
    try {
      const res = await api.get(`/store/orders/${o.id}/invoice`, { responseType: 'text' });
      setInvoiceHtml(typeof res.data === 'string' ? res.data : String(res.data));
    } catch {
      Toast.show({ type: 'error', text1: 'Invoice not available yet.' });
    } finally { setLoadingInvoice(null); }
  };

  const items = itemsQ.data || [];
  const orders = ordersQ.data || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Store" />
      <View style={styles.tabs}>
        {[['shop', 'Shop'], ['orders', 'My Orders']].map(([k, label]) => (
          <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'shop' ? (
        itemsQ.isLoading ? <Loading /> : items.length === 0 ? (
          <EmptyState icon="bag-outline" title="Store is empty" subtitle="Check back soon!" />
        ) : (
          <ScrollView
            contentContainerStyle={styles.grid}
            refreshControl={<RefreshControl refreshing={itemsQ.isRefetching} onRefresh={itemsQ.refetch} />}
          >
            {items.map((item) => (
              <View key={item.id} style={[styles.card, { width: COL_W }]}>
                <View style={styles.imgWrap}>
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.img} />
                  ) : (
                    <Ionicons name="bag-outline" size={34} color={colors.border} />
                  )}
                </View>
                <View style={{ padding: 10 }}>
                  <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                  {item.category ? <Text style={styles.cat}>{item.category}</Text> : null}
                  <Text style={styles.price}>₹{Number(item.price).toLocaleString('en-IN')}</Text>
                  <TouchableOpacity
                    style={[styles.buyBtn, (!item.in_stock || buying === item.id) && { opacity: 0.5 }]}
                    disabled={!item.in_stock || buying === item.id}
                    onPress={() => buy(item)}
                  >
                    <Text style={styles.buyText}>{!item.in_stock ? 'Out of stock' : buying === item.id ? 'Processing…' : 'Buy Now'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )
      ) : (
        ordersQ.isLoading ? <Loading /> : orders.length === 0 ? (
          <EmptyState icon="receipt-outline" title="No orders yet" />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
            {orders.map((o) => (
              <View key={o.id} style={styles.orderRow}>
                <View style={styles.orderImg}>
                  {o.image_url ? <Image source={{ uri: o.image_url }} style={{ width: '100%', height: '100%' }} /> : <Ionicons name="bag-outline" size={22} color={colors.border} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderName} numberOfLines={1}>{o.item_name}</Text>
                  <Text style={styles.orderNo}>{o.order_number}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.orderAmt}>₹{Number(o.total_amount).toLocaleString('en-IN')}</Text>
                  {o.status === 'completed' ? (
                    <Badge text="Collected" color={colors.green} bg={colors.greenBg} />
                  ) : o.status === 'purchased' ? (
                    <Badge text="Awaiting Collection" color={colors.amber} bg={colors.amberBg} />
                  ) : (
                    <Badge text={String(o.status).replace('_', ' ')} color={colors.textMuted} bg={colors.borderLight} />
                  )}
                  {(o.has_invoice || o.payment_status === 'paid') && (
                    <TouchableOpacity style={styles.invoiceBtn} onPress={() => viewInvoice(o)} disabled={loadingInvoice === o.id}>
                      <Ionicons name="receipt-outline" size={13} color={colors.primary} />
                      <Text style={styles.invoiceText}>{loadingInvoice === o.id ? 'Loading…' : 'Invoice'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>
        )
      )}

      <Modal visible={!!invoiceHtml} animationType="slide" onRequestClose={() => setInvoiceHtml(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top']}>
          <View style={styles.invoiceHeader}>
            <Text style={styles.invoiceTitle}>Invoice</Text>
            <TouchableOpacity onPress={() => setInvoiceHtml(null)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </View>
          {invoiceHtml ? (
            <WebView originWhitelist={['*']} source={{ html: invoiceHtml }} javaScriptEnabled />
          ) : null}
        </SafeAreaView>
      </Modal>

      <RazorpayCheckout
        visible={!!order}
        order={order}
        schoolName={school?.name}
        description={activeItem ? activeItem.name : 'Store purchase'}
        onSuccess={onPaid}
        onClose={(t) => { setOrder(null); if (t === 'dismiss') Toast.show({ type: 'info', text1: 'Payment cancelled' }); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 4 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: '#fff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, overflow: 'hidden' },
  imgWrap: { height: 110, backgroundColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  img: { width: '100%', height: '100%' },
  name: { fontSize: 13, fontWeight: '600', color: colors.text },
  cat: { fontSize: 11, color: colors.textLight, textTransform: 'capitalize' },
  price: { fontSize: 15, fontWeight: '800', color: colors.primary, marginTop: 2 },
  buyBtn: { marginTop: 8, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center' },
  buyText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 12 },
  orderImg: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.borderLight, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  orderName: { fontSize: 14, fontWeight: '600', color: colors.text },
  orderNo: { fontSize: 11, color: colors.textLight },
  orderAmt: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 4 },
  invoiceBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 },
  invoiceText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  invoiceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  invoiceTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
});
