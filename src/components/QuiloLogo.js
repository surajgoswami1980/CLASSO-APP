import React from 'react';
import { Image } from 'react-native';

/**
 * MyClasses brand mark. Renders the real logo from assets/logo.jpg so the app
 * matches the website and admin panel. Keeps the { size } API used everywhere.
 */
export default function QuiloLogo({ size = 40, style }) {
  return (
    <Image
      source={require('../../assets/logo.jpg')}
      style={[{ width: size, height: size, borderRadius: size * 0.22 }, style]}
      resizeMode="contain"
      accessibilityLabel="MyClasses"
    />
  );
}
