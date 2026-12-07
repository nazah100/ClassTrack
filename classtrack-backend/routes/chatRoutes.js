const express = require('express');
const Subject = require('../models/Subject');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

const round1 = (n) => Math.round(n * 10) / 10;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const describeSubject = (s) => {
  const total = s.totalClasses || 0;
  const attended = s.attendedClasses || 0;
  const target = s.targetPercentage || 75;
  const pct = total > 0 ? (attended / total) * 100 : 0;
  const head =
    `- ${s.name} (${s.code}): attended ${attended}/${total} classes = ` +
    `${round1(pct)}%, target ${target}%, `;

  if (total === 0) return head + 'no classes held yet';

  if (pct < target) {
    if (target >= 100) return head + 'BELOW target, 100% can no longer be reached';
    const need = Math.ceil((target * total - 100 * attended) / (100 - target));
    return head + `BELOW target, needs ${need} more classes in a row to reach target`;
  }

  const safeSkips = Math.max(0, Math.floor((attended * 100) / target - total));
  return head + `OK, can still miss ${safeSkips} classes`;
};

// Try each model in turn, then do one more round after a short wait
const askGemini = async (key, models, body) => {
  let lastError = 'AI request failed.';

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await wait(2000);

    for (const m of models) {
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body,
          }
        );
        const data = await r.json();
        if (r.ok) return { data };

        lastError = data?.error?.message || lastError;
        console.log('Gemini error:', m, r.status, lastError);
      } catch (e) {
        lastError = e.message;
        console.log('Gemini error:', m, lastError);
      }
    }
  }

  return { error: lastError };
};

router.post('/', async (req, res) => {
  try {
    const key = process.env.GEMINI_API_KEY;
    const models = (process.env.GEMINI_MODEL || '')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    if (!key || !models.length) {
      return res.status(500).json({ success: false, message: 'AI is not configured on the server.' });
    }

    const incoming = Array.isArray(req.body.messages) ? req.body.messages : [];
    const contents = incoming
      .slice(-10)
      .filter((m) => m && typeof m.text === 'string' && m.text.trim())
      .map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.text.slice(0, 1000) }],
      }));

    while (contents.length && contents[0].role === 'model') contents.shift();
    if (!contents.length || contents[contents.length - 1].role !== 'user') {
      return res.status(400).json({ success: false, message: 'Send a question first.' });
    }

    const subjects = await Subject.find({ userId: req.user._id }).lean();
    const context = subjects.length
      ? subjects.map(describeSubject).join('\n')
      : 'The student has not added any subjects yet.';

    const systemText =
      'You are ClassTrack Assistant, a friendly attendance advisor inside a student attendance-tracking app. ' +
      'Answer using ONLY the student data below when the question is about their attendance; never invent numbers. ' +
      'Give short, practical advice (max about 120 words). ' +
      'Reply in the same language the student writes in (English, Bangla, or Banglish).\n\n' +
      `Student's current attendance data:\n${context}`;

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents,
      generationConfig: { maxOutputTokens: 2048, temperature: 0.6 },
    });

    const { data, error } = await askGemini(key, models, body);
    if (error) {
      return res.status(502).json({ success: false, message: error });
    }

    const reply = (data.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || '')
      .join('')
      .trim();

    res.json({ success: true, reply: reply || 'Sorry, I could not come up with an answer.' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;