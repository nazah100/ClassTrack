import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const LIMIT = 5;

interface HistoryItem {
  _id: string;
  subjectId?: {
    name: string;
    code: string;
  };
  status: string;
  weight: number;
  date: string;
}

export default function AttendanceHistoryScreen() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [all, setAll] = useState<HistoryItem[] | null>(null); // backend array dile
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHistory = async (p: number = 1) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch(
        `https://ancient-outing-avatar.ngrok-free.dev/api/attendance/history?page=${p}&limit=${LIMIT}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (!response.ok) return;

      if (Array.isArray(data)) {
        // Backend ekhono shob record dey: app-e page kora hobe
        const tp = Math.max(1, Math.ceil(data.length / LIMIT));
        const safe = Math.min(p, tp);
        setAll(data);
        setTotalPages(tp);
        setPage(safe);
        setHistory(data.slice((safe - 1) * LIMIT, safe * LIMIT));
      } else {
        // Backend pagination support kore: { data, page, totalPages }
        setAll(null);
        setHistory(data.data || []);
        setTotalPages(data.totalPages || 1);
        setPage(data.page || p);
      }
    } catch (error) {
      console.log('Error fetching history:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchHistory(1);
    }, [])
  );

  const goToPage = (p: number) => {
    if (p < 1 || p > totalPages) return;
    if (all) {
      setPage(p);
      setHistory(all.slice((p - 1) * LIMIT, p * LIMIT));
    } else {
      fetchHistory(p);
    }
  };

  const renderCard = ({ item }: { item: HistoryItem }) => {
    const formattedDate = new Date(item.date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.subjectCode}>
            {item.subjectId?.code || 'CSE'} - {item.subjectId?.name || 'Subject'}
          </Text>
          <Text style={[styles.statusBadge, item.status === 'Present' ? styles.present : styles.absent]}>
            {item.status} (+{item.weight})
          </Text>
        </View>
        <Text style={styles.dateText}>📅 {formattedDate}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📜 Attendance History</Text>

      {loading ? (
        <ActivityIndicator color="#38BDF8" size="large" style={{ marginTop: 40 }} />
      ) : (
        <>
          <FlatList
            data={history}
            keyExtractor={(item) => item._id}
            renderItem={renderCard}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchHistory(1);
                }}
                tintColor="#38BDF8"
              />
            }
            ListEmptyComponent={
              <Text style={styles.emptyText}>No attendance records found!</Text>
            }
          />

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
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 20,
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
    alignItems: 'center',
    marginBottom: 8,
  },
  subjectCode: {
    color: '#F8FAFC',
    fontWeight: 'bold',
    fontSize: 15,
    flex: 1,
  },
  statusBadge: {
    fontWeight: 'bold',
    fontSize: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  present: {
    backgroundColor: '#065F46',
    color: '#34D399',
  },
  absent: {
    backgroundColor: '#991B1B',
    color: '#F87171',
  },
  dateText: {
    color: '#94A3B8',
    fontSize: 12,
  },
  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 40,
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