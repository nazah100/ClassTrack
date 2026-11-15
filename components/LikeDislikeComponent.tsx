import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://10.174.251.239:5000'; // আপনার পিসির লোকাল আইপি

interface LikeDislikeProps {
  postId: string;
  initialLikes?: number;
  initialDislikes?: number;
}

export default function LikeDislikeComponent({ postId, initialLikes, initialDislikes }: LikeDislikeProps) {
  const [likes, setLikes] = useState<number>(initialLikes || 0);
  const [dislikes, setDislikes] = useState<number>(initialDislikes || 0);

  const handleVote = async (type: 'like' | 'dislike') => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/${type}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (response.ok) {
        setLikes(data.likes);
        setDislikes(data.dislikes);
      }
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.btn} onPress={() => handleVote('like')}>
        <Ionicons name="thumbs-up-outline" size={20} color="#38bdf8" />
        <Text style={styles.text}>{likes}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btn} onPress={() => handleVote('dislike')}>
        <Ionicons name="thumbs-down-outline" size={20} color="#f87171" />
        <Text style={styles.text}>{dislikes}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 20, marginTop: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1e293b', padding: 8, borderRadius: 8 },
  text: { color: '#ffffff', fontWeight: 'bold' },
});