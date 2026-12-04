import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const html = `
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  html,body{margin:0;height:100%;background:#0F172A;display:flex;align-items:center;justify-content:center;flex-direction:column;font-family:sans-serif}
  svg{width:170px;height:170px}
  #name{color:#F8FAFC;font-size:34px;font-weight:800;letter-spacing:2px;margin-top:18px;height:42px}
  #name span{display:inline-block;opacity:0}
  #tag{color:#94A3B8;font-size:14px;margin-top:8px;opacity:0}
</style></head>
<body>
  <svg viewBox="0 0 1024 1024">
    <defs>
      <linearGradient id="g" x1="200" y1="200" x2="820" y2="820" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#38BDF8"/><stop offset="1" stop-color="#0284C7"/>
      </linearGradient>
    </defs>
    <circle cx="512" cy="512" r="280" fill="none" stroke="#1E293B" stroke-width="90"/>
    <path id="arc" d="M 710 314 A 280 280 0 1 0 710 710" fill="none" stroke="url(#g)" stroke-width="90" stroke-linecap="round"/>
    <path id="tick" d="M 648 512 L 712 576 L 818 446" fill="none" stroke="#22C55E" stroke-width="66" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
  <div id="name"></div>
  <div id="tag">Smart Attendance Tracker</div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <script>
    function done(){ if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('done'); }

    window.onload = function () {
      var name = 'ClassTrack';
      var nameEl = document.getElementById('name');
      for (var i = 0; i < name.length; i++) {
        var s = document.createElement('span');
        s.textContent = name[i];
        nameEl.appendChild(s);
      }

      // GSAP load na hole (internet nai) shorashori dekhao
      if (typeof gsap === 'undefined') {
        document.querySelectorAll('#name span').forEach(function(e){ e.style.opacity = 1; });
        document.getElementById('tag').style.opacity = 1;
        setTimeout(done, 1200);
        return;
      }

      var arc = document.getElementById('arc');
      var tick = document.getElementById('tick');
      var aLen = arc.getTotalLength();
      var tLen = tick.getTotalLength();
      gsap.set(arc, { strokeDasharray: aLen, strokeDashoffset: aLen });
      gsap.set(tick, { strokeDasharray: tLen, strokeDashoffset: tLen });

      var tl = gsap.timeline({ onComplete: function () { setTimeout(done, 500); } });
      tl.from('svg', { scale: 0.6, opacity: 0, duration: 0.5, ease: 'back.out(1.7)' })
        .to(arc, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, '-=0.1')
        .to(tick, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' })
        .to('#name span', { opacity: 1, y: 0, duration: 0.3, stagger: 0.06, startAt: { y: 18 } }, '-=0.2')
        .to('#tag', { opacity: 1, duration: 0.5 });
    };
  </script>
</body></html>`;

export default function SplashScreen({ onFinish }: { onFinish: () => void }) {
  // safety: kono karone WebView na chalile 4.5 sec-e ber hoye jabe
  useEffect(() => {
    const t = setTimeout(onFinish, 4500);
    return () => clearTimeout(t);
  }, [onFinish]);

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        javaScriptEnabled
        scrollEnabled={false}
        style={styles.web}
        onMessage={(e) => {
          if (e.nativeEvent.data === 'done') onFinish();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  web: { flex: 1, backgroundColor: '#0F172A' },
});