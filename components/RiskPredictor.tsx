import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import tw from '../src/tw';
import { predictRisk } from '../src/ml/riskPredictor';

const API = 'http://localhost:5000';

type Stats = { attended: number; total: number; target: number } | null;

const COLORS = {
  Low: { text: 'text-green-400', bar: 'bg-green-500' },
  Medium: { text: 'text-amber-400', bar: 'bg-amber-500' },
  High: { text: 'text-red-400', bar: 'bg-red-500' },
} as const;

export default function RiskPredictor({ subjectId }: { subjectId: string }) {
  const [stats, setStats] = useState<Stats>(null);
  const [loading, setLoading] = useState(true);
  const [skips, setSkips] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const token = await AsyncStorage.getItem('userToken');
          const res = await fetch(`${API}/graphql`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              query: `query R($id: ID!) { subject(id: $id) { attendedClasses totalClasses targetPercentage } }`,
              variables: { id: subjectId },
            }),
          });
          const json = await res.json();
          const s = json?.data?.subject;
          if (active && s) {
            setStats({ attended: s.attendedClasses, total: s.totalClasses, target: s.targetPercentage });
          }
        } catch (e) {
          // ignore, card shows nothing
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }, [subjectId])
  );

  // On-device inference: re-runs instantly whenever the numbers change
  const result = useMemo(
    () =>
      stats
        ? predictRisk({ attended: stats.attended, total: stats.total + skips, target: stats.target })
        : null,
    [stats, skips]
  );

  if (loading) {
    return (
      <View style={tw`bg-slate-800 rounded-xl p-4 mt-4`}>
        <ActivityIndicator color="#38BDF8" />
      </View>
    );
  }
  if (!stats || !result) return null;

  const pct = Math.round(result.risk * 100);
  const c = COLORS[result.level];

  return (
    <View style={tw`bg-slate-800 rounded-xl p-4 mt-4 border border-slate-700`}>
      <Text style={tw`text-white text-base font-bold`}>🧠 AI Risk Prediction</Text>
      <Text style={tw`text-slate-400 text-xs mb-3`}>
        Runs on your phone. TensorFlow-trained model, no internet needed.
      </Text>

      {result.ready ? (
        <>
          <View style={tw`flex-row items-end justify-between mb-2`}>
            <Text style={tw.style('text-3xl font-bold', c.text)}>{pct}%</Text>
            <Text style={tw.style('text-base font-bold', c.text)}>{result.level} risk</Text>
          </View>

          <View style={tw`h-2 bg-slate-700 rounded-lg overflow-hidden mb-2`}>
            <View style={[tw.style('h-full rounded-lg', c.bar), { width: `${pct}%` }]} />
          </View>

          <Text style={tw`text-slate-200 text-sm mb-3`}>{result.message}</Text>
        </>
      ) : (
        <Text style={tw`text-slate-300 text-sm mb-3`}>{result.message}</Text>
      )}

      <View style={tw`flex-row items-center justify-between bg-slate-700 rounded-lg px-3 py-2`}>
        <Text style={tw`text-slate-200 text-xs flex-1`}>What if I miss the next</Text>
        <TouchableOpacity
          style={tw`bg-slate-600 w-8 h-8 rounded-full items-center justify-center`}
          onPress={() => setSkips((n) => Math.max(0, n - 1))}
        >
          <Text style={tw`text-white text-lg`}>−</Text>
        </TouchableOpacity>
        <Text style={tw`text-white font-bold mx-3 w-5 text-center`}>{skips}</Text>
        <TouchableOpacity
          style={tw`bg-sky-600 w-8 h-8 rounded-full items-center justify-center`}
          onPress={() => setSkips((n) => Math.min(10, n + 1))}
        >
          <Text style={tw`text-white text-lg`}>+</Text>
        </TouchableOpacity>
        <Text style={tw`text-slate-200 text-xs ml-2`}>classes?</Text>
      </View>
    </View>
  );
}