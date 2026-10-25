import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';
import { gradients, radius } from '../theme';

/**
 * A rounded gradient surface, drawn with react-native-svg so we don't add the
 * expo-linear-gradient native module. Children render on top. Used for the
 * dashboard welcome banners and promo strips (white + blue brand look).
 */
export default function GradientBanner({ colors = gradients.brand, style, radius: r = radius.xl, blobs = true, children }) {
  return (
    <View style={[{ borderRadius: r, overflow: 'hidden' }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="gb" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#gb)" />
        {blobs && (
          <>
            <Circle cx="92%" cy="8%" r="60" fill="#FFFFFF" opacity={0.08} />
            <Circle cx="80%" cy="95%" r="90" fill="#FFFFFF" opacity={0.06} />
          </>
        )}
      </Svg>
      {children}
    </View>
  );
}
