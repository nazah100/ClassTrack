import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

const API_BASE_URL = 'http://localhost:5000';
const REFRESH_MS = 4000;

interface LikeDislikeProps {
  postId?: string;
  initialLikes?: number;
  initialDislikes?: number;
}

type Vote = 'like' | 'dislike' | null;

const isObjectId = (v?: string) => !!v && /^[a-fA-F0-9]{24}$/.test(v);

export default function LikeDislikeComponent({ postId, initialLikes, initialDislikes }: LikeDislikeProps) {
  const [id, setId] = useState<string | null>(isObjectId(postId) ? (postId as string) : null);
  const [likes, setLikes] = useState<number>(initialLikes || 0);
  const [dislikes, setDislikes] = useState<number>(initialDislikes || 0);
  const [myVote, setMyVote] = useState<Vote>(null);

  const likeScale = useSharedValue(1);
  const dislikeScale = useSharedValue(1);

  const likeStyle = useAnimatedStyle(() => ({ transform: [{ scale: likeScale.value }] }));
  const dislikeStyle = useAnimatedStyle(() => ({ transform: [{ scale: dislikeScale.value }] }));

  const bounce = (type: 'like' | 'dislike') => {
    const sv = type === 'like' ? likeScale : dislikeScale;
    sv.value = withSequence(withSpring(1.5, { damping: 6 }), withSpring(1, { damping: 8 }));
  };

  const apply = (data: any) => {
    if (typeof data?.likes === 'number') setLikes(data.likes);
    if (typeof data?.dislikes === 'number') setDislikes(data.dislikes);
    setMyVote(data?.myVote ?? null);
  };

  const authHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  };

  useEffect(() => {
    if (id) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/posts/default`, { headers: await authHeaders() });
        const data = await res.json();
        if (res.ok && data.postId) {
          setId(data.postId);
          apply(data);
        }
      } catch (e) {
        console.log('Default post error:', e);
      }
    })();
  }, [id]);

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${id}`, { headers: await authHeaders() });
      const data = await res.json();
      if (res.ok) apply(data);
    } catch (e) {}
  }, [id]);

  useEffect(() => {
    if (!id) return;
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [id, refresh]);

  const handleVote = async (type: 'like' | 'dislike') => {
    if (!id) return;
    bounce(type); // tap korlei bounce
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${id}/${type}`, {
        method: 'POST',
        headers: await authHeaders(),
      });
      const data = await res.json();
      if (res.ok) apply(data);
    } catch (error) {
      console.log('Error voting:', error);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={[styles.btn, myVote === 'like' && styles.likeActive]} onPress={() => handleVote('like')}>
        <Animated.View style={likeStyle}>
          <Ionicons name={myVote === 'like' ? 'thumbs-up' : 'thumbs-up-outline'} size={20} color="#38bdf8" />
        </Animated.View>
        <Text style={styles.text}>{likes}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.btn, myVote === 'dislike' && styles.dislikeActive]} onPress={() => handleVote('dislike')}>
        <Animated.View style={dislikeStyle}>
          <Ionicons name={myVote === 'dislike' ? 'thumbs-down' : 'thumbs-down-outline'} size={20} color="#f87171" />
        </Animated.View>
        <Text style={styles.text}>{dislikes}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 20, marginTop: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1e293b', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
  likeActive: { borderColor: '#38bdf8' },
  dislikeActive: { borderColor: '#f87171' },
  text: { color: '#ffffff', fontWeight: 'bold' },
});