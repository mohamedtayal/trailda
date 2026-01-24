import { getDbSync } from '../config/database.js';
import { formatError, formatSuccess, calculateAge } from '../utils/helpers.js';

export const getMatches = (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDbSync();

    const matches = db.prepare(`
      SELECT m.*,
        CASE WHEN m.user1_id = ? THEN m.user2_id ELSE m.user1_id END as other_user_id
      FROM matches m
      WHERE (m.user1_id = ? OR m.user2_id = ?) 
        AND m.is_active = 1
      ORDER BY m.created_at DESC
    `).all(userId, userId, userId);

    const enrichedMatches = matches.map(match => {
      const otherUserId = match.other_user_id;
      
      const block = db.prepare(`
        SELECT id FROM blocks 
        WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
      `).get(userId, otherUserId, otherUserId, userId);

      if (block) return null;

      const profile = db.prepare(`
        SELECT p.*, u.last_active 
        FROM profiles p 
        JOIN users u ON p.user_id = u.id 
        WHERE p.user_id = ?
      `).get(otherUserId);

      if (!profile) return null;

      const primaryPhoto = db.prepare('SELECT url FROM photos WHERE user_id = ? AND is_primary = 1').get(otherUserId);
      
      const lastMessage = db.prepare(`
        SELECT * FROM messages WHERE match_id = ? ORDER BY created_at DESC LIMIT 1
      `).get(match.id);

      const unreadCount = db.prepare(`
        SELECT COUNT(*) as count FROM messages 
        WHERE match_id = ? AND sender_id != ? AND read_at IS NULL
      `).get(match.id, userId);

      return {
        matchId: match.id,
        matchedAt: match.created_at,
        profile: {
          ...profile,
          age: calculateAge(profile.birthdate),
          primaryPhoto: primaryPhoto?.url
        },
        lastMessage,
        unreadCount: unreadCount.count
      };
    }).filter(Boolean);

    res.json(formatSuccess(enrichedMatches));
  } catch (error) {
    console.error('Get matches error:', error);
    res.status(500).json(formatError('Failed to fetch matches'));
  }
};

export const unmatch = (req, res) => {
  try {
    const userId = req.user.id;
    const matchId = req.params.id;
    const db = getDbSync();

    const match = db.prepare(`
      SELECT * FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?)
    `).get(matchId, userId, userId);

    if (!match) {
      return res.status(404).json(formatError('Match not found'));
    }

    db.prepare('UPDATE matches SET is_active = 0 WHERE id = ?').run(matchId);

    const otherUserId = match.user1_id === userId ? match.user2_id : match.user1_id;
    db.prepare('DELETE FROM likes WHERE (from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?)').run(userId, otherUserId, otherUserId, userId);

    res.json(formatSuccess(null, 'Unmatched successfully'));
  } catch (error) {
    console.error('Unmatch error:', error);
    res.status(500).json(formatError('Failed to unmatch'));
  }
};

export const getMatchById = (req, res) => {
  try {
    const userId = req.user.id;
    const matchId = req.params.id;
    const db = getDbSync();

    const match = db.prepare(`
      SELECT * FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?) AND is_active = 1
    `).get(matchId, userId, userId);

    if (!match) {
      return res.status(404).json(formatError('Match not found'));
    }

    const otherUserId = match.user1_id === userId ? match.user2_id : match.user1_id;
    
    const profile = db.prepare(`
      SELECT p.*, u.last_active 
      FROM profiles p 
      JOIN users u ON p.user_id = u.id 
      WHERE p.user_id = ?
    `).get(otherUserId);

    const photos = db.prepare('SELECT id, url, is_primary FROM photos WHERE user_id = ? ORDER BY position').all(otherUserId);

    res.json(formatSuccess({
      matchId: match.id,
      matchedAt: match.created_at,
      profile: {
        ...profile,
        age: calculateAge(profile.birthdate),
        photos
      }
    }));
  } catch (error) {
    console.error('Get match error:', error);
    res.status(500).json(formatError('Failed to fetch match'));
  }
};
