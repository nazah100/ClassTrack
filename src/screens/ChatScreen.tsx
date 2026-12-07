import React, { useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, ActivityIndicator, StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// TODO: tomar existing API base URL import koro (real phone hole PC-r LAN IP, localhost na)
const API_URL = 'http://192.168.0.100:5000';

type Msg = { id: string; role: 'user' | 'model'; text: string };

export default function ChatScreen() {
  const [messages, setMessages] = useState<Msg[]>([
    { id: '0', role: 'model', text: 'Hi! Ask me about your attendance, e.g. "Which subject has my lowest attendance?"' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Msg = { id: Date.now().toString(), role: 'user', text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      // TODO: tomar token jekhane rakho shekhan theke nao (key name mil kore nio)
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          // welcome message bad diye history pathai
          messages: next.slice(1).map(m => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      const reply = data.success ? data.reply : 'Sorry, something went wrong. Try again.';
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: reply }]);
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: 'Network error. Check your connection.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        contentContainerStyle={{ padding: 12 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === 'user' ? styles.user : styles.bot]}>
            <Text style={item.role === 'user' ? styles.userText : styles.botText}>
              {item.text.replace(/\*\*/g, '')}
            </Text>
          </View>
        )}
        ListFooterComponent={loading ? <ActivityIndicator style={{ margin: 8 }} /> : undefined}      />
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask about your attendance..."
          onSubmitEditing={send}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={send} disabled={loading}>
          <Text style={{ color: '#fff', fontWeight: '600' }}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f7' },
  bubble: { maxWidth: '85%', padding: 10, borderRadius: 14, marginVertical: 4 },
  user: { alignSelf: 'flex-end', backgroundColor: '#4f46e5' },
  bot: { alignSelf: 'flex-start', backgroundColor: '#fff' },
  userText: { color: '#fff', fontSize: 15 },
  botText: { color: '#111', fontSize: 15 },
  inputRow: { flexDirection: 'row', padding: 8, backgroundColor: '#fff' },
  input: { flex: 1, backgroundColor: '#f0f0f3', borderRadius: 20, paddingHorizontal: 14, height: 42 },
  sendBtn: { marginLeft: 8, backgroundColor: '#4f46e5', borderRadius: 20, paddingHorizontal: 18, justifyContent: 'center' },
});