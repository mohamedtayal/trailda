import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import { getDb } from './config/database.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import photoRoutes from './routes/photos.js';
import discoveryRoutes from './routes/discovery.js';
import likeRoutes from './routes/likes.js';
import matchRoutes from './routes/matches.js';
import safetyRoutes from './routes/safety.js';
import adminRoutes from './routes/admin.js';
import { setupSocket } from './services/socketService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  // Initialize database first
  await getDb();
  
  const app = express();
  const httpServer = createServer(app);

  // Socket.io setup
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true
    }
  });

  setupSocket(io);
  app.set('io', io);

  // Security middleware
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  }));

  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: 'Too many requests, please try again later' }
  });
  app.use('/api/', limiter);

  // Auth rate limiting
  const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: { success: false, message: 'Too many login attempts, please try again later' }
  });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/signup', authLimiter);

  // Body parsing
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));
  app.use(cookieParser());

  // Static files
  app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/photos', photoRoutes);
  app.use('/api/discovery', discoveryRoutes);
  app.use('/api/users', likeRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/safety', safetyRoutes);
  app.use('/admin', adminRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Error handling
  app.use((err, req, res, next) => {
    console.error('Error:', err);
    
    if (err.name === 'MulterError') {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'File too large. Max 5MB allowed.' });
      }
      return res.status(400).json({ success: false, message: err.message });
    }

    res.status(err.status || 500).json({
      success: false,
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
    });
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Not found' });
  });

  const PORT = process.env.PORT || 3001;
  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  return app;
}

startServer().catch(console.error);

export default startServer;
