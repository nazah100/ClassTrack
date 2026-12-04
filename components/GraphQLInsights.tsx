import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://localhost:5000';

const QUERY = `
  query Insights($id: ID!) {
    subject(id: $id) {
      percentage
      targetPercentage
      belowTarget
      safeSkips
      needToAttend
    }
    dashboard {
      overallPercentage
      lowCount
      totalSubjects
    }
  }
`;

type Data = {
  subject: {
    percentage: number;
    targetPercentage: number;
    belowTarget: boolean;
    safeSkips: number;
    needToAttend: number;
  } | null;
  dashboard: {
    overallPercentage: number;
    lowCount: number;
    totalSubjects: number;
  };
};

export default function GraphQLInsights({ subjectId }: { subjectId: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const token = await AsyncStorage.getItem('userToken');
          const res = await fetch(`${API_BASE_URL}/graphql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query: QUERY, variables: { id: subjectId } }),
          });
          const json = await res.json();
          if (!active) return;
          if (json.errors && json.errors.length > 0) {
            setError(json.errors[0].message);
          } else {
            setError('');
            setData(json.data);
          }
        } catch (e) {
          if (active) setError('Could not load insights');
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }, [subjectId])
  );

  const s = data?.subject;
  const d = data?.dashboard;

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Attendance Insights</Text>
        <Text style={styles.badge}>GraphQL</Text>
      </View>

      {loading && <ActivityIndicator color="#38BDF8" />}
      {!!error && <Text style={styles.error}>{error}</Text>}

      {s && (
        <>
          {s.belowTarget ? (
            <Text style={[styles.main, styles.bad]}>
              Attend the next {s.needToAttend} {s.needToAttend === 1 ? 'class' : 'classes'} in a row to reach{' '}
              {s.targetPercentage}%.
            </Text>
          ) : (
            <Text style={[styles.main, styles.good]}>
              You can miss {s.safeSkips} more {s.safeSkips === 1 ? 'class' : 'classes'} and still stay above{' '}
              {s.targetPercentage}%.
            </Text>
          )}

          <Text style={styles.line}>
            This subject: {s.percentage}% (target {s.targetPercentage}%)
          </Text>
        </>
      )}

      {d && (
        <Text style={styles.line}>
          Overall: {d.overallPercentage}% · {d.lowCount} of {d.totalSubjects} subjects below target
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  badge: { color: '#E879F9', backgroundColor: '#3B0764', fontSize: 10, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  main: { fontSize: 14, fontWeight: '600', marginBottom: 8, lineHeight: 20 },
  good: { color: '#4ADE80' },
  bad: { color: '#F87171' },
  line: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  error: { color: '#F87171', fontSize: 12 },
});