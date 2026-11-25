import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

type Props = { label: string; value: Date; onChange: (d: Date) => void };

export default function DateField({ label, value, onChange }: Props) {
  const [show, setShow] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.box} onPress={() => setShow(true)}>
        <Text style={styles.text}>{value.toDateString()}</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={value}
          mode="date"
          display="calendar"
          onChange={(_e, d) => {
            setShow(false);
            if (d) onChange(d);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: 8 },
  label: { fontWeight: '600', marginBottom: 6 },
  box: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, backgroundColor: '#fff' },
  text: { color: '#0F172A' },
});