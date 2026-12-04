import React, { useEffect, useState } from 'react';
import { Text, StyleProp, TextStyle } from 'react-native';

type Props = {
  value: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  style?: StyleProp<TextStyle>;
};

export default function CountUp({ value, duration = 1200, decimals = 0, suffix = '', style }: Props) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame: number;
    const start = Date.now();
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3); // ease-out
      setDisplay(value * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return (
    <Text style={style}>
      {display.toFixed(decimals)}
      {suffix}
    </Text>
  );
}