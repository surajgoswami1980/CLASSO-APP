import React from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet, Linking } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

// Razorpay has no official Expo-managed SDK, so we drive its standard
// web checkout inside a WebView. The page posts the success/failure/dismiss
// result back via window.ReactNativeWebView.postMessage.
export default function RazorpayCheckout({ visible, order, schoolName, description, onSuccess, onClose }) {
  if (!order) return null;

  const isCashfree = order.provider === 'cashfree';

  // ─── Cashfree checkout (JS SDK, drop-in) ───
  const cashfreeHtml = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f3f4f6;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif">
<p style="color:#6b7280">Opening secure payment…</p>
<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
<script>
  function post(obj){ window.ReactNativeWebView.postMessage(JSON.stringify(obj)); }
  try {
    var cashfree = Cashfree({ mode: ${JSON.stringify(order.cashfree_env === 'PROD' ? 'production' : 'sandbox')} });
    cashfree.checkout({
      paymentSessionId: ${JSON.stringify(order.payment_session_id || '')},
      redirectTarget: '_self'
    }).then(function (result) {
      if (result && result.error) { post({ type: 'failed', error: result.error }); }
      else { post({ type: 'success', response: { cashfree_order_id: ${JSON.stringify(order.order_id || '')} } }); }
    });
  } catch (e) { post({ type: 'error', message: String(e) }); }
</script>
</body></html>`;

  // ─── Razorpay checkout ───
  const razorpayHtml = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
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

  const html = isCashfree ? cashfreeHtml : razorpayHtml;
  const baseUrl = isCashfree ? 'https://sdk.cashfree.com' : 'https://checkout.razorpay.com';

  const handleMessage = (e) => {
    try {
      const data = JSON.parse(e.nativeEvent.data);
      if (data.type === 'success') onSuccess?.(data.response);
      else onClose?.(data.type, data.error || data.message);
    } catch {
      onClose?.('error');
    }
  };

  // UPI / wallet apps, bank OTP pages and other PSPs hand off via non-http
  // schemes (upi:, phonepe:, tez:, intent:, etc.). The WebView can't load
  // those itself, so push them out to the OS to open the relevant app.
  const openExternally = (url) => {
    Linking.openURL(url).catch(() => {});
  };

  const isExternalScheme = (url) =>
    !!url && !/^(https?:|about:|data:|blob:)/i.test(url);

  // Cards (3-D Secure) and netbanking open their bank pages via window.open().
  // Returning the target into the same WebView lets those redirects complete
  // instead of silently failing on a window that never gets created.
  const handleOpenWindow = (syntheticEvent) => {
    const { targetUrl } = syntheticEvent.nativeEvent;
    if (isExternalScheme(targetUrl)) {
      openExternally(targetUrl);
    } else if (targetUrl && webRef.current) {
      webRef.current.injectJavaScript(`window.location.href=${JSON.stringify(targetUrl)};true;`);
    }
  };

  const handleShouldStartLoad = (req) => {
    if (isExternalScheme(req.url)) {
      openExternally(req.url);
      return false;
    }
    return true;
  };

  const webRef = React.useRef(null);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => onClose?.('dismiss')}>
      <View style={styles.header}>
        <Text style={styles.title}>Secure Payment</Text>
        <TouchableOpacity onPress={() => onClose?.('dismiss')}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
      </View>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html, baseUrl }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        // Cards/netbanking open OTP & bank pages via window.open(); keep them
        // in a single WebView instead of spawning windows that go nowhere.
        setSupportMultipleWindows={false}
        onOpenWindow={handleOpenWindow}
        // Let upi:/intent:/wallet-app links hand off to the OS.
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        // 3-D Secure bank pages need third-party cookies and mixed content.
        thirdPartyCookiesEnabled
        sharedCookiesEnabled
        mixedContentMode="always"
        // Some bank pages gate on a real browser UA.
        userAgent="Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48, borderBottomWidth: 1, borderBottomColor: colors.borderLight, backgroundColor: '#fff' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
});
