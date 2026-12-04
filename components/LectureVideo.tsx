import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Linking, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Item = {
  id: string;
  title: string;
  embed: string;
  watch: string;
  embeddable: boolean;
  isPlaylist?: boolean; // ✅ Notoon: Video na Playlist track korar jonno
};

const parseLink = (url: string) => {
  const list = url.match(/[?&]list=([A-Za-z0-9_-]+)/);
  const vid = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  const common = 'playsinline=1&rel=0';

  if (vid && list) {
    return {
      embed: `https://www.youtube.com/embed/${vid[1]}?list=${list[1]}&${common}`,
      watch: `https://www.youtube.com/watch?v=${vid[1]}&list=${list[1]}`,
      isPlaylist: false, // Video with playlist context
    };
  }
  if (list) {
    return {
      embed: `https://www.youtube.com/embed/videoseries?list=${list[1]}&${common}`,
      watch: `https://www.youtube.com/playlist?list=${list[1]}`,
      isPlaylist: true, // Pure playlist
    };
  }
  if (vid) {
    return {
      embed: `https://www.youtube.com/embed/${vid[1]}?${common}`,
      watch: `https://www.youtube.com/watch?v=${vid[1]}`,
      isPlaylist: false, // Pure video
    };
  }
  return null;
};

type Props = { subjectId: string };

