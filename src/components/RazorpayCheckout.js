import React from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

// Razorpay has no official Expo-managed SDK, so we drive its standard
// web checkout inside a WebView. The page posts the success/failure/dismiss
// result back via window.ReactNativeWebView.postMessage.
export default function RazorpayCheckout({ visible, order, schoolName, description, onSuccess, onClose }) {
  if (!order) return null;

  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f3f4f6;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif">
<p style="color:#6b7280">Opening secure payment…</p>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
  function post(obj){ window.ReactNativeWebView.postMessage(JSON.stringify(obj)); }
  var options = {
    key: ${JSON.stringify(order.razorpay_key || '')},
    amount: ${Math.round((order.amount || 0) * 100)},
    currency: ${JSON.stringify(order.currency || 'INR')},
    name: ${JSON.stringify(schoolName || 'School')},
    description: ${JSON.stringify(description || 'Payment')},
    order_id: ${JSON.stringify(order.order_id || '')},
    prefill: ${JSON.stringify(order.prefill || {})},
    theme: { color: '#2563EB' },
    handler: function (response) { post({ type: 'success', response: response }); },
    modal: { ondismiss: function () { post({ type: 'dismiss' }); } }
  };
  try {
    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function (resp) { post({ type: 'failed', error: resp.error }); });
    rzp.open();
  } catch (e) { post({ type: 'error', message: String(e) }); }
</script>
</body></html>`;

  const handleMessage = (e) => {
    try {
      const data = JSON.parse(e.nativeEvent.data);
      if (data.type === 'success') onSuccess?.(data.response);
      else onClose?.(data.type, data.error || data.message);
    } catch {
      onClose?.('error');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => onClose?.('dismiss')}>
      <View style={styles.header}>
        <Text style={styles.title}>Secure Payment</Text>
        <TouchableOpacity onPress={() => onClose?.('dismiss')}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
      </View>
      <WebView
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://checkout.razorpay.com' }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48, borderBottomWidth: 1, borderBottomColor: colors.borderLight, backgroundColor: '#fff' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
});
