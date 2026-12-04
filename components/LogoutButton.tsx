import React from 'react';
import { TouchableOpacity, Text, Alert, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { navigationRef } from '../src/navigationRef';

export default function LogoutButton() {
  const handleLogout = () => {
    Alert.alert('Logout', 'Apni ki logout korte chan?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await AsyncStorage.removeItem('userToken');
          } catch (e) {}
          if (navigationRef.isReady()) {
            navigationRef.reset({ index: 0, routes: [{ name: 'Auth' }] });
          }
        },
      },
    ]);
  };

  return (
    <TouchableOpacity onPress={handleLogout} style={styles.btn}>
      <Text style={styles.text}>Logout</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { paddingHorizontal: 12, paddingVertical: 6 },
  text: { color: '#F87171', fontWeight: 'bold', fontSize: 14 },
});