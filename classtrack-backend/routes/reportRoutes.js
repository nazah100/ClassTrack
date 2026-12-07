const express = require('express');
const PDFDocument = require('pdfkit');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Allow ?token=... so the phone browser can open the PDF link directly
router.use((req, _res, next) => {
  if (!req.headers.authorization && req.query.token) {
    req.headers.authorization = `Bearer ${req.query.token}`;
  }
  next();
});
router.use(protect);

const SLATE = '#0F172A';
const BLUE = '#0284C7';
const GRAY = '#64748B';

const pctOf = (attended, total) =>
  total > 0 ? Math.round((attended / total) * 1000) / 10 : 0;

router.get('/attendance.pdf', async (req, res) => {
  try {
    const userId = req.user._id;
    const subjects = await Subject.find({ userId }).sort({ name: 1 }).lean();
    const records = await Attendance.find({ userId }).sort({ date: -1 }).limit(40).lean();

    const nameById = {};
    subjects.forEach((s) => {
      nameById[String(s._id)] = `${s.name} (${s.code})`;
    });

    const totalClasses = subjects.reduce((a, s) => a + (s.totalClasses || 0), 0);
    const attendedClasses = subjects.reduce((a, s) => a + (s.attendedClasses || 0), 0);
    const overall = pctOf(attendedClasses, totalClasses);
    const lowCount = subjects.filter((s) => {
      const t = s.totalClasses || 0;
      return t > 0 && pctOf(s.attendedClasses || 0, t) < (s.targetPercentage || 75);
    }).length;

    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="ClassTrack-Attendance-Report.pdf"');
    doc.pipe(res);

    // ---------- Header ----------
    doc.rect(0, 0, 595, 90).fill(SLATE);
    doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('ClassTrack', 40, 28);
    doc.fontSize(11).font('Helvetica').fillColor('#94A3B8').text('Attendance Report', 40, 56);
    doc
      .fontSize(10)
      .fillColor('#CBD5E1')
      .text(`Student: ${req.user.username || req.user.name || 'N/A'}`, 340, 30, { width: 215, align: 'right' })
      .text(`Generated: ${new Date().toLocaleString()}`, 340, 48, { width: 215, align: 'right' });

    // ---------- Summary ----------
    let y = 110;
    const boxes = [
      ['Subjects', String(subjects.length)],
      ['Total Classes', String(totalClasses)],
      ['Attended', String(attendedClasses)],
      ['Overall', `${overall}%`],
      ['Below Target', String(lowCount)],
    ];
    const bw = 95;
    boxes.forEach(([label, value], i) => {
      const x = 40 + i * (bw + 10);
      doc.roundedRect(x, y, bw, 52, 6).fill('#F1F5F9');
      doc.fillColor(GRAY).fontSize(9).font('Helvetica').text(label, x + 8, y + 9, { width: bw - 16 });
      doc
        .fillColor(label === 'Below Target' && lowCount > 0 ? '#DC2626' : SLATE)
        .fontSize(17)
        .font('Helvetica-Bold')
        .text(value, x + 8, y + 26, { width: bw - 16 });
    });
    y += 72;

    // ---------- Generic table helper ----------
    const drawHeader = (cols, yy) => {
      doc.rect(40, yy, 515, 22).fill(BLUE);
      doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
      cols.forEach((c) => doc.text(c.title, c.x + 4, yy + 7, { width: c.w - 8, lineBreak: false }));
      return yy + 22;
    };

    const drawRow = (cols, values, yy, idx, colors = {}) => {
      if (idx % 2 === 0) doc.rect(40, yy, 515, 22).fill('#F8FAFC');
      doc.font('Helvetica').fontSize(9);
      cols.forEach((c, i) => {
        doc
          .fillColor(colors[i] || SLATE)
          .text(String(values[i]), c.x + 4, yy + 7, { width: c.w - 8, lineBreak: false, ellipsis: true });
      });
      return yy + 22;
    };

    const section = (title, yy) => {
      doc.fillColor(SLATE).fontSize(13).font('Helvetica-Bold').text(title, 40, yy);
      return yy + 22;
    };

    // ---------- Subject table ----------
    const subjCols = [
      { title: 'Subject', x: 40, w: 175 },
      { title: 'Code', x: 215, w: 65 },
      { title: 'Held', x: 280, w: 45 },
      { title: 'Attended', x: 325, w: 60 },
      { title: '%', x: 385, w: 50 },
      { title: 'Target', x: 435, w: 50 },
      { title: 'Status', x: 485, w: 70 },
    ];

    y = section('Subject-wise Attendance', y);
    y = drawHeader(subjCols, y);

    if (subjects.length === 0) {
      doc.fillColor(GRAY).fontSize(10).text('No subjects added yet.', 44, y + 8);
      y += 30;
    }

    subjects.forEach((s, i) => {
      if (y > 760) {
        doc.addPage();
        y = drawHeader(subjCols, 40);
      }
      const total = s.totalClasses || 0;
      const att = s.attendedClasses || 0;
      const target = s.targetPercentage || 75;
      const p = pctOf(att, total);
      let status = 'No data';
      let color = GRAY;
      if (total > 0) {
        if (p < target) {
          status = 'LOW';
          color = '#DC2626';
        } else {
          status = 'OK';
          color = '#16A34A';
        }
      }
      y = drawRow(
        subjCols,
        [s.name, s.code, total, att, `${p}%`, `${target}%`, status],
        y,
        i,
        { 4: color, 6: color }
      );
    });

    // ---------- Recent attendance log ----------
    if (y > 650) {
      doc.addPage();
      y = 40;
    } else {
      y += 20;
    }

    const logCols = [
      { title: 'Date', x: 40, w: 130 },
      { title: 'Subject', x: 170, w: 250 },
      { title: 'Status', x: 420, w: 70 },
      { title: 'Weight', x: 490, w: 65 },
    ];

    y = section('Recent Attendance Log (last 40)', y);
    y = drawHeader(logCols, y);

    if (records.length === 0) {
      doc.fillColor(GRAY).fontSize(10).text('No attendance records yet.', 44, y + 8);
    }

    records.forEach((r, i) => {
      if (y > 760) {
        doc.addPage();
        y = drawHeader(logCols, 40);
      }
      const color = r.status === 'Present' ? '#16A34A' : r.status === 'Late' ? '#D97706' : '#DC2626';
      y = drawRow(
        logCols,
        [
          new Date(r.date).toLocaleString(),
          nameById[String(r.subjectId)] || 'Deleted subject',
          r.status,
          r.weight ?? 1,
        ],
        y,
        i,
        { 2: color }
      );
    });

    doc
      .fillColor(GRAY)
      .fontSize(8)
      .font('Helvetica')
      .text('Generated by ClassTrack', 40, 800, { align: 'center', width: 515, lineBreak: false });

    doc.end();
  } catch (e) {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: e.message });
    } else {
      res.end();
    }
  }
});

module.exports = router;