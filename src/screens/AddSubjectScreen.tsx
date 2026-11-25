import React, { useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend URL (ngrok bodlale shudhu ekhane bodlao)
const API_BASE = 'https://ancient-outing-avatar.ngrok-free.dev';

// ---------- Reusable Dropdown ----------
type DropdownProps = {
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  onSelect: (v: string) => void;
};

function Dropdown({ label, value, options, placeholder, onSelect }: DropdownProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.dropdownBtn} onPress={() => setOpen(true)}>
        <Text style={value ? styles.dropdownValue : styles.dropdownPlaceholder}>
          {value || placeholder || 'Select'}
        </Text>
        <Text style={styles.dropdownArrow}>▼</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.optionRow, item === value && styles.optionRowActive]}
                  onPress={() => {
                    onSelect(item);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.optionText, item === value && styles.optionTextActive]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ---------- Dropdown options (fixed) ----------
const CLASS_TYPES = ['Theory', 'Lab', 'Tutorial'];
const TERM_TYPES = ['Year', 'Semester'];
const TERM_NUMBERS: Record<string, string[]> = {
  Year: ['1st', '2nd', '3rd', '4th'],
  Semester: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'],
};
const TARGETS = ['70%', '75%', '80%', '85%', '90%', '95%', '100%'];

export default function AddSubjectScreen({ navigation }: any) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [teacher, setTeacher] = useState('');
  const [totalClasses, setTotalClasses] = useState('');
  const [attendedClasses, setAttendedClasses] = useState('0');

  // Time picker
  const [classTime, setClassTime] = useState('10:40 AM');
  const [showTime, setShowTime] = useState(false);
  const [timeDate, setTimeDate] = useState(new Date());

  // Date picker (calendar)
  const [startDate, setStartDate] = useState(new Date());
  const [showDate, setShowDate] = useState(false);

  const [selectedDays, setSelectedDays] = useState<string[]>([]);

  const [classType, setClassType] = useState('Theory');
  const [termType, setTermType] = useState('Semester');
  const [termNumber, setTermNumber] = useState('');
  const [target, setTarget] = useState('75%');

  const daysList = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const onTimeChange = (event: any, selected?: Date) => {
    setShowTime(false);
    if (event.type === 'set' && selected) {
      setTimeDate(selected);
      setClassTime(
        selected.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
      );
    }
  };

  const onDateChange = (event: any, selected?: Date) => {
    setShowDate(false);
    if (event.type === 'set' && selected) {
      setStartDate(selected);
    }
  };

  const toggleDay = (day: string) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter((d) => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  const handleAddSubject = async () => {
    if (!name || !code || !totalClasses) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    const parsedTotal = Number(totalClasses) || 0;
    const parsedAttended = Number(attendedClasses) || 0;

    if (parsedAttended > parsedTotal) {
      Alert.alert('Error', 'Attended classes cannot be greater than total classes!');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch(`${API_BASE}/api/subjects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({
          name,
          code,
          totalClasses: parsedTotal,
          attendedClasses: parsedAttended,
          classTime,
          routineDays: selectedDays,
          teacher,
          classType,
          semester: termNumber ? `${termNumber} ${termType}` : '',
          targetPercentage: parseInt(target, 10),
          startDate: startDate.toISOString(),
        }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Subject added successfully!');
        navigation.goBack();
      } else {
        Alert.alert('Error', 'Failed to add subject');
      }
    } catch (error) {
      console.log('Add Subject Error:', error);
      Alert.alert('Error', 'Network or Server error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Subject Name</Text>
      <TextInput style={styles.input} placeholder="e.g. Computer Networks" placeholderTextColor="#64748B" value={name} onChangeText={setName} />

      <Text style={styles.label}>Subject Code</Text>
      <TextInput style={styles.input} placeholder="e.g. CSE510" placeholderTextColor="#64748B" value={code} onChangeText={setCode} />

      <Text style={styles.label}>Teacher Name</Text>
      <TextInput style={styles.input} placeholder="e.g. Dr. Rahim" placeholderTextColor="#64748B" value={teacher} onChangeText={setTeacher} />

      <Dropdown label="Class Type" value={classType} options={CLASS_TYPES} onSelect={setClassType} />

      <Dropdown
        label="Term Type"
        value={termType}
        options={TERM_TYPES}
        onSelect={(v) => {
          setTermType(v);
          setTermNumber('');
        }}
      />
      <Dropdown
        label={termType}
        value={termNumber}
        options={TERM_NUMBERS[termType]}
        placeholder={`Select ${termType.toLowerCase()}`}
        onSelect={setTermNumber}
      />

      <Dropdown label="Target Attendance" value={target} options={TARGETS} onSelect={setTarget} />

      <Text style={styles.label}>Total Classes</Text>
      <TextInput style={styles.input} placeholder="e.g. 33" keyboardType="numeric" placeholderTextColor="#64748B" value={totalClasses} onChangeText={setTotalClasses} />

      <Text style={styles.label}>Attended Classes So Far</Text>
      <TextInput style={styles.input} placeholder="e.g. 0 or 15" keyboardType="numeric" placeholderTextColor="#64748B" value={attendedClasses} onChangeText={setAttendedClasses} />

      <Text style={styles.label}>Start Date</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowDate(true)}>
        <Text style={{ color: '#FFF' }}>{startDate.toDateString()}</Text>
      </TouchableOpacity>
      {showDate && (
        <DateTimePicker value={startDate} mode="date" display="calendar" onChange={onDateChange} />
      )}

      <Text style={styles.label}>Class Time</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowTime(true)}>
        <Text style={{ color: '#FFF' }}>{classTime}</Text>
      </TouchableOpacity>
      {showTime && <DateTimePicker value={timeDate} mode="time" onChange={onTimeChange} />}

      <Text style={styles.label}>Select Class Days</Text>
      <View style={styles.daysContainer}>
        {daysList.map((day) => (
          <TouchableOpacity
            key={day}
            style={[styles.dayChip, selectedDays.includes(day) && styles.selectedDayChip]}
            onPress={() => toggleDay(day)}
          >
            <Text style={[styles.dayText, selectedDays.includes(day) && styles.selectedDayText]}>{day}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleAddSubject}>
        <Text style={styles.saveBtnText}>Save Subject</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#0F172A', flexGrow: 1 },
  label: { color: '#F8FAFC', marginBottom: 6, fontWeight: 'bold' },
  input: { backgroundColor: '#1E293B', color: '#FFF', padding: 12, borderRadius: 8, marginBottom: 16, borderWidth: 1, borderColor: '#334155' },
  daysContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  dayChip: { backgroundColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#334155' },
  selectedDayChip: { backgroundColor: '#0284C7', borderColor: '#38BDF8' },
  dayText: { color: '#94A3B8', fontWeight: 'bold' },
  selectedDayText: { color: '#FFFFFF' },
  saveBtn: { backgroundColor: '#16A34A', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },

  dropdownBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  dropdownValue: { color: '#FFF' },
  dropdownPlaceholder: { color: '#64748B' },
  dropdownArrow: { color: '#94A3B8', fontSize: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  modalBox: { backgroundColor: '#1E293B', borderRadius: 12, padding: 16, maxHeight: '70%' },
  modalTitle: { color: '#F8FAFC', fontWeight: 'bold', fontSize: 16, marginBottom: 10 },
  optionRow: { paddingVertical: 12, paddingHorizontal: 10, borderRadius: 8 },
  optionRowActive: { backgroundColor: '#0284C7' },
  optionText: { color: '#CBD5E1' },
  optionTextActive: { color: '#FFF', fontWeight: 'bold' },
});