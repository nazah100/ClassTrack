import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

// USB mode: adb reverse tcp:5000 tcp:5000 chalano thakte hobe
const API_BASE_URL = 'https://ancient-outing-avatar.ngrok-free.dev';

export default function AuthScreen({ navigation }: any) {
  const [isLogin, setIsLogin] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [loading, setLoading] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken'
  >('idle');

  // Real-time username check (debounce 500ms)
  useEffect(() => {
    if (isLogin) return;

    const u = name.trim();
    if (u.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/auth/check-username?u=${encodeURIComponent(u)}`
        );
        const data = await res.json();
        if (!cancelled) setUsernameStatus(data.available ? 'available' : 'taken');
      } catch {
        if (!cancelled) setUsernameStatus('idle');
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [name, isLogin]);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim() || (!isLogin && !name.trim())) {
      Alert.alert('Error', 'সবগুলো ফিল্ড পূরণ করুন');
      return;
    }

    if (!isLogin && usernameStatus === 'taken') {
      Alert.alert('Error', 'এই username আগে থেকেই আছে, অন্য একটি দিন');
      return;
    }

    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin
      ? { email: email.trim(), password }
      : {
          username: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          role: role === 'teacher' ? 'Teacher' : 'Student',
        };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      const serverMsg =
        typeof data?.message === 'string' ? data.message : 'Something went wrong';

      if (!response.ok) {
        Alert.alert(isLogin ? 'Login failed' : 'Registration failed', serverMsg);
        return;
      }

      if (isLogin) {
        if (data.token) {
          await AsyncStorage.setItem('userToken', data.token);
        }
        navigation.replace('MainTabs', { user: data.user, token: data.token });
      } else {
        Alert.alert(
          'Verify your email',
          `আমরা ${email.trim()} এ একটি verification link পাঠিয়েছি। Inbox বা Spam folder check করুন, link এ click করুন, তারপর login করুন।`,
          [
            {
              text: 'OK',
              onPress: () => {
                setIsLogin(true);
                setName('');
                setPhone('');
                setPassword('');
                setUsernameStatus('idle');
              },
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert(
        'Connection Error',
        'সার্ভারে কানেক্ট করা যাচ্ছে না। Backend চালু আছে কিনা এবং adb reverse করা আছে কিনা দেখুন।'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </Text>

        {!isLogin && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              value={name}
              onChangeText={setName}
            />
            {usernameStatus === 'checking' && (
              <Text style={styles.hintText}>Checking...</Text>
            )}
            {usernameStatus === 'available' && (
              <Text style={[styles.hintText, { color: '#22c55e' }]}>
                ✓ Username available
              </Text>
            )}
            {usernameStatus === 'taken' && (
              <Text style={[styles.hintText, { color: '#ef4444' }]}>
                ✗ Username আগে থেকেই আছে
              </Text>
            )}
          </>
        )}

        {!isLogin && (
          <TextInput
            style={styles.input}
            placeholder="Phone Number (optional)"
            placeholderTextColor="#94a3b8"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#94a3b8"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#94a3b8"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {!isLogin && (
          <>
            <Text style={styles.label}>Select Role:</Text>
            <View style={styles.roleContainer}>
              <TouchableOpacity
                style={[styles.roleBtn, role === 'student' && styles.activeRoleBtn]}
                onPress={() => setRole('student')}
              >
                <Text style={[styles.roleText, role === 'student' && styles.activeRoleText]}>
                  Student
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.roleBtn, role === 'teacher' && styles.activeRoleBtn]}
                onPress={() => setRole('teacher')}
              >
                <Text style={[styles.roleText, role === 'teacher' && styles.activeRoleText]}>
                  Teacher
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <TouchableOpacity
          style={styles.button}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>{isLogin ? 'Login' : 'Register'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setIsLogin(!isLogin);
            setUsernameStatus('idle');
          }}
        >
          <Text style={styles.linkText}>
            {isLogin
              ? "Don't have an account? Register"
              : 'Already have an account? Login'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, justifyContent: 'center', backgroundColor: '#0f172a' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#ffffff', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#1e293b', color: '#ffffff', padding: 14, borderRadius: 8, marginBottom: 12 },
  hintText: { color: '#94a3b8', fontSize: 13, marginTop: -6, marginBottom: 10 },
  label: { color: '#94a3b8', fontSize: 14, marginBottom: 8, marginTop: 4 },
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  roleBtn: { flex: 1, paddingVertical: 12, marginHorizontal: 4, borderRadius: 8, backgroundColor: '#334155', alignItems: 'center' },
  activeRoleBtn: { backgroundColor: '#0284c7' },
  roleText: { color: '#cbd5e1', fontWeight: 'bold' },
  activeRoleText: { color: '#ffffff' },
  button: { backgroundColor: '#0284c7', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 },
  linkText: { color: '#38bdf8', marginTop: 16, textAlign: 'center' },
});