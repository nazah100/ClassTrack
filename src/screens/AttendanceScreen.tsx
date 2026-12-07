import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isWithinCampus } from '../utils/geofence';
import LikeDislikeComponent from '../../components/LikeDislikeComponent';
import CommentSection from '../../components/CommentSection';
import { AnimatedCard } from '../../components/AnimatedCard';
import { AnimatedAlert } from '../../components/AnimatedAlert';
import SuccessCheck from '../../components/SuccessCheck';

interface Subject {
  _id: string;
  name: string;
  code: string;
  duration?: number;
}

type AlertBannerState = {
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
} | null;

export default function AttendanceScreen({ route, navigation }: any) {
  const params = route?.params || {};
  const [loading, setLoading] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(params.subjectId || '');
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [banner, setBanner] = useState<AlertBannerState>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('Attendance marked!');

  useEffect(() => {
    fetchSubjects();
    getCurrentLocation();
  }, []);

  const fetchSubjects = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch('http://localhost:5000/api/subjects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        setSubjects(data);
        if (data.length > 0 && !selectedSubjectId) {
          setSelectedSubjectId(data[0]._id);
        }
      }
    } catch (error) {
      console.log('Error fetching subjects:', error);
    }
  };

  const getCurrentLocation = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setBanner({
        message: 'Permission to access location was denied.',
        type: 'error',
      });
      Alert.alert('Permission Denied', 'Permission to access location was denied');
      return;
    }
    let location = await Location.getCurrentPositionAsync({});
    setUserLocation({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    });
  };

  const handleMarkAttendance = async () => {
    setBanner(null);

    if (!selectedSubjectId) {
      setBanner({ message: 'Please select a subject first!', type: 'warning' });
      Alert.alert('Error', 'Please select a subject first!');
      return;
    }

    if (!userLocation) {
      setBanner({ message: 'Fetching live GPS location. Please try again.', type: 'info' });
      Alert.alert('Error', 'Fetching live GPS location. Please try again.');
      getCurrentLocation();
      return;
    }

    // Geofencing Check
    const inCampus = isWithinCampus(userLocation.latitude, userLocation.longitude);
    if (!inCampus) {
      setBanner({ message: 'You are outside the campus boundary!', type: 'warning' });
      Alert.alert('Out of Range', 'You are outside the campus boundary!');
      return;
    }

    const duration = Number(params.duration) || 45;

    const periods = Math.max(
      1,
      Number(params.periods ?? params.incrementValue ?? Math.round(duration / 45))
    );

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch('http://localhost:5000/api/attendance/mark', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subjectId: selectedSubjectId,
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          duration,
          periods,
        }),
      });

      const data = await response.json();
      setLoading(false);

      if (response.ok) {
        const msg = data.message || 'Attendance marked successfully!';
        setBanner({ message: msg, type: 'success' });
        setSuccessMsg(msg);
        setShowSuccess(true); // ✓ animation, then History
      } else {
        const errMsg = data.message || 'Failed to mark attendance';
        setBanner({ message: errMsg, type: 'error' });
        Alert.alert('Error', errMsg);
      }
    } catch (error) {
      setLoading(false);
      setBanner({ message: 'Server or Network Error', type: 'error' });
      Alert.alert('Error', 'Server or Network Error');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#0F172A' }}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <AnimatedCard delay={0}>
          <Text style={styles.title}>📍 Automatic GPS Attendance</Text>

          <AnimatedAlert message={banner?.message ?? null} type={banner?.type ?? 'info'} />

          <Text style={styles.label}>Select Subject / Course:</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedSubjectId}
              onValueChange={(itemValue) => setSelectedSubjectId(itemValue)}
              dropdownIconColor="#38BDF8"
              style={{ color: '#FFFFFF' }}
            >
              {subjects.length > 0 ? (
                subjects.map((sub) => (
                  <Picker.Item key={sub._id} label={`${sub.name} (${sub.code})`} value={sub._id} />
                ))
              ) : (
                <Picker.Item label="No Subjects Found" value="" />
              )}
            </Picker>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleMarkAttendance} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>Mark Attendance</Text>
            )}
          </TouchableOpacity>
        </AnimatedCard>

        <AnimatedCard delay={120} style={styles.likeSection}>
          <Text style={styles.likeLabel}>Rate this Session:</Text>
          <LikeDislikeComponent />
        </AnimatedCard>

        <AnimatedCard delay={240}>
          <CommentSection />
        </AnimatedCard>
      </ScrollView>

      <SuccessCheck
        visible={showSuccess}
        message={successMsg}
        onDone={() => {
          setShowSuccess(false);
          navigation.navigate('History');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0F172A',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F8FAFC',
    textAlign: 'center',
    marginBottom: 25,
  },
  label: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 8,
  },
  pickerContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#0284C7',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  likeSection: {
    marginTop: 30,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 20,
  },
  likeLabel: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 10,
  },
});