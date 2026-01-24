import { getDbSync } from '../config/database.js';
import { generateId, formatError, formatSuccess } from '../utils/helpers.js';

export const getMessages = (req, res) => {
  try {
    const matchId = req.match.id;
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const before = req.query.before;
    const db = getDbSync();

    let query = `
      SELECT m.*, p.name as sender_name
      FROM messages m
      JOIN profiles p ON m.sender_id = p.user_id
      WHERE m.match_id = ?
    `;
    const params = [matchId];

    if (before) {
      query += ' AND m.created_at < ?';
      params.push(before);
    }

    query += ' ORDER BY m.created_at DESC LIMIT ?';
    params.push(limit);

    const messages = db.prepare(query).all(...params);

    db.prepare(`
      UPDATE messages SET read_at = datetime('now') 
      WHERE match_id = ? AND sender_id != ? AND read_at IS NULL
    `).run(matchId, req.user.id);

    res.json(formatSuccess({
      messages: messages.reverse(),
      hasMore: messages.length === limit
    }));
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json(formatError('Failed to fetch messages'));
  }
};

export const sendMessage = (req, res) => {
  try {
    const matchId = req.match.id;
    const senderId = req.user.id;
    const { content } = req.body;
    const db = getDbSync();

    const messageId = generateId();
    db.prepare(`
      INSERT INTO messages (id, match_id, sender_id, content, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `).run(messageId, matchId, senderId, content.trim());

    const message = db.prepare(`
      SELECT m.*, p.name as sender_name
      FROM messages m
      JOIN profiles p ON m.sender_id = p.user_id
      WHERE m.id = ?
    `).get(messageId);

    if (req.app.get('io')) {
      const io = req.app.get('io');
      io.to(`match:${matchId}`).emit('new_message', message);
    }

    res.status(201).json(formatSuccess(message, 'Message sent'));
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json(formatError('Failed to send message'));
  }
};

export const markAsRead = (req, res) => {
  try {
    const matchId = req.match.id;
    const userId = req.user.id;
    const db = getDbSync();

    db.prepare(`
      UPDATE messages SET read_at = datetime('now') 
      WHERE match_id = ? AND sender_id != ? AND read_at IS NULL
    `).run(matchId, userId);

    res.json(formatSuccess(null, 'Messages marked as read'));
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json(formatError('Failed to mark messages as read'));
  }
};
