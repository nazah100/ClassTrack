import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';

const DEFAULT_PLACE = 'University of Chittagong';

export default function CampusMap() {
  const [query, setQuery] = useState<string>(DEFAULT_PLACE);
  const [label, setLabel] = useState<string>(DEFAULT_PLACE);

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;

  const html = `<html><head><meta name="viewport" content="width=device-width, initial-scale=1"/><style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0}</style></head><body><iframe src="${embedUrl}" allowfullscreen></iframe></body></html>`;

  const goToMyLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission', 'Location permission dorkar');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = pos.coords;
      setQuery(`${latitude},${longitude}`);
      setLabel('My Location');
    } catch (e) {
      Alert.alert('Error', 'Location paoa gelo na');
    }
  };

  const showCampus = () => {
    setQuery(DEFAULT_PLACE);
    setLabel(DEFAULT_PLACE);
  };

  const openInMaps = () => {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`).catch(() =>
      Alert.alert('Error', 'Maps open kora gelo na')
    );
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Class Location</Text>
      <Text style={styles.sub}>{label}</Text>

      <View style={styles.map}>
        <WebView
          key={embedUrl}
          originWhitelist={['*']}
          javaScriptEnabled
          source={{ html, baseUrl: 'https://www.google.com' }}
        />
      </View>

      <View style={styles.row}>
        <TouchableOpacity style={[styles.btn, styles.blue]} onPress={showCampus}>
          <Text style={styles.btnText}>Campus</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.green]} onPress={goToMyLocation}>
          <Text style={styles.btnText}>My Location</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.red]} onPress={openInMaps}>
          <Text style={styles.btnText}>Open in Maps</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#1E293B', borderRadius: 12, padding: 14, marginVertical: 10 },
  title: { fontSize: 16, fontWeight: '700', color: '#F8FAFC' },
  sub: { color: '#94A3B8', marginBottom: 10, marginTop: 2 },
  map: { height: 220, borderRadius: 10, overflow: 'hidden', backgroundColor: '#0F172A' },
  row: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  blue: { backgroundColor: '#0284C7' },
  green: { backgroundColor: '#16A34A' },
  red: { backgroundColor: '#DC2626' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
});