import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { AniFlixColors } from '@/constants/theme';

export interface LiquidGlassSurfaceProps extends ViewProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glassStyle?: 'clear' | 'regular' | 'none';
  tintColor?: string;
  interactive?: boolean;
  strong?: boolean;
}

/**
 * Clean dark cinema surface container (#181818 / #202020 with #303030 hairline border).
 * Preserves component interface across the app while eliminating heavy glassmorphism.
 */
export function LiquidGlassSurface({
  children,
  style,
  strong = false,
  ...rest
}: LiquidGlassSurfaceProps) {
  return (
    <View
      style={[
        styles.base,
        strong ? styles.strongSurface : styles.regularSurface,
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  regularSurface: {
    backgroundColor: AniFlixColors.surface,
  },
  strongSurface: {
    backgroundColor: AniFlixColors.bgElevated,
  },
});
