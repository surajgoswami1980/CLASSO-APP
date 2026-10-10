import React from 'react';
import Svg, { Circle, Path, Defs, LinearGradient, Stop } from 'react-native-svg';

/**
 * Quilo brand mark — gradient "Q" ring (blue→cyan) with a teal swoosh tail.
 * Matches the web + admin logo.
 */
export default function QuiloLogo({ size = 40 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        <LinearGradient id="qRing" x1="15" y1="10" x2="85" y2="90" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2EA7FF" />
          <Stop offset="0.55" stopColor="#1E6FE0" />
          <Stop offset="1" stopColor="#1746B0" />
        </LinearGradient>
        <LinearGradient id="qTail" x1="45" y1="55" x2="80" y2="95" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2BD4C4" />
          <Stop offset="1" stopColor="#15A58E" />
        </LinearGradient>
      </Defs>
      <Circle cx="46" cy="42" r="30" stroke="url(#qRing)" strokeWidth="14" />
      <Path d="M50 54 L84 92 L64 92 L40 64 Z" fill="url(#qTail)" />
    </Svg>
  );
}
