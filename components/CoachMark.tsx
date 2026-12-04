import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export type Rect = { x: number; y: number; width: number; height: number };

type Props = {
  target: Rect | null;
  title?: string;
  text: string;
  onClose: () => void;
};

const PAD = 6;
const dim = { position: 'absolute', backgroundColor: 'rgba(2,6,23,0.82)' } as const;

export default function CoachMark({ target, title = 'Tip', text, onClose }: Props) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1.1, { duration: 700 }), -1, true);
  }, []);

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  if (!target) return null;

  const x = Math.max(target.x - PAD, 0);
  const y = Math.max(target.y - PAD, 0);
  const w = target.width + PAD * 2;
  const h = target.height + PAD * 2;
  const arrowLeft = Math.max(target.x + target.width / 2 - 20 - 7, 10);

  return (
    <Animated.View style={StyleSheet.absoluteFill} entering={FadeIn.duration(300)}>
      {/* spotlight: target-er chaar pashe dhushor overlay, majhkhane khali */}
      <View style={[dim, { top: 0, left: 0, right: 0, height: y }]} />
      <View style={[dim, { top: y + h, left: 0, right: 0, bottom: 0 }]} />
      <View style={[dim, { top: y, left: 0, width: x, height: h }]} />
      <View style={[dim, { top: y, left: x + w, right: 0, height: h }]} />

      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: y,
            left: x,
            width: w,
            height: h,
            borderRadius: 12,
            borderWidth: 2,
            borderColor: '#38BDF8',
          },
          ringStyle,
        ]}
      />

      <View style={[styles.tip, { top: y + h + 16 }]}>
        <View style={[styles.arrow, { left: arrowLeft }]} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
        <TouchableOpacity style={styles.btn} onPress={onClose}>
          <Text style={styles.btnText}>Got it</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tip: {
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  arrow: {
    position: 'absolute',
    top: -8,
    width: 14,
    height: 14,
    backgroundColor: '#1E293B',
    borderLeftWidth: 1,
    borderTopWidth: 1,
    borderColor: '#38BDF8',
    transform: [{ rotate: '45deg' }],
  },
  title: { color: '#F8FAFC', fontSize: 16, fontWeight: 'bold', marginBottom: 6 },
  text: { color: '#CBD5E1', fontSize: 13, lineHeight: 19 },
  btn: { alignSelf: 'flex-end', marginTop: 12, backgroundColor: '#0284C7', paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8 },
  btnText: { color: '#fff', fontWeight: 'bold' },
});