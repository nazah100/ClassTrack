import React, { useState } from 'react';
import { Text, TouchableOpacity, Linking, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import tw from '../src/tw';

const API = 'http://localhost:5000';

export default function ReportButton() {
  const [busy, setBusy] = useState(false);

  const openReport = async () => {
    setBusy(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (!token) {
        Alert.alert('Error', 'Please log in again.');
        return;
      }
      await Linking.openURL(`${API}/api/reports/attendance.pdf?token=${encodeURIComponent(token)}`);
    } catch (e) {
      Alert.alert('Error', 'Could not open the report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <TouchableOpacity
      style={tw`bg-sky-600 rounded-xl py-3 px-4 items-center mt-4`}
      onPress={openReport}
      disabled={busy}
    >
      {busy ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={tw`text-white font-bold`}>📄 Download Attendance Report (PDF)</Text>
      )}
    </TouchableOpacity>
  );
}