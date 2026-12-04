import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import tw from '../tw';

// USB mode: keep `adb reverse tcp:5000 tcp:5000` running
const API_BASE_URL = 'http://localhost:5000';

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
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    if (!isLogin && usernameStatus === 'taken') {
      Alert.alert('Error', 'This username is already taken. Please choose another.');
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
          `We sent a verification link to ${email.trim()}. Check your inbox or spam folder, click the link, then log in.`,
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
        'Could not connect to the server. Check that the backend is running and that adb reverse is set up.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={tw`flex-1`}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={tw`grow p-5 justify-center bg-slate-900`}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={tw`text-[26px] font-bold text-white mb-5 text-center`}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </Text>

        {!isLogin && (
          <>
            <TextInput
              style={tw`bg-slate-800 text-white p-3.5 rounded-lg mb-3`}
              placeholder="Username"
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              value={name}
              onChangeText={setName}
            />
            {usernameStatus === 'checking' && (
              <Text style={tw`text-slate-400 text-[13px] -mt-1.5 mb-2.5`}>Checking...</Text>
            )}
            {usernameStatus === 'available' && (
              <Text style={tw`text-green-500 text-[13px] -mt-1.5 mb-2.5`}>
                ✓ Username available
              </Text>
            )}
            {usernameStatus === 'taken' && (
              <Text style={tw`text-red-500 text-[13px] -mt-1.5 mb-2.5`}>
                ✗ Username already taken
              </Text>
            )}
          </>
        )}

        {!isLogin && (
          <TextInput
            style={tw`bg-slate-800 text-white p-3.5 rounded-lg mb-3`}
            placeholder="Phone Number (optional)"
            placeholderTextColor="#94a3b8"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        )}

        <TextInput
          style={tw`bg-slate-800 text-white p-3.5 rounded-lg mb-3`}
          placeholder="Email"
          placeholderTextColor="#94a3b8"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={tw`bg-slate-800 text-white p-3.5 rounded-lg mb-3`}
          placeholder="Password"
          placeholderTextColor="#94a3b8"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {!isLogin && (
          <>
            <Text style={tw`text-slate-400 text-sm mb-2 mt-1`}>Select Role:</Text>
            <View style={tw`flex-row justify-between mb-5`}>
              <TouchableOpacity
                style={tw.style(
                  'flex-1 py-3 mx-1 rounded-lg items-center',
                  role === 'student' ? 'bg-sky-600' : 'bg-slate-700'
                )}
                onPress={() => setRole('student')}
              >
                <Text style={tw.style('font-bold', role === 'student' ? 'text-white' : 'text-slate-300')}>
                  Student
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={tw.style(
                  'flex-1 py-3 mx-1 rounded-lg items-center',
                  role === 'teacher' ? 'bg-sky-600' : 'bg-slate-700'
                )}
                onPress={() => setRole('teacher')}
              >
                <Text style={tw.style('font-bold', role === 'teacher' ? 'text-white' : 'text-slate-300')}>
                  Teacher
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <TouchableOpacity
          style={tw`bg-sky-600 p-3.5 rounded-lg items-center mt-2.5`}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={tw`text-white font-bold text-base`}>{isLogin ? 'Login' : 'Register'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setIsLogin(!isLogin);
            setUsernameStatus('idle');
          }}
        >
          <Text style={tw`text-sky-400 mt-4 text-center`}>
            {isLogin
              ? "Don't have an account? Register"
              : 'Already have an account? Login'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}