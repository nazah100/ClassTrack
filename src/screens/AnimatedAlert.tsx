import React, { useEffect } from 'react';
import { StyleProp, Text, TextStyle, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type AlertType = 'info' | 'success' | 'warning' | 'error';

interface AnimatedAlertProps {
  message: string | null;
  type?: AlertType;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const ALERT_COLORS: Record<
  AlertType,
  { bg: string; border: string; text: string }
> = {
  info: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E3A8A' },
  success: { bg: '#ECFDF5', border: '#10B981', text: '#065F46' },
  warning: { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E' },
  error: { bg: '#FEF2F2', border: '#EF4444', text: '#991B1B' },
};

export const AnimatedAlert: React.FC<AnimatedAlertProps> = ({
  message,
  type = 'info',
  style,
  textStyle,
}) => {
  const opacity = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (!message) {
      opacity.value = withTiming(0, { duration: 180 });
      return;
    }

    opacity.value = withTiming(1, {
      duration: 220,
      easing: Easing.out(Easing.ease),
    });

    if (type === 'warning' || type === 'error') {
      translateX.value = withSequence(
        withTiming(-6, { duration: 55 }),
        withTiming(6, { duration: 55 }),
        withTiming(-4, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    } else {
      translateX.value = 0;
    }
  }, [message, type, opacity, translateX]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  if (!message) return null;

  const palette = ALERT_COLORS[type];

  return (
    <Animated.View
      style={[
        {
          padding: 12,
          borderRadius: 8,
          borderLeftWidth: 4,
          backgroundColor: palette.bg,
          borderLeftColor: palette.border,
          marginVertical: 8,
        },
        style,
        containerStyle,
      ]}
    >
      <Text
        style={[
          { color: palette.text, fontSize: 14, fontWeight: '500' },
          textStyle,
        ]}
      >
        {message}
      </Text>
    </Animated.View>
  );
};