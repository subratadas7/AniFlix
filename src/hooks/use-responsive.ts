import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Hydration-safe viewport dimensions hook for Expo Web SSR (`output: "server"`).
 */
export function useResponsive() {
  const dims = useWindowDimensions();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const useLiveDims = Platform.OS !== 'web' || isHydrated;
  const width = useLiveDims ? dims.width : 390;
  const height = useLiveDims ? dims.height : 844;

  return {
    width,
    height,
    isDesktop: width >= 900,
    isWide: width >= 720,
    hasMounted: useLiveDims,
  };
}
