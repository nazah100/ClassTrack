import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io, Socket } from 'socket.io-client';
import tw from '../src/tw';

const API = 'http://localhost:5000';

type Comment = {
  _id: string;
  parentId?: string | null;
  userId: string;
  username: string;
  text: string;
  createdAt: string;
};

const timeAgo = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
};

export default function CommentSection() {
  const [postId, setPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [live, setLive] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const headers = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenRef.current}`,
    }),
    []
  );

  // load post + comments
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        tokenRef.current = await AsyncStorage.getItem('userToken');
        const me = await fetch(`${API}/api/auth/me`, { headers: headers() }).then((r) => r.json());
        const meId = me?.user?._id || me?._id || me?.id || me?.user?.id;
        if (mounted && meId) setMyId(String(meId));

        const p = await fetch(`${API}/api/posts/default`, { headers: headers() }).then((r) => r.json());
        const pid = p.postId || p.post?._id;
        if (!pid) throw new Error('no post');
        const c = await fetch(`${API}/api/comments/${pid}`, { headers: headers() }).then((r) => r.json());
        if (!mounted) return;
        setPostId(String(pid));
        setComments(c.comments || []);
      } catch (e) {
        // ignore, UI shows empty state
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [headers]);

  // socket
  useEffect(() => {
    if (!postId) return;
    const socket = io(API, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setLive(true);
      socket.emit('join', postId);
    });
    socket.on('disconnect', () => setLive(false));

    socket.on('comment:new', (c: Comment) => {
      setComments((prev) => (prev.some((x) => x._id === c._id) ? prev : [...prev, c]));
    });
    socket.on('comment:deleted', ({ _id }: { _id: string }) => {
      setComments((prev) => prev.filter((x) => x._id !== _id && x.parentId !== _id));
    });

    return () => {
      socket.emit('leave', postId);
      socket.disconnect();
    };
  }, [postId]);

  const send = async () => {
    const t = text.trim();
    if (!t || !postId || sending) return;
    setSending(true);
    try {
      const res = await fetch(`${API}/api/comments/${postId}`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ text: t, parentId: replyTo?._id || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');
      setText('');
      setReplyTo(null);
      setComments((prev) =>
        prev.some((x) => x._id === data.comment._id) ? prev : [...prev, data.comment]
      );
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not post comment.');
    } finally {
      setSending(false);
    }
  };

  const remove = (id: string) => {
    Alert.alert('Delete comment', 'Delete this comment?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await fetch(`${API}/api/comments/${id}`, { method: 'DELETE', headers: headers() });
        },
      },
    ]);
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  const renderItem = (c: Comment, isReply: boolean) => (
    <View
      key={c._id}
      style={tw.style(
        'rounded-lg p-3 mb-2',
        isReply ? 'bg-slate-600 ml-5 border-l-2 border-sky-500' : 'bg-slate-700'
      )}
    >
      <View style={tw`flex-row justify-between`}>
        <Text style={tw`text-sky-400 font-bold`}>{c.username}</Text>
        <Text style={tw`text-slate-400 text-xs`}>{timeAgo(c.createdAt)}</Text>
      </View>
      <Text style={tw`text-white mt-1`}>{c.text}</Text>
      <View style={tw`flex-row mt-2`}>
        <TouchableOpacity onPress={() => setReplyTo(c)}>
          <Text style={tw`text-slate-300 text-xs mr-4`}>Reply</Text>
        </TouchableOpacity>
        {myId && String(c.userId) === myId && (
          <TouchableOpacity onPress={() => remove(c._id)}>
            <Text style={tw`text-red-400 text-xs`}>Delete</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <View style={tw`bg-slate-800 rounded-xl p-4 mt-4`}>
      <View style={tw`flex-row items-center justify-between mb-3`}>
        <Text style={tw`text-white text-lg font-bold`}>Discussion ({comments.length})</Text>
        <View style={tw`flex-row items-center`}>
          <View style={tw.style('w-2 h-2 rounded-full mr-1.5', live ? 'bg-green-500' : 'bg-slate-500')} />
          <Text style={tw`text-slate-400 text-xs`}>{live ? 'Live' : 'Offline'}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color="#38BDF8" />
      ) : topLevel.length === 0 ? (
        <Text style={tw`text-slate-400 mb-3`}>No comments yet. Be the first!</Text>
      ) : (
        topLevel.map((c) => (
          <View key={c._id}>
            {renderItem(c, false)}
            {repliesOf(c._id).map((r) => renderItem(r, true))}
          </View>
        ))
      )}

      {replyTo && (
        <View style={tw`flex-row items-center justify-between bg-slate-700 rounded-lg px-3 py-2 mt-2`}>
          <Text style={tw`text-slate-300 text-xs flex-1`} numberOfLines={1}>
            Replying to <Text style={tw`text-sky-400 font-bold`}>{replyTo.username}</Text>
          </Text>
          <TouchableOpacity onPress={() => setReplyTo(null)}>
            <Text style={tw`text-slate-400 text-xs ml-3`}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={tw`flex-row items-center mt-2`}>
        <TextInput
          style={tw`flex-1 bg-slate-700 text-white p-3 rounded-lg mr-2`}
          placeholder={replyTo ? 'Write a reply...' : 'Write a comment...'}
          placeholderTextColor="#94a3b8"
          value={text}
          onChangeText={setText}
          maxLength={500}
        />
        <TouchableOpacity
          style={tw.style('px-4 py-3 rounded-lg', text.trim() ? 'bg-sky-600' : 'bg-slate-600')}
          onPress={send}
          disabled={sending || !text.trim()}
        >
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={tw`text-white font-bold`}>Send</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}