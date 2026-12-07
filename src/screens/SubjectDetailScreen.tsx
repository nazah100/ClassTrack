import RiskPredictor from '../../components/RiskPredictor';
import StarRating from '../../components/StarRating';
import LectureVideo from '../../components/LectureVideo';
import CampusMap from '../../components/CampusMap';
import SubjectManager from '../../components/SubjectManager';
import GraphQLInsights from '../../components/GraphQLInsights';
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://localhost:5000';
const MIN_ATTENDANCE_TARGET = 75;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DayTime {
  startTime: string;
  endTime: string;
}

interface RoutineEntry {
  day: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  periods: number;
}

interface Subject {
  _id: string;
  name: string;
  code: string;
  totalClasses?: number;
  attendedClasses?: number;
  routineDays?: string[];
  routine?: RoutineEntry[];
  classTime?: string;
  duration?: number;
}

interface SubjectDetailScreenProps {
  route: {
    params: {
      subject: Subject;
    };
  };
  navigation: any;
}

/**
 * Converts 12-hour time to minutes after midnight.
 * Accepts examples:
 * 09:50 AM
 * 1:05 PM
 * 09:50am
 *
 * Does not accept 24-hour time such as 13:05.
 */
const parseTime = (time: string): number | null => {
  const match = time.trim().match(
    /^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i
  );

  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();

  if (period === 'AM') {
    hours = hours === 12 ? 0 : hours;
  } else {
    hours = hours === 12 ? 12 : hours + 12;
  }

  return hours * 60 + minutes;
};

const calculateSlot = (startTime: string, endTime: string) => {
  const start = parseTime(startTime);
  const end = parseTime(endTime);

  if (start === null || end === null || end <= start) {
    return null;
  }

  const durationMinutes = end - start;

  // 1 period = 45 minutes.
  // Use Math.round as requested.
  const periods = Math.max(1, Math.round(durationMinutes / 45));

  return {
    durationMinutes,
    periods,
  };
};

