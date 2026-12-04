import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
  Linking,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://localhost:5000';

type UploadedFile = {
  _id: string;
  originalName: string;
  url: string;
  mimeType?: string;
  size?: number;
  createdAt?: string;
};

const uploadFile = (
  url: string,
  token: string | null,
  file: DocumentPicker.DocumentPickerAsset
): Promise<{ ok: boolean; status: number; data: any }> =>
  new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('document', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || 'application/octet-stream',
    } as any);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.onload = () => {
      let data: any = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch (e) {}
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data });
    };
    xhr.onerror = () => reject(new Error('Network request failed'));
    xhr.ontimeout = () => reject(new Error('Upload timeout'));
    xhr.timeout = 60000;
    xhr.send(formData);
  });

export default function DocumentUploadScreen() {
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const getToken = () => AsyncStorage.getItem('userToken');

  const loadFiles = useCallback(async () => {
    setLoadingList(true);
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE_URL}/api/uploads`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) setFiles(data);
    } catch (e) {
      console.log('Load files error:', e);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick document.');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      Alert.alert('Notice', 'Please select a document or image first.');
      return;
    }

    setUploading(true);
    try {
      const token = await getToken();
      const { ok, data } = await uploadFile(`${API_BASE_URL}/api/uploads`, token, selectedFile);

      if (ok) {
        Alert.alert('Success 🎉', 'File cloud-e upload hoyeche!');
        setSelectedFile(null);
        loadFiles();
      } else {
        Alert.alert('Upload Failed', data?.message || 'Something went wrong.');
      }
    } catch (error) {
      console.log('Upload error:', error);
      Alert.alert('Error', 'Upload error: ' + String(error));
    } finally {
      setUploading(false);
    }
  };
  const confirmDelete = (file: UploadedFile) => {
    Alert.alert('Delete?', file.originalName, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await getToken();
            const res = await fetch(`${API_BASE_URL}/api/uploads/${file._id}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              setFiles((prev) => prev.filter((f) => f._id !== file._id));
            } else {
              Alert.alert('Error', 'Delete kora gelo na');
            }
          } catch (e) {
            Alert.alert('Error', 'Server connection error');
          }
        },
      },
    ]);
  };

  const isImage = (f: UploadedFile) => !!f.mimeType && f.mimeType.startsWith('image/');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.title}>📄 My Documents</Text>
          <Text style={styles.subtitle}>Class note, certificate ba jekono PDF/image cloud-e save korun</Text>

          <TouchableOpacity style={styles.pickBtn} onPress={handlePickDocument}>
            <Text style={styles.pickBtnText}>
              {selectedFile ? 'Change File' : 'Choose Document / Image'}
            </Text>
          </TouchableOpacity>

          {selectedFile && (
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>Selected: {selectedFile.name}</Text>
              {selectedFile.size ? (
                <Text style={styles.fileSize}>Size: {(selectedFile.size / 1024).toFixed(1)} KB</Text>
              ) : null}
            </View>
          )}

          <TouchableOpacity
            style={[styles.uploadBtn, (!selectedFile || uploading) && styles.disabledBtn]}
            onPress={handleUpload}
            disabled={!selectedFile || uploading}
          >
            {uploading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.uploadBtnText}>Upload</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.listCard}>
          <Text style={styles.listTitle}>My Files ({files.length})</Text>
          {loadingList && <ActivityIndicator color="#38bdf8" />}
          {!loadingList && files.length === 0 && <Text style={styles.empty}>Kono file upload kora nai</Text>}

          {files.map((f) => (
            <View key={f._id} style={styles.fileRow}>
              {isImage(f) ? (
                <Image source={{ uri: f.url }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.pdfThumb]}>
                  <Text style={styles.pdfText}>PDF</Text>
                </View>
              )}

              <View style={styles.fileMeta}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {f.originalName}
                </Text>
                <Text style={styles.rowSub}>
                  {f.size ? `${(f.size / 1024).toFixed(0)} KB` : ''}
                  {f.createdAt ? `  ·  ${new Date(f.createdAt).toLocaleDateString()}` : ''}
                </Text>
              </View>

              <TouchableOpacity onPress={() => Linking.openURL(f.url)} style={styles.iconBtn}>
                <Text style={styles.open}>Open</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmDelete(f)} style={styles.iconBtn}>
                <Text style={styles.del}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  scroll: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: '#1e293b', padding: 24, borderRadius: 16, borderWidth: 1, borderColor: '#334155' },
  title: { color: '#ffffff', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 6 },
  subtitle: { color: '#94a3b8', fontSize: 13, textAlign: 'center', marginBottom: 20 },
  pickBtn: { backgroundColor: '#334155', padding: 14, borderRadius: 10, alignItems: 'center', marginBottom: 16 },
  pickBtnText: { color: '#38bdf8', fontWeight: 'bold', fontSize: 14 },
  fileInfo: { backgroundColor: '#0f172a', padding: 12, borderRadius: 8, marginBottom: 16 },
  fileName: { color: '#f8fafc', fontSize: 13, fontWeight: '500' },
  fileSize: { color: '#64748b', fontSize: 12, marginTop: 4 },
  uploadBtn: { backgroundColor: '#0284c7', padding: 16, borderRadius: 10, alignItems: 'center' },
  disabledBtn: { opacity: 0.5 },
  uploadBtnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },

  listCard: { backgroundColor: '#1e293b', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#334155', marginTop: 16 },
  listTitle: { color: '#ffffff', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  empty: { color: '#64748b', fontSize: 13 },
  fileRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f172a', borderRadius: 10, padding: 8, marginBottom: 8 },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#334155' },
  pdfThumb: { alignItems: 'center', justifyContent: 'center' },
  pdfText: { color: '#f87171', fontWeight: 'bold', fontSize: 12 },
  fileMeta: { flex: 1, marginLeft: 10 },
  rowName: { color: '#f8fafc', fontSize: 13, fontWeight: '600' },
  rowSub: { color: '#64748b', fontSize: 11, marginTop: 2 },
  iconBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  open: { color: '#38bdf8', fontWeight: 'bold', fontSize: 12 },
  del: { color: '#f87171', fontWeight: 'bold', fontSize: 14 },
});