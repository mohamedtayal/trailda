import { getDbSync } from '../config/database.js';
import { generateId, formatError, formatSuccess } from '../utils/helpers.js';

export const likeUser = (req, res) => {
  try {
    const fromUserId = req.user.id;
    const toUserId = req.params.id;
    const db = getDbSync();

    if (fromUserId === toUserId) {
      return res.status(400).json(formatError('Cannot like yourself'));
    }

    const targetUser = db.prepare('SELECT id FROM users WHERE id = ? AND is_active = 1').get(toUserId);
    if (!targetUser) {
      return res.status(404).json(formatError('User not found'));
    }

    const existingLike = db.prepare('SELECT id FROM likes WHERE from_user_id = ? AND to_user_id = ?').get(fromUserId, toUserId);
    if (existingLike) {
      return res.status(400).json(formatError('Already liked this user'));
    }

    const likeId = generateId();
    db.prepare(`
      INSERT INTO likes (id, from_user_id, to_user_id, is_like, created_at)
      VALUES (?, ?, ?, 1, datetime('now'))
    `).run(likeId, fromUserId, toUserId);

    const mutualLike = db.prepare(`
      SELECT id FROM likes WHERE from_user_id = ? AND to_user_id = ? AND is_like = 1
    `).get(toUserId, fromUserId);

    let match = null;
    if (mutualLike) {
      const matchId = generateId();
      const [user1, user2] = [fromUserId, toUserId].sort();
      
      const existingMatch = db.prepare('SELECT id FROM matches WHERE user1_id = ? AND user2_id = ?').get(user1, user2);
      
      if (!existingMatch) {
        db.prepare(`
          INSERT INTO matches (id, user1_id, user2_id, created_at)
          VALUES (?, ?, ?, datetime('now'))
        `).run(matchId, user1, user2);
        
        match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
      }
    }

    res.json(formatSuccess({
      liked: true,
      isMatch: !!match,
      match
    }, match ? "It's a match!" : 'Liked'));
  } catch (error) {
    console.error('Like user error:', error);
    res.status(500).json(formatError('Failed to like user'));
  }
};

export const passUser = (req, res) => {
  try {
    const fromUserId = req.user.id;
    const toUserId = req.params.id;
    const db = getDbSync();

    if (fromUserId === toUserId) {
      return res.status(400).json(formatError('Cannot pass yourself'));
    }

    const existing = db.prepare('SELECT id FROM likes WHERE from_user_id = ? AND to_user_id = ?').get(fromUserId, toUserId);
    if (existing) {
      return res.status(400).json(formatError('Already interacted with this user'));
    }

    const likeId = generateId();
    db.prepare(`
      INSERT INTO likes (id, from_user_id, to_user_id, is_like, created_at)
      VALUES (?, ?, ?, 0, datetime('now'))
    `).run(likeId, fromUserId, toUserId);

    res.json(formatSuccess({ passed: true }, 'Passed'));
  } catch (error) {
    console.error('Pass user error:', error);
    res.status(500).json(formatError('Failed to pass user'));
  }
};

export const getLikedMe = (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDbSync();

    const likers = db.prepare(`
      SELECT p.*, u.last_active,
        (SELECT url FROM photos WHERE user_id = p.user_id AND is_primary = 1 LIMIT 1) as primary_photo
      FROM likes l
      JOIN profiles p ON l.from_user_id = p.user_id
      JOIN users u ON p.user_id = u.id
      WHERE l.to_user_id = ? 
        AND l.is_like = 1
        AND l.from_user_id NOT IN (SELECT to_user_id FROM likes WHERE from_user_id = ?)
        AND l.from_user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?)
        AND l.from_user_id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = ?)
        AND u.is_active = 1
      ORDER BY l.created_at DESC
    `).all(userId, userId, userId, userId);

    res.json(formatSuccess(likers));
  } catch (error) {
    console.error('Get liked me error:', error);
    res.status(500).json(formatError('Failed to fetch likes'));
  }
};
