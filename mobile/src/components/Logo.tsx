import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from './ui';
import { colors } from '../theme';

/** Wordmark: a pencil-filled answer bubble next to the name (same as the web). */
export default function Logo({ inverted = false }: { inverted?: boolean }) {
  const fg = inverted ? colors.white : colors.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityRole="image" accessibilityLabel="Quizen">
      <Svg width={28} height={28} viewBox="0 0 28 28">
        <Circle cx={14} cy={14} r={12} fill="none" stroke={fg} strokeWidth={2} />
        <Circle cx={14} cy={14} r={7.5} fill={inverted ? colors.mark : colors.brand} />
      </Svg>
      <Text variant="title" style={{ color: fg, fontSize: 22 }}>
        Quizen
      </Text>
    </View>
  );
}
