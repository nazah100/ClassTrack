const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

// Routes Import
const attendanceRoutes = require('./routes/attendanceRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const subjectManageRoutes = require('./routes/subjectManageRoutes');
const { protect } = require('./middleware/authMiddleware');
const { schema, root } = require('./graphql/schema');
const { createHandler } = require('graphql-http/lib/use/express');
const uploadRoutes = require('./routes/uploadRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const chatRoutes = require('./routes/chatRoutes');

const app = express();
app.use(express.json());
app.use(cors());

// HTTP server + Socket.io (real-time comments)
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.set('io', io);

io.on('connection', (socket) => {
  socket.on('join', (postId) => socket.join(String(postId)));
  socket.on('leave', (postId) => socket.leave(String(postId)));
});

// uploads folder static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/attendance_guardian';

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully!'))
  .catch(err => console.log('MongoDB Connection Error:', err));

// Routes Middlewares
app.use('/api/auth', require('./routes/auth'));
app.use('/api/attendance', attendanceRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/subjects', subjectManageRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/graphql', protect, createHandler({ schema, rootValue: root, context: (req) => ({ user: req.raw.user }) }));
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chat', chatRoutes);

app.get('/', (req, res) => {
  res.send('Attendance Guardian Backend is Running!');
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on ${PORT}`);
});