export default function SubjectDetailScreen({
  route,
  navigation,
}: any) {
  const subject: Subject = route.params.subject;

  const [totalClasses, setTotalClasses] = useState(
    String(subject.totalClasses ?? 0)
  );

  const [attendedClasses, setAttendedClasses] = useState(
    String(subject.attendedClasses ?? 0)
  );

  const initialRoutine: RoutineEntry[] = Array.isArray(subject.routine)
    ? subject.routine
    : [];

  const [selectedDays, setSelectedDays] = useState<string[]>(
    initialRoutine.length > 0
      ? initialRoutine.map((item) => item.day)
      : subject.routineDays?.length
        ? subject.routineDays
        : ['Sun', 'Tue']
  );

  const [dayTimes, setDayTimes] = useState<Record<string, DayTime>>(() => {
    const initial: Record<string, DayTime> = {};

    initialRoutine.forEach((item) => {
      initial[item.day] = {
        startTime: item.startTime,
        endTime: item.endTime,
      };
    });

    return initial;
  });

  const [saving, setSaving] = useState(false);
  const [marking, setMarking] = useState(false);

  const todayDay = DAYS[new Date().getDay()];
  const todayTimes = dayTimes[todayDay];

  const todayRoutine =
    selectedDays.includes(todayDay) && todayTimes
      ? calculateSlot(todayTimes.startTime, todayTimes.endTime)
      : null;

  const todayPeriods = todayRoutine?.periods ?? 0;

  const total = Number(totalClasses);
  const attended = Number(attendedClasses);

  const currentPercentage =
    total > 0 ? (attended / total) * 100 : 0;

  const percentageIfSkipped =
    total + todayPeriods > 0
      ? (attended / (total + todayPeriods)) * 100
      : 0;

  const toggleDay = (day: string) => {
    setSelectedDays((previous) =>
      previous.includes(day)
        ? previous.filter((item) => item !== day)
        : [...previous, day]
    );
  };

  const updateDayTime = (
    day: string,
    field: keyof DayTime,
    value: string
  ) => {
    setDayTimes((previous) => ({
      ...previous,
      [day]: {
        startTime: previous[day]?.startTime ?? '',
        endTime: previous[day]?.endTime ?? '',
        [field]: value,
      },
    }));
  };

  const handleSaveRoutine = async () => {
    const parsedTotal = Number(totalClasses);
    const parsedAttended = Number(attendedClasses);

    if (
      totalClasses.trim() === '' ||
      attendedClasses.trim() === '' ||
      !Number.isInteger(parsedTotal) ||
      !Number.isInteger(parsedAttended) ||
      parsedTotal < 0 ||
      parsedAttended < 0
    ) {
      Alert.alert(
        'Invalid Class Count',
        'Please enter valid non-negative whole numbers.'
      );
      return;
    }

    if (parsedAttended > parsedTotal) {
      Alert.alert(
        'Invalid Class Count',
        'Attended classes cannot be greater than total classes.'
      );
      return;
    }

    if (selectedDays.length === 0) {
      Alert.alert(
        'Routine Required',
        'Please select at least one class day.'
      );
      return;
    }

    const routine: RoutineEntry[] = [];

    for (const day of selectedDays) {
      const times = dayTimes[day];

      if (!times?.startTime?.trim() || !times?.endTime?.trim()) {
        Alert.alert(
          'Time Required',
          `Please enter both start and end times for ${day}.`
        );
        return;
      }

      const slot = calculateSlot(times.startTime, times.endTime);

      if (!slot) {
        Alert.alert(
          'Invalid Time',
          `Please enter valid 12-hour times for ${day}.\n\nExample: 09:50 AM to 10:40 AM`
        );
        return;
      }

      routine.push({
        day,
        startTime: times.startTime.trim(),
        endTime: times.endTime.trim(),
        durationMinutes: slot.durationMinutes,
        periods: slot.periods,
      });
    }

    setSaving(true);

    try {
      const token = await AsyncStorage.getItem('userToken');

      const firstRoutine = routine[0];

      const updateData = {
        totalClasses: parsedTotal,
        attendedClasses: parsedAttended,
        routineDays: selectedDays,
        routine,
        classTime: firstRoutine?.startTime ?? subject.classTime ?? '10:00 AM',
        duration: firstRoutine?.durationMinutes ?? subject.duration ?? 45,
      };

      const response = await fetch(
        `${API_BASE_URL}/api/subjects/update/${subject._id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updateData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Update Failed',
          data.message || 'Could not update subject routine.'
        );
        return;
      }

      Alert.alert(
        'Success',
        'Subject routine and attendance details updated successfully!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Save Routine Error:', error);
      Alert.alert('Network Error', 'Could not connect to the server.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPresent = () => {
    if (!selectedDays.includes(todayDay)) {
      Alert.alert(
        'No Class Today',
        `${subject.name} is not scheduled for today.`
      );
      return;
    }

    if (!todayRoutine) {
      Alert.alert(
        'Routine Incomplete',
        'Please enter a valid start and end time for today, then save the routine.'
      );
      return;
    }

    navigation.navigate('MainTabs', {
      screen: 'Attendance',
      params: {
        subject: subject.code,
        subjectId: subject._id,
        duration: todayRoutine.durationMinutes,
        periods: todayRoutine.periods,
        day: todayDay,
      },
    });
  };

  const handleMarkAbsent = async () => {
    if (!selectedDays.includes(todayDay)) {
      Alert.alert(
        'No Class Today',
        `${subject.name} is not scheduled for today.`
      );
      return;
    }

    if (!todayRoutine) {
      Alert.alert(
        'Routine Incomplete',
        'Please enter a valid routine for today first.'
      );
      return;
    }

    Alert.alert(
      'Mark Absent?',
      `Mark yourself absent for today's ${todayRoutine.periods} period(s)?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Mark Absent',
          style: 'destructive',
          onPress: async () => {
            setMarking(true);

            try {
              const token = await AsyncStorage.getItem('userToken');

              const updatedTotal = total + todayRoutine.periods;

              const response = await fetch(
                `${API_BASE_URL}/api/subjects/update/${subject._id}`,
                {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({
                    totalClasses: updatedTotal,
                    attendedClasses: attended,
                  }),
                }
              );

              const data = await response.json();

              if (!response.ok) {
                Alert.alert(
                  'Update Failed',
                  data.message || 'Could not update attendance.'
                );
                return;
              }

              setTotalClasses(String(updatedTotal));

              Alert.alert(
                'Absent Recorded',
                `Today's ${todayRoutine.periods} period(s) have been added to total classes.`
              );
            } catch (error) {
              console.error('Mark Absent Error:', error);
              Alert.alert('Network Error', 'Could not connect to the server.');
            } finally {
              setMarking(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        <Text style={styles.subjectName}>{subject.name}</Text>
        <Text style={styles.subjectCode}>{subject.code}</Text>

        <Text style={styles.percentage}>
          {currentPercentage.toFixed(1)}%
        </Text>

        <Text style={styles.percentageLabel}>Current Attendance</Text>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(currentPercentage, 100)}%`,
                backgroundColor:
                  currentPercentage >= MIN_ATTENDANCE_TARGET
                    ? '#22C55E'
                    : '#F97316',
              },
            ]}
          />
        </View>

        <Text style={styles.attendanceSummary}>
          Attended: {attended} / {total} classes
        </Text>
      </View>

      <GraphQLInsights subjectId={subject._id} />
      <RiskPredictor subjectId={subject._id} />
      <StarRating subjectId={subject._id} />
      <LectureVideo subjectId={subject._id} />
      <CampusMap />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Attendance Information</Text>

        <Text style={styles.label}>Total Classes</Text>
        <TextInput
          style={styles.input}
          value={totalClasses}
          onChangeText={setTotalClasses}
          keyboardType="number-pad"
          placeholder="Enter total classes"
          placeholderTextColor="#94A3B8"
        />

        <Text style={styles.label}>Attended Classes</Text>
        <TextInput
          style={styles.input}
          value={attendedClasses}
          onChangeText={setAttendedClasses}
          keyboardType="number-pad"
          placeholder="Enter attended classes"
          placeholderTextColor="#94A3B8"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Weekly Class Routine</Text>

        <Text style={styles.helperText}>
          Select your class days. Enter one continuous class slot for each
          selected day. Use 12-hour format, such as 09:50 AM or 01:05 PM.
        </Text>

        {DAYS.map((day) => {
          const isSelected = selectedDays.includes(day);
          const times = dayTimes[day] ?? {
            startTime: '',
            endTime: '',
          };

          const slot = isSelected
            ? calculateSlot(times.startTime, times.endTime)
            : null;

          return (
            <View key={day} style={styles.dayCard}>
              <TouchableOpacity
                style={styles.dayHeader}
                onPress={() => toggleDay(day)}
              >
                <View
                  style={[
                    styles.dayCheckbox,
                    isSelected && styles.dayCheckboxSelected,
                  ]}
                >
                  {isSelected && <Text style={styles.checkmark}>✓</Text>}
                </View>

                <Text style={styles.dayText}>{day}</Text>

                {day === todayDay && (
                  <Text style={styles.todayBadge}>TODAY</Text>
                )}
              </TouchableOpacity>

              {isSelected && (
                <View style={styles.timeInputs}>
                  <View style={styles.timeInputGroup}>
                    <Text style={styles.timeLabel}>Start Time</Text>
                    <TextInput
                      style={styles.timeInput}
                      value={times.startTime}
                      onChangeText={(value) =>
                        updateDayTime(day, 'startTime', value)
                      }
                      placeholder="09:50 AM"
                      placeholderTextColor="#64748B"
                      autoCapitalize="characters"
                    />
                  </View>

                  <View style={styles.timeInputGroup}>
                    <Text style={styles.timeLabel}>End Time</Text>
                    <TextInput
                      style={styles.timeInput}
                      value={times.endTime}
                      onChangeText={(value) =>
                        updateDayTime(day, 'endTime', value)
                      }
                      placeholder="10:35 AM"
                      placeholderTextColor="#64748B"
                      autoCapitalize="characters"
                    />
                  </View>

                  {slot ? (
                    <Text style={styles.slotInfo}>
                      {slot.durationMinutes} minutes · {slot.periods}{' '}
                      {slot.periods === 1 ? 'period' : 'periods'}
                    </Text>
                  ) : (
                    <Text style={styles.slotError}>
                      Enter valid start and end times.
                    </Text>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Attendance</Text>

        {selectedDays.includes(todayDay) && todayRoutine ? (
          <>
            <Text style={styles.todayInfo}>
              Today's class: {todayTimes.startTime} – {todayTimes.endTime}
            </Text>

            <Text style={styles.todayInfo}>
              Duration: {todayRoutine.durationMinutes} minutes (
              {todayPeriods} {todayPeriods === 1 ? 'period' : 'periods'})
            </Text>

            <TouchableOpacity
              style={styles.presentButton}
              onPress={handleMarkPresent}
            >
              <Text style={styles.actionButtonText}>Mark Present</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.absentButton}
              onPress={handleMarkAbsent}
              disabled={marking}
            >
              {marking ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.actionButtonText}>Mark Absent</Text>
              )}
            </TouchableOpacity>

            <Text
              style={[
                styles.predictionText,
                percentageIfSkipped < MIN_ATTENDANCE_TARGET &&
                  styles.predictionWarning,
              ]}
            >
              If you skip today, attendance becomes{' '}
              {percentageIfSkipped.toFixed(1)}%.
            </Text>
          </>
        ) : (
          <Text style={styles.noClassText}>
            No valid class routine is configured for today ({todayDay}).
          </Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.saveButton}
        onPress={handleSaveRoutine}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveButtonText}>Save Routine & Details</Text>
        )}
      </TouchableOpacity>
      <SubjectManager subject={subject} navigation={navigation} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0F172A',
    padding: 16,
    paddingBottom: 32,
  },

  headerCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },

  subjectName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  subjectCode: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 4,
  },

  percentage: {
    color: '#38BDF8',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 16,
  },

  percentageLabel: {
    color: '#CBD5E1',
    fontSize: 13,
    marginBottom: 12,
  },

  progressBackground: {
    width: '100%',
    height: 10,
    backgroundColor: '#334155',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
  },

  attendanceSummary: {
    color: '#CBD5E1',
    marginTop: 10,
    fontSize: 13,
  },

  section: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 14,
  },

  label: {
    color: '#CBD5E1',
    fontSize: 14,
    marginBottom: 8,
    marginTop: 8,
  },

  input: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
  },

  helperText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },

  dayCard: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    marginBottom: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },

  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  dayCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  dayCheckboxSelected: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },

  checkmark: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },

  dayText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },

  todayBadge: {
    color: '#38BDF8',
    backgroundColor: '#082F49',
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 'auto',
  },

  timeInputs: {
    marginTop: 12,
  },

  timeInputGroup: {
    marginBottom: 10,
  },

  timeLabel: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 5,
  },

  timeInput: {
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
  },

  slotInfo: {
    color: '#4ADE80',
    fontSize: 12,
    marginTop: 4,
  },

  slotError: {
    color: '#F87171',
    fontSize: 12,
    marginTop: 4,
  },

  todayInfo: {
    color: '#CBD5E1',
    fontSize: 14,
    marginBottom: 8,
  },

  presentButton: {
    backgroundColor: '#16A34A',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },

  absentButton: {
    backgroundColor: '#DC2626',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },

  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  predictionText: {
    color: '#4ADE80',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },

  predictionWarning: {
    color: '#F87171',
  },

  noClassText: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
  },

  saveButton: {
    backgroundColor: '#0284C7',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});