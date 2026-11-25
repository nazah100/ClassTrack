import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';

// Embed-friendly default video (change korte paro)
const DEFAULT_LINK = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';

// WebView-er baseUrl ar iframe-er origin EKI hote hobe (Error 152/153 fix)
const ORIGIN = 'https://classtrack.app';

// Link theke video id ba playlist id ber kore
const parseLink = (link: string): { videoId?: string; listId?: string } => {
  const url = link.trim();
  const list = url.match(/[?&]list=([\w-]+)/)?.[1];
  const video =
    url.match(/[?&]v=([\w-]{11})/)?.[1] ||
    url.match(/youtu\.be\/([\w-]{11})/)?.[1] ||
    url.match(/embed\/([\w-]{11})/)?.[1] ||
    url.match(/shorts\/([\w-]{11})/)?.[1];
  return { videoId: video, listId: list };
};

const buildHtml = (videoId?: string, listId?: string) => {
  const params = [
    `origin=${encodeURIComponent(ORIGIN)}`,
    'playsinline=1',
    'rel=0',
    'modestbranding=1',
  ];
  let src = '';
  if (videoId) {
    src = `https://www.youtube.com/embed/${videoId}?${params.join('&')}`;
    if (listId) src += `&list=${listId}`;
  } else if (listId) {
    src = `https://www.youtube.com/embed/videoseries?list=${listId}&${params.join('&')}`;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <style>
    html, body { margin: 0; padding: 0; background: #000; height: 100%; }
    iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }
  </style>
</head>
<body>
  <iframe
    src="${src}"
    referrerpolicy="strict-origin-when-cross-origin"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    allowfullscreen
  ></iframe>
</body>
</html>`;
};

export default function LectureVideo() {
  const [link, setLink] = useState(DEFAULT_LINK);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const { videoId, listId } = useMemo(() => parseLink(link), [link]);
  const html = useMemo(() => buildHtml(videoId, listId), [videoId, listId]);

  const handleLoad = () => {
    const parsed = parseLink(input);
    if (!parsed.videoId && !parsed.listId) {
      setError('Valid YouTube link din (video ba playlist).');
      return;
    }
    setError('');
    setLink(input.trim());
    setInput('');
  };

  const openInYouTube = () => {
    const target = videoId
      ? `https://www.youtube.com/watch?v=${videoId}${listId ? `&list=${listId}` : ''}`
      : `https://www.youtube.com/playlist?list=${listId}`;
    Linking.openURL(target);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🎥 Lecture Video</Text>

      <View style={styles.playerBox}>
        <WebView
          key={link}
          originWhitelist={['*']}
          source={{ html, baseUrl: ORIGIN }}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction
          setSupportMultipleWindows={false}
          style={styles.webview}
        />
      </View>

      <TouchableOpacity style={styles.ytBtn} onPress={openInYouTube}>
        <Text style={styles.ytBtnText}>▶ Open in YouTube</Text>
      </TouchableOpacity>

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="Paste YouTube link here"
          placeholderTextColor="#64748B"
          value={input}
          onChangeText={setInput}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.loadBtn} onPress={handleLoad}>
          <Text style={styles.loadBtnText}>Load</Text>
        </TouchableOpacity>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  title: { color: '#F8FAFC', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  playerBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  webview: { flex: 1, backgroundColor: '#000' },
  ytBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  ytBtnText: { color: '#FFFFFF', fontWeight: 'bold' },
  row: { flexDirection: 'row', gap: 8, marginTop: 12 },
  input: {
    flex: 1,
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  loadBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  loadBtnText: { color: '#FFFFFF', fontWeight: 'bold' },
  error: { color: '#F87171', fontSize: 12, marginTop: 6 },
});