import { getDbSync } from '../config/database.js';
import { generateId, formatError, formatSuccess } from '../utils/helpers.js';

export const blockUser = (req, res) => {
  try {
    const blockerId = req.user.id;
    const blockedId = req.params.id;
    const db = getDbSync();

    if (blockerId === blockedId) {
      return res.status(400).json(formatError('Cannot block yourself'));
    }

    const targetUser = db.prepare('SELECT id FROM users WHERE id = ?').get(blockedId);
    if (!targetUser) {
      return res.status(404).json(formatError('User not found'));
    }

    const existing = db.prepare('SELECT id FROM blocks WHERE blocker_id = ? AND blocked_id = ?').get(blockerId, blockedId);
    if (existing) {
      return res.status(400).json(formatError('User already blocked'));
    }

    const blockId = generateId();
    db.prepare(`
      INSERT INTO blocks (id, blocker_id, blocked_id, created_at)
      VALUES (?, ?, ?, datetime('now'))
    `).run(blockId, blockerId, blockedId);

    const [user1, user2] = [blockerId, blockedId].sort();
    db.prepare('UPDATE matches SET is_active = 0 WHERE user1_id = ? AND user2_id = ?').run(user1, user2);

    db.prepare('DELETE FROM likes WHERE (from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?)').run(blockerId, blockedId, blockedId, blockerId);

    res.json(formatSuccess(null, 'User blocked'));
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json(formatError('Failed to block user'));
  }
};

export const unblockUser = (req, res) => {
  try {
    const blockerId = req.user.id;
    const blockedId = req.params.id;
    const db = getDbSync();

    const block = db.prepare('SELECT id FROM blocks WHERE blocker_id = ? AND blocked_id = ?').get(blockerId, blockedId);
    if (!block) {
      return res.status(404).json(formatError('Block not found'));
    }

    db.prepare('DELETE FROM blocks WHERE id = ?').run(block.id);

    res.json(formatSuccess(null, 'User unblocked'));
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json(formatError('Failed to unblock user'));
  }
};

export const getBlockedUsers = (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDbSync();

    const blocked = db.prepare(`
      SELECT b.id as block_id, b.created_at as blocked_at, p.user_id, p.name,
        (SELECT url FROM photos WHERE user_id = p.user_id AND is_primary = 1 LIMIT 1) as photo
      FROM blocks b
      JOIN profiles p ON b.blocked_id = p.user_id
      WHERE b.blocker_id = ?
      ORDER BY b.created_at DESC
    `).all(userId);

    res.json(formatSuccess(blocked));
  } catch (error) {
    console.error('Get blocked users error:', error);
    res.status(500).json(formatError('Failed to fetch blocked users'));
  }
};

export const reportUser = (req, res) => {
  try {
    const reporterId = req.user.id;
    const reportedId = req.params.id;
    const { reason, description } = req.body;
    const db = getDbSync();

    if (reporterId === reportedId) {
      return res.status(400).json(formatError('Cannot report yourself'));
    }

    const targetUser = db.prepare('SELECT id FROM users WHERE id = ?').get(reportedId);
    if (!targetUser) {
      return res.status(404).json(formatError('User not found'));
    }

    const reportId = generateId();
    db.prepare(`
      INSERT INTO reports (id, reporter_id, reported_id, reason, description, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(reportId, reporterId, reportedId, reason, description || null);

    const existingBlock = db.prepare('SELECT id FROM blocks WHERE blocker_id = ? AND blocked_id = ?').get(reporterId, reportedId);
    if (!existingBlock) {
      const blockId = generateId();
      db.prepare(`
        INSERT INTO blocks (id, blocker_id, blocked_id, created_at)
        VALUES (?, ?, ?, datetime('now'))
      `).run(blockId, reporterId, reportedId);

      const [user1, user2] = [reporterId, reportedId].sort();
      db.prepare('UPDATE matches SET is_active = 0 WHERE user1_id = ? AND user2_id = ?').run(user1, user2);
    }

    res.json(formatSuccess(null, 'Report submitted. User has been blocked.'));
  } catch (error) {
    console.error('Report user error:', error);
    res.status(500).json(formatError('Failed to submit report'));
  }
};
