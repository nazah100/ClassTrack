import React, { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  active: boolean; // true hole kapbe
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function ShakeView({ active, children, style }: Props) {
  const x = useSharedValue(0);

  useEffect(() => {
    if (active) {
      x.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withRepeat(withTiming(8, { duration: 110 }), 6, true),
        withTiming(0, { duration: 60 })
      );
    } else {
      x.value = 0;
    }
  }, [active]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}