import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://localhost:5000';

export default function StarRating({ subjectId }: { subjectId: string }) {
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [mine, setMine] = useState(0);

  const load = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${API_BASE_URL}/api/ratings/${subjectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setAverage(data.average);
        setCount(data.count);
        setMine(data.mine);
      }
    } catch (e) {
      console.log('Rating load error:', e);
    }
  }, [subjectId]);

  useEffect(() => {
    load();
  }, [load]);

  const rate = async (stars: number) => {
    setMine(stars); // sathe sathe dekhao
    try {
      const token = await AsyncStorage.getItem('userToken');
      await fetch(`${API_BASE_URL}/api/ratings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subjectId, stars }),
      });
      load(); // live average update
    } catch (e) {
      console.log('Rating save error:', e);
    }
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Rate this course</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <TouchableOpacity key={n} onPress={() => rate(n)}>
            <Text style={[styles.star, n <= mine && styles.starOn]}>★</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.avg}>
        Average: {average.toFixed(1)} / 5 ({count} {count === 1 ? 'rating' : 'ratings'})
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 16, alignItems: 'center' },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  row: { flexDirection: 'row', marginBottom: 8 },
  star: { fontSize: 36, color: '#475569', marginHorizontal: 4 },
  starOn: { color: '#FACC15' },
  avg: { color: '#CBD5E1', fontSize: 13 },
});