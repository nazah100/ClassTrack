import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const LIMIT = 5;
const API = 'https://ancient-outing-avatar.ngrok-free.dev/api/subjects';

interface Subject {
  _id: string;
  id?: string;
  name: string;
  code: string;
  totalClasses: number;
  attendedClasses?: number;
}

// Backend response theke subject array ber kore
const extractList = (data: any): Subject[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.subjects)) return data.subjects;
  return [];
};

export default function DashboardScreen({ navigation }: any) {
  const [subjects, setSubjects] = useState<Subject[]>([]); // current page-er subject
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]); // banner stats-er jonno
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSubjects = async (p: number = 1) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Shob subject (Overall stats-er jonno)
      const allRes = await fetch(API, { headers });
      const allData = await allRes.json();
      const full = allRes.ok ? extractList(allData) : [];
      if (allRes.ok) setAllSubjects(full);

      // 2. Current page-er subject
      const res = await fetch(`${API}?page=${p}&limit=${LIMIT}`, { headers });
      const data = await res.json();
      if (!res.ok) return;

      if (Array.isArray(data)) {
        // Backend array dile app-e page kora hobe
        const tp = Math.max(1, Math.ceil(data.length / LIMIT));
        const safe = Math.min(p, tp);
        setTotalPages(tp);
        setPage(safe);
        setSubjects(data.slice((safe - 1) * LIMIT, safe * LIMIT));
      } else {
        // Server-side pagination: { data/subjects, page, totalPages }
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

  // Screen-e back ashlei Auto-Refresh hbe (1st page theke)
  useFocusEffect(
    useCallback(() => {
      fetchSubjects(1);
    }, [])
  );

  const goToPage = (p: number) => {
    if (p < 1 || p > totalPages) return;
    fetchSubjects(p);
  };

  // Overall Stat Calculation (shob subject theke)
  const totalClassesSum = allSubjects.reduce((acc, curr) => acc + (curr.totalClasses || 0), 0);
  const attendedClassesSum = allSubjects.reduce((acc, curr) => acc + (curr.attendedClasses || 0), 0);
  const overallPercentage =
    totalClassesSum > 0 ? Math.round((attendedClassesSum / totalClassesSum) * 100) : 0;

  const renderSubjectCard = ({ item }: { item: Subject }) => {
    const attended = item.attendedClasses || 0;
    const total = item.totalClasses || 0;
    const percentage = total > 0 ? Math.round((attended / total) * 100) : 0;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('SubjectDetail', { subject: item })}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.subjectCode}>{item.code}</Text>
          <Text style={styles.percentageText}>{percentage}%</Text>
        </View>
        <Text style={styles.subjectName}>{item.name}</Text>
        <Text style={styles.statText}>Total: {total} | Attended: {attended}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Upper Overall Percentage & Stats Banner */}
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Overall Attendance</Text>
        <Text style={styles.bannerPercentage}>{overallPercentage}%</Text>
        <Text style={styles.bannerSubtext}>
          Total Classes: {totalClassesSum} | Attended: {attendedClassesSum}
        </Text>
      </View>

      {/* Header and Add Subject Button */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Courses</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AddSubject')}
        >
          <Text style={styles.addButtonText}>+ Add Subject</Text>
        </TouchableOpacity>
      </View>

      {/* Subject List */}
      {loading ? (
        <ActivityIndicator color="#38BDF8" size="large" style={{ marginTop: 40 }} />
      ) : (
        <>
          <FlatList
            data={subjects}
            keyExtractor={(item, index) => item._id || item.id || index.toString()}
            renderItem={renderSubjectCard}
            contentContainerStyle={{ paddingBottom: 20 }}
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
              <Text style={styles.emptyText}>No subjects added yet. Click + Add Subject above!</Text>
            }
          />

          {/* Pagination Controls */}
          <View style={styles.pager}>
            <TouchableOpacity
              style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
              onPress={() => goToPage(page - 1)}
              disabled={page <= 1}
            >
              <Text style={styles.pageBtnText}>‹ Prev</Text>
            </TouchableOpacity>

            <Text style={styles.pageInfo}>
              Page {page} of {totalPages}
            </Text>

            <TouchableOpacity
              style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
              onPress={() => goToPage(page + 1)}
              disabled={page >= totalPages}
            >
              <Text style={styles.pageBtnText}>Next ›</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 20,
  },
  banner: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  bannerTitle: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  bannerPercentage: {
    color: '#F8FAFC',
    fontSize: 42,
    fontWeight: 'bold',
    marginVertical: 5,
  },
  bannerSubtext: {
    color: '#64748B',
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  subjectCode: {
    color: '#38BDF8',
    fontWeight: 'bold',
    fontSize: 16,
  },
  percentageText: {
    color: '#34D399',
    fontWeight: 'bold',
    fontSize: 18,
  },
  subjectName: {
    color: '#F8FAFC',
    fontSize: 14,
    marginBottom: 8,
  },
  statText: {
    color: '#94A3B8',
    fontSize: 12,
  },
  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 30,
  },
  pager: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
  },
  pageBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  pageBtnDisabled: {
    backgroundColor: '#334155',
  },
  pageBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  pageInfo: {
    color: '#CBD5E1',
    fontSize: 13,
  },
});