export default function LectureVideo({ subjectId }: Props) {
  const storageKey = `lectureVideos:${subjectId}`;

  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored && active) {
          const arr: Item[] = JSON.parse(stored);
          setItems(arr);
          if (arr.length > 0) setSelectedId(arr[0].id);
        }
      } catch (e) {
        console.log('Video load error:', e);
      }
    })();
    return () => {
      active = false;
    };
  }, [storageKey]);

  const persist = async (arr: Item[]) => {
    setItems(arr);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(arr));
    } catch (e) {
      setError('Failed to save.');
    }
  };

  const addVideo = async () => {
    const link = input.trim();
    const parsed = parseLink(link);
    if (!parsed) {
      setError('Paste valid YouTube video or playlist link');
      return;
    }
    if (items.some((i) => i.watch === parsed.watch)) {
      setError('This connection has already been included');
      return;
    }

    setError('');
    setAdding(true);

    let title = link;
    let embeddable = true;

    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.watch)}&format=json`
      );
      if (res.ok) {
        const data = await res.json();
        title = data.title || link;
      } else if (res.status === 401 || res.status === 403) {
        embeddable = false;
        title = link;
      } else if (res.status === 404) {
        setError('Video not found (private or invalid link).');
        setAdding(false);
        return;
      }
    } catch (e) {
      // internet na thakle bhalo-i dhore nei
    }

    const item: Item = {
      id: String(Date.now()),
      title,
      embed: parsed.embed,
      watch: parsed.watch,
      embeddable,
      isPlaylist: parsed.isPlaylist, // ✅ Notoon: Flag save kora
    };

    await persist([item, ...items]);
    setSelectedId(item.id);
    setInput('');
    setAdding(false);
  };

  const removeVideo = async (id: string) => {
    const arr = items.filter((i) => i.id !== id);
    await persist(arr);
    if (selectedId === id) setSelectedId(arr.length > 0 ? arr[0].id : null);
  };

  const openInYouTube = (url: string) => {
    Linking.openURL(url).catch(() => setError('Could not open YouTube.'));
  };

  const selected = items.find((i) => i.id === selectedId) || null;

  // ✅ Video ar Playlist alada count kora
  const videoCount = items.filter((i) => !i.isPlaylist).length;
  const playlistCount = items.filter((i) => i.isPlaylist).length;

  let subText = '';
  if (items.length === 0) {
    subText = 'No video available. Add a link below.';
  } else {
    const parts = [];
    if (videoCount > 0) parts.push(`${videoCount} video${videoCount > 1 ? 's' : ''}`);
    if (playlistCount > 0) parts.push(`${playlistCount} playlist${playlistCount > 1 ? 's' : ''}`);
    subText = parts.join(', ');
  }

  const html = selected
    ? `<html><head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <style>
          html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }
          iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }
        </style>
      </head><body>
        <iframe src="${selected.embed}"
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowfullscreen></iframe>
      </body></html>`
    : '';

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Lecture Videos</Text>
      {/* ✅ Alada count dekhano */}
      <Text style={styles.sub}>{subText}</Text>

      {selected && (
        <>
          <Text style={styles.nowPlaying} numberOfLines={2}>
            {selected.title}
          </Text>

          {selected.embeddable ? (
            <>
              <View style={styles.player}>
                <WebView
                  key={selected.id}
                  originWhitelist={['*']}
                  source={{ html, baseUrl: 'https://www.youtube.com' }}
                  javaScriptEnabled
                  allowsFullscreenVideo
                  mediaPlaybackRequiresUserAction={false}
                  setSupportMultipleWindows={false}
                  useEmbeddedPlatform={false}
                  scalesPageToFit={true}
                  style={{ flex: 1, width: '100%', height: '100%' }}
                />
              </View>
              <TouchableOpacity onPress={() => openInYouTube(selected.watch)}>
                <Text style={styles.link}>Open in YouTube ↗</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.blockedBox}>
              <Text style={styles.blockedText}>
                The uploader of this video has disabled in-app playback. Please watch it on YouTube.
              </Text>
              <TouchableOpacity style={styles.ytBtn} onPress={() => openInYouTube(selected.watch)}>
                <Text style={styles.ytBtnText}>▶ Open in YouTube</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}

      {items.length > 0 && (
        <View style={styles.list}>
          {items.map((it) => (
            <View key={it.id} style={[styles.item, it.id === selectedId && styles.itemActive]}>
              <TouchableOpacity style={styles.itemMain} onPress={() => setSelectedId(it.id)}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {it.title}
                </Text>
                {/* ✅ List item e o tag dekhano */}
                <Text style={styles.itemTag}>
                  {it.isPlaylist ? 'Playlist' : 'Video'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => removeVideo(it.id)} style={styles.del}>
                <Text style={styles.delText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="Paste YouTube video/playlist link"
          placeholderTextColor="#64748B"
          value={input}
          onChangeText={setInput}
          autoCapitalize="none"
        />
        <TouchableOpacity style={styles.btn} onPress={addVideo} disabled={adding}>
          {adding ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Add</Text>}
        </TouchableOpacity>
      </View>
      {!!error && <Text style={styles.err}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#1E293B', borderRadius: 12, padding: 14, marginVertical: 10 },
  title: { fontSize: 16, fontWeight: '700', color: '#F8FAFC' },
  sub: { color: '#94A3B8', fontSize: 12, marginBottom: 10, marginTop: 2 },
  nowPlaying: { color: '#E2E8F0', fontWeight: '600', marginBottom: 8 },
  player: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  link: { color: '#38BDF8', fontSize: 12, marginTop: 8, textAlign: 'right' },
  blockedBox: { backgroundColor: '#0F172A', borderRadius: 10, padding: 14 },
  blockedText: { color: '#FDBA74', fontSize: 12, marginBottom: 10 },
  ytBtn: { backgroundColor: '#DC2626', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  ytBtnText: { color: '#fff', fontWeight: '700' },
  list: { marginTop: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 6,
  },
  itemActive: { borderColor: '#0284C7' },
  itemMain: { flex: 1, padding: 10 },
  itemTitle: { color: '#E2E8F0', fontSize: 13 },
  itemTag: { color: '#38BDF8', fontSize: 11, marginTop: 2, fontWeight: '600' },
  del: { padding: 12 },
  delText: { color: '#F87171', fontWeight: '700' },
  row: { flexDirection: 'row', marginTop: 10, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: '#334155', borderRadius: 8, padding: 8, color: '#FFF', backgroundColor: '#0F172A' },
  btn: { marginLeft: 8, backgroundColor: '#0284C7', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, minWidth: 56, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  err: { color: '#F87171', marginTop: 6 },
});