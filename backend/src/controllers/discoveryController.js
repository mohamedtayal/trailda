import { getDbSync } from '../config/database.js';
import { formatError, formatSuccess, calculateAge } from '../utils/helpers.js';

export const getDiscoveryFeed = (req, res) => {
  try {
    const userId = req.user.id;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const offset = parseInt(req.query.offset) || 0;
    const db = getDbSync();

    const myProfile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
    if (!myProfile) {
      return res.status(400).json(formatError('Please complete your profile first'));
    }

    const profiles = db.prepare(`
      SELECT p.*, u.last_active,
        (SELECT url FROM photos WHERE user_id = p.user_id AND is_primary = 1 LIMIT 1) as primary_photo
      FROM profiles p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id != ?
        AND u.is_active = 1
        AND p.user_id NOT IN (SELECT to_user_id FROM likes WHERE from_user_id = ?)
        AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?)
        AND p.user_id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = ?)
        AND (? = 'all' OR p.gender = ?)
        AND (p.looking_for = 'all' OR p.looking_for = ?)
      ORDER BY u.last_active DESC
      LIMIT ? OFFSET ?
    `).all(userId, userId, userId, userId, myProfile.looking_for, myProfile.looking_for, myProfile.gender, limit, offset);

    const enrichedProfiles = profiles.map(profile => {
      const photos = db.prepare('SELECT id, url, is_primary FROM photos WHERE user_id = ? ORDER BY position').all(profile.user_id);
      return {
        ...profile,
        age: calculateAge(profile.birthdate),
        photos
      };
    });

    res.json(formatSuccess({
      profiles: enrichedProfiles,
      hasMore: profiles.length === limit
    }));
  } catch (error) {
    console.error('Discovery feed error:', error);
    res.status(500).json(formatError('Failed to fetch discovery feed'));
  }
};

export const getProfileDetail = (req, res) => {
  try {
    const userId = req.user.id;
    const targetId = req.params.id;
    const db = getDbSync();

    const block = db.prepare(`
      SELECT id FROM blocks 
      WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
    `).get(userId, targetId, targetId, userId);

    if (block) {
      return res.status(403).json(formatError('Cannot view this profile'));
    }

    const profile = db.prepare(`
      SELECT p.*, u.last_active 
      FROM profiles p 
      JOIN users u ON p.user_id = u.id 
      WHERE p.user_id = ? AND u.is_active = 1
    `).get(targetId);

    if (!profile) {
      return res.status(404).json(formatError('Profile not found'));
    }

    const photos = db.prepare('SELECT id, url, is_primary FROM photos WHERE user_id = ? ORDER BY position').all(targetId);

    res.json(formatSuccess({
      ...profile,
      age: calculateAge(profile.birthdate),
      photos
    }));
  } catch (error) {
    console.error('Get profile detail error:', error);
    res.status(500).json(formatError('Failed to fetch profile'));
  }
};
