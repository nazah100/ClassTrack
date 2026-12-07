import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  LayoutRectangle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

import tw from '../tw';
import { AnimatedCard } from '../../components/AnimatedCard';
import { AnimatedAlert } from '../../components/AnimatedAlert';
import CountUp from '../../components/CountUp';
import ShakeView from '../../components/ShakeView';
import CoachMark, { Rect } from '../../components/CoachMark';
import ReportButton from '../../components/ReportButton';

const LIMIT = 5;
const API = 'http://localhost:5000/api/subjects';
const DEFAULT_TARGET = 75;
const COACH_KEY = 'coach_dashboard_v1'; // change this name to replay the guide (v2, v3...)

interface Subject {
  _id: string;
  id?: string;
  name: string;
  code: string;
  totalClasses: number;
  attendedClasses?: number;
  targetPercentage?: number;
}

const extractList = (data: any): Subject[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.subjects)) return data.subjects;
  return [];
};

const percentOf = (s: Subject) => {
  const total = s.totalClasses || 0;
  const attended = s.attendedClasses || 0;
  return total > 0 ? (attended / total) * 100 : 0;
};

export default function DashboardScreen({ navigation }: any) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // coach mark
  const [headerLayout, setHeaderLayout] = useState<LayoutRectangle | null>(null);
  const [btnLayout, setBtnLayout] = useState<LayoutRectangle | null>(null);
  const [showCoach, setShowCoach] = useState(false);

  // progress bar animation
  const barWidth = useSharedValue(0);
  const barStyle = useAnimatedStyle(() => ({ width: `${barWidth.value}%` } as any));

  const fetchSubjects = async (p: number = 1) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const headers = { Authorization: `Bearer ${token}` };

      const allRes = await fetch(API, { headers });
      const allData = await allRes.json();
      const full = allRes.ok ? extractList(allData) : [];
      if (allRes.ok) setAllSubjects(full);

      const res = await fetch(`${API}?page=${p}&limit=${LIMIT}`, { headers });
      const data = await res.json();
      if (!res.ok) return;

      if (Array.isArray(data)) {
        const tp = Math.max(1, Math.ceil(data.length / LIMIT));
        const safe = Math.min(p, tp);
        setTotalPages(tp);
        setPage(safe);
        setSubjects(data.slice((safe - 1) * LIMIT, safe * LIMIT));
      } else {
        setSubjects(extractList(data));
        setTotalPages(data.totalPages || 1);
        setPage(data.page || p);
      }
    } catch (error) {
      console.log('Error fetching subjects:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSubjects(1);
    }, [])
  );

  const goToPage = (p: number) => {
    if (p < 1 || p > totalPages) return;
    fetchSubjects(p);
  };

  const totalClassesSum = allSubjects.reduce((acc, curr) => acc + (curr.totalClasses || 0), 0);
  const attendedClassesSum = allSubjects.reduce((acc, curr) => acc + (curr.attendedClasses || 0), 0);
  const overallPercentage =
    totalClassesSum > 0 ? Math.round((attendedClassesSum / totalClassesSum) * 100) : 0;

  const lowCount = allSubjects.filter(
    (s) => (s.totalClasses || 0) > 0 && percentOf(s) < (s.targetPercentage ?? DEFAULT_TARGET)
  ).length;

  // #2: fill the progress bar
  useEffect(() => {
    barWidth.value = withTiming(Math.min(overallPercentage, 100), {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  }, [overallPercentage]);

  // #7: show the guide on first launch
  useEffect(() => {
    if (loading) return;
    let timer: ReturnType<typeof setTimeout>;
    (async () => {
      try {
        const seen = await AsyncStorage.getItem(COACH_KEY);
        if (!seen) timer = setTimeout(() => setShowCoach(true), 800);
      } catch (e) {}
    })();
    return () => clearTimeout(timer);
  }, [loading]);

  const closeCoach = async () => {
    setShowCoach(false);
    try {
      await AsyncStorage.setItem(COACH_KEY, '1');
    } catch (e) {}
  };

  const coachTarget: Rect | null =
    headerLayout && btnLayout
      ? {
          x: headerLayout.x + btnLayout.x,
          y: headerLayout.y + btnLayout.y,
          width: btnLayout.width,
          height: btnLayout.height,
        }
      : null;

  const renderSubjectCard = ({ item, index }: { item: Subject; index: number }) => {
    const attended = item.attendedClasses || 0;
    const total = item.totalClasses || 0;
    const percentage = total > 0 ? Math.round((attended / total) * 100) : 0;
    const target = item.targetPercentage ?? DEFAULT_TARGET;
    const isLow = total > 0 && percentage < target;

    return (
      <AnimatedCard delay={index * 90}>
        <ShakeView active={isLow}>
          <TouchableOpacity
            style={tw.style('bg-slate-800 p-4 rounded-xl mb-3 border border-slate-700', isLow && 'border-red-400')}
            onPress={() => navigation.navigate('SubjectDetail', { subject: item })}
          >
            <View style={tw`flex-row justify-between mb-1.5`}>
              <Text style={tw`text-sky-400 font-bold text-base`}>{item.code}</Text>
              <Text style={tw.style('font-bold text-lg', isLow ? 'text-red-400' : 'text-emerald-400')}>
                {percentage}%
              </Text>
            </View>
            <Text style={tw`text-slate-50 text-sm mb-2`}>{item.name}</Text>
            <Text style={tw`text-slate-400 text-xs`}>
              Total: {total} | Attended: {attended}
            </Text>
            {isLow && <Text style={tw`text-red-400 text-xs mt-1.5 font-semibold`}>⚠ Below {target}% target</Text>}
          </TouchableOpacity>
        </ShakeView>
      </AnimatedCard>
    );
  };

  return (
    <View style={tw`flex-1 bg-slate-900 p-5`}>
      <View style={tw`bg-slate-800 rounded-2xl p-5 items-center mb-5 border border-slate-700`}>
        <Text style={tw`text-slate-400 text-sm font-semibold`}>Overall Attendance</Text>
        <CountUp value={overallPercentage} suffix="%" style={tw`text-slate-50 text-[42px] font-bold my-1`} />
        <View style={tw`w-full h-2 bg-slate-700 rounded-lg overflow-hidden mb-2.5`}>
          <Animated.View
            style={[
              tw.style('h-full rounded-lg', overallPercentage >= DEFAULT_TARGET ? 'bg-green-500' : 'bg-orange-500'),
              barStyle,
            ]}
          />
        </View>
        <Text style={tw`text-slate-500 text-xs`}>
          Total Classes: {totalClassesSum} | Attended: {attendedClassesSum}
        </Text>
      </View>

      {lowCount > 0 && (
        <AnimatedAlert
          message={`${lowCount} ${lowCount === 1 ? 'subject is' : 'subjects are'} below the target attendance!`}
          type="warning"
        />
      )}

      <View style={tw`flex-row justify-between items-center mb-4`} onLayout={(e) => setHeaderLayout(e.nativeEvent.layout)}>
        <Text style={tw`text-slate-50 text-lg font-bold`}>Your Courses</Text>
        <TouchableOpacity
          style={tw`bg-brand py-2 px-3.5 rounded-lg`}
          onLayout={(e) => setBtnLayout(e.nativeEvent.layout)}
          onPress={() => navigation.navigate('AddSubject')}
        >
          <Text style={tw`text-white font-bold text-[13px]`}>+ Add Subject</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#38BDF8" size="large" style={tw`mt-10`} />
      ) : (
        <>
          <FlatList
            data={subjects}
            keyExtractor={(item, index) => item._id || item.id || index.toString()}
            renderItem={renderSubjectCard}
            contentContainerStyle={tw`pb-5`}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchSubjects(1);
                }}
                tintColor="#38BDF8"
              />
            }
            ListEmptyComponent={
              <Text style={tw`text-slate-500 text-center mt-8`}>
                No subjects added yet. Click + Add Subject above!
              </Text>
            }
          />

          <View style={tw`flex-row justify-between items-center pt-3`}>
            <TouchableOpacity
              style={tw.style('py-2.5 px-[18px] rounded-lg', page <= 1 ? 'bg-slate-700' : 'bg-brand')}
              onPress={() => goToPage(page - 1)}
              disabled={page <= 1}
            >
              <Text style={tw`text-white font-bold`}>‹ Prev</Text>
            </TouchableOpacity>

            <Text style={tw`text-slate-300 text-[13px]`}>
              Page {page} of {totalPages}
            </Text>

            <TouchableOpacity
              style={tw.style('py-2.5 px-[18px] rounded-lg', page >= totalPages ? 'bg-slate-700' : 'bg-brand')}
              onPress={() => goToPage(page + 1)}
              disabled={page >= totalPages}
            >
              <Text style={tw`text-white font-bold`}>Next ›</Text>
            </TouchableOpacity>
          </View>

          <ReportButton />
        </>
      )}

      {showCoach && (
        <CoachMark
          target={coachTarget}
          title="Add a new subject"
          text="Tap here to add your course, class time, routine and target attendance. Your attendance will then be tracked here."
          onClose={closeCoach}
        />
      )}
    </View>
  );
}