import jwt from 'jsonwebtoken';
import { getDbSync } from '../config/database.js';

export const setupSocket = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const db = getDbSync();
      const user = db.prepare('SELECT id, email FROM users WHERE id = ? AND is_active = 1').get(decoded.userId);
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id}`);

    socket.join(`user:${socket.user.id}`);

    const db = getDbSync();
    const matches = db.prepare(`
      SELECT id FROM matches 
      WHERE (user1_id = ? OR user2_id = ?) AND is_active = 1
    `).all(socket.user.id, socket.user.id);

    matches.forEach(match => {
      socket.join(`match:${match.id}`);
    });

    socket.on('join_match', (matchId) => {
      const db = getDbSync();
      const match = db.prepare(`
        SELECT * FROM matches 
        WHERE id = ? AND (user1_id = ? OR user2_id = ?) AND is_active = 1
      `).get(matchId, socket.user.id, socket.user.id);

      if (match) {
        socket.join(`match:${matchId}`);
        socket.emit('joined_match', matchId);
      }
    });

    socket.on('leave_match', (matchId) => {
      socket.leave(`match:${matchId}`);
    });

    socket.on('typing', (matchId) => {
      socket.to(`match:${matchId}`).emit('user_typing', {
        matchId,
        userId: socket.user.id
      });
    });

    socket.on('stop_typing', (matchId) => {
      socket.to(`match:${matchId}`).emit('user_stop_typing', {
        matchId,
        userId: socket.user.id
      });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.id}`);
    });
  });

  return io;
};
