import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';

const API_BASE_URL = 'https://ancient-outing-avatar.ngrok-free.dev';

const RegisterScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleVerifyPhone = () => {
    if (!phone || phone.length < 10) {
      Alert.alert('Error', 'দয়া করে একটি সঠিক ফোন নম্বর লিখুন!');
      return;
    }

    Alert.alert(
      'OTP Verification',
      'আপনার নম্বরে একটি ওটিপি পাঠানো হয়েছে। টেস্ট ওটিপি কোডটি দিন: 1234',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify (1234)',
          onPress: () => {
            setIsPhoneVerified(true);
            Alert.alert('Success 🎉', 'ফোন নম্বর সফলভাবে ভেরিফাই হয়েছে!');
          },
        },
      ]
    );
  };

  const handleRegister = async () => {
    if (!name || !email || !phone || !password) {
      Alert.alert('Error', 'সবগুলো ফিল্ড পূরণ করুন');
      return;
    }

    if (!isPhoneVerified) {
      Alert.alert('Warning ⚠️', 'রেজিস্ট্রেশন করার আগে দয়া করে ফোন নম্বরটি ভেরিফাই করুন!');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role })
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'রেজিস্ট্রেশন সফল হয়েছে! লগইন করুন।', [
          { text: 'OK', onPress: () => navigation.navigate('Login') }
        ]);
      } else {
        Alert.alert('Error', data.message || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে');
      }
    } catch (error) {
      Alert.alert('Error', 'সার্ভারে কানেক্ট করা যাচ্ছে না। IP ও Wi-Fi চেক করুন।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>

      <TextInput
        style={styles.input}
        placeholder="Full Name"
        placeholderTextColor="#94a3b8"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#94a3b8"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      {/* --- ফোন নম্বর ও ভেরিফিকেশন সেকশন --- */}
      <View style={styles.phoneContainer}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="Phone Number"
          placeholderTextColor="#94a3b8"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <TouchableOpacity 
          style={[styles.verifyBtn, isPhoneVerified && styles.verifiedBtn]} 
          onPress={handleVerifyPhone}
        >
          <Text style={styles.verifyBtnText}>
            {isPhoneVerified ? 'Verified ✅' : 'Verify'}
          </Text>
        </TouchableOpacity>
      </View>
      {/* ---------------------------------- */}

      <TextInput
        style={[styles.input, { marginTop: 12 }]}
        placeholder="Password"
        placeholderTextColor="#94a3b8"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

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

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.linkText}>Already have an account? Login</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#0f172a' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#ffffff', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#1e293b', color: '#ffffff', padding: 14, borderRadius: 8, marginBottom: 12 },
  phoneContainer: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 4 },
  verifyBtn: { backgroundColor: '#334155', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  verifiedBtn: { backgroundColor: '#16a34a' },
  verifyBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  label: { color: '#94a3b8', fontSize: 14, marginBottom: 8, marginTop: 4 },
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  roleBtn: { flex: 1, paddingVertical: 12, marginHorizontal: 4, borderRadius: 8, backgroundColor: '#334155', alignItems: 'center' },
  activeRoleBtn: { backgroundColor: '#0284c7' },
  roleText: { color: '#cbd5e1', fontWeight: 'bold' },
  activeRoleText: { color: '#ffffff' },
  button: { backgroundColor: '#0284c7', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 },
  linkText: { color: '#38bdf8', marginTop: 16, textAlign: 'center' }
});

export default RegisterScreen;