import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

// Floating "glass" tab bar. Lifts off the bottom edge and adapts to the
// phone's navigation: gesture navigation has a thin inset, 3-button navigation
// has a taller one, so the bar always sits clear of the system buttons.
export function useFloatingTabBar() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 0) + 10;

  return {
    tabBarStyle: {
      position: 'absolute',
      left: 14,
      right: 14,
      bottom,
      height: 64,
      paddingTop: 6,
      paddingBottom: 6,
      borderRadius: 28,
      borderTopWidth: 0,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.7)',
      // Translucent white reads as frosted glass without needing expo-blur.
      backgroundColor: 'rgba(255,255,255,0.88)',
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
      elevation: Platform.OS === 'android' ? 14 : 0,
    },
    // Screens use this to keep their content clear of the floating bar.
    contentInset: 64 + bottom + 8,
  };
}
