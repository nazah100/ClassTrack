import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';

type Props = {
  visible: boolean;
  message?: string;
  onDone?: () => void;
};

export default function SuccessCheck({ visible, message = 'Attendance Marked!', onDone }: Props) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => onDone && onDone(), 1800);
    return () => clearTimeout(t);
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <Animated.View entering={ZoomIn.springify().damping(9)} exiting={FadeOut} style={styles.circle}>
        <Text style={styles.tick}>✓</Text>
      </Animated.View>
      <Text style={styles.msg}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  circle: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#fff', fontSize: 70, fontWeight: 'bold' },
  msg: { color: '#F8FAFC', fontSize: 18, fontWeight: 'bold', marginTop: 18 },
});