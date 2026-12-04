import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://localhost:5000';
const CLASS_TYPES = ['Theory', 'Lab', 'Tutorial'];

type Props = { subject: any; navigation: any };

export default function SubjectManager({ subject, navigation }: Props) {
  const [name, setName] = useState<string>(subject.name || '');
  const [code, setCode] = useState<string>(subject.code || '');
  const [teacher, setTeacher] = useState<string>(subject.teacher || '');
  const [classType, setClassType] = useState<string>(subject.classType || 'Theory');
  const [target, setTarget] = useState<string>(String(subject.targetPercentage ?? 75));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const saveChanges = async () => {
    if (!name.trim() || !code.trim()) {
      Alert.alert('Missing info', 'Subject name and code cannot be empty.');
      return;
    }
    const t = Number(target);
    if (!Number.isFinite(t) || t < 1 || t > 100) {
      Alert.alert('Invalid target', 'Target attendance must be between 1 and 100.');
      return;
    }

    setSaving(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${API_BASE_URL}/api/subjects/${subject._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim(),
          teacher: teacher.trim(),
          classType,
          targetPercentage: t,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        Alert.alert('Saved', 'Subject details updated.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
      } else {
        Alert.alert('Update failed', data.message || 'Something went wrong.');
      }
    } catch (e) {
      Alert.alert('Network error', 'Could not connect to the server.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete subject?',
      `"${subject.name}" and all its attendance history and ratings will be permanently deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const token = await AsyncStorage.getItem('userToken');
              const res = await fetch(`${API_BASE_URL}/api/subjects/${subject._id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
              });
              if (res.ok) {
                try {
                  await AsyncStorage.multiRemove([
                    `lectureVideos:${subject._id}`,
                    `lectureVideo:${subject._id}`,
                  ]);
                } catch (e) {}
                navigation.goBack();
              } else {
                const data = await res.json();
                Alert.alert('Delete failed', data.message || 'Something went wrong.');
              }
            } catch (e) {
              Alert.alert('Network error', 'Could not connect to the server.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Manage Subject</Text>
      <Text style={styles.hint}>Fix a wrong name, code or teacher, or delete this subject.</Text>

      <Text style={styles.label}>Subject Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholderTextColor="#64748B" />

      <Text style={styles.label}>Subject Code</Text>
      <TextInput style={styles.input} value={code} onChangeText={setCode} autoCapitalize="characters" placeholderTextColor="#64748B" />

      <Text style={styles.label}>Teacher Name</Text>
      <TextInput style={styles.input} value={teacher} onChangeText={setTeacher} placeholder="e.g. Dr. Rahim" placeholderTextColor="#64748B" />

      <Text style={styles.label}>Class Type</Text>
      <View style={styles.chips}>
        {CLASS_TYPES.map((t) => (
          <TouchableOpacity key={t} style={[styles.chip, classType === t && styles.chipActive]} onPress={() => setClassType(t)}>
            <Text style={[styles.chipText, classType === t && styles.chipTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Target Attendance (%)</Text>
      <TextInput
        style={styles.input}
        value={target}
        onChangeText={setTarget}
        keyboardType="number-pad"
        placeholderTextColor="#64748B"
      />

      <TouchableOpacity style={[styles.saveBtn, saving && styles.disabled]} onPress={saveChanges} disabled={saving}>
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Changes</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={[styles.deleteBtn, deleting && styles.disabled]} onPress={confirmDelete} disabled={deleting}>
        {deleting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Delete Subject</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 24 },
  title: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  hint: { color: '#94A3B8', fontSize: 12, marginTop: 4, marginBottom: 8 },
  label: { color: '#CBD5E1', fontSize: 14, marginTop: 10, marginBottom: 6 },
  input: { backgroundColor: '#0F172A', color: '#FFFFFF', borderWidth: 1, borderColor: '#334155', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#334155', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  chipActive: { backgroundColor: '#0284C7', borderColor: '#38BDF8' },
  chipText: { color: '#94A3B8', fontWeight: 'bold' },
  chipTextActive: { color: '#FFFFFF' },
  saveBtn: { backgroundColor: '#16A34A', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 18 },
  deleteBtn: { backgroundColor: '#DC2626', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  disabled: { opacity: 0.6 },
});