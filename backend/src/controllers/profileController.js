import { getDbSync } from '../config/database.js';
import { generateId, formatError, formatSuccess, calculateAge } from '../utils/helpers.js';

export const createProfile = (req, res) => {
  try {
    const { name, birthdate, gender, bio, looking_for, location, min_age, max_age, max_distance } = req.body;
    const userId = req.user.id;
    const db = getDbSync();

    const age = calculateAge(birthdate);
    if (age < 18) {
      return res.status(400).json(formatError('Must be 18 or older'));
    }

    const existing = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(userId);
    if (existing) {
      return res.status(400).json(formatError('Profile already exists'));
    }

    const profileId = generateId();
    db.prepare(`
      INSERT INTO profiles (id, user_id, name, birthdate, gender, bio, looking_for, location, min_age, max_age, max_distance, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(profileId, userId, name, birthdate, gender, bio || null, looking_for || 'all', location || null, min_age || 18, max_age || 99, max_distance || 100);

    const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
    res.status(201).json(formatSuccess(profile, 'Profile created'));
  } catch (error) {
    console.error('Create profile error:', error);
    res.status(500).json(formatError('Failed to create profile'));
  }
};

export const updateProfile = (req, res) => {
  try {
    const { name, bio, looking_for, location, min_age, max_age, max_distance } = req.body;
    const userId = req.user.id;
    const db = getDbSync();

    const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
    if (!profile) {
      return res.status(404).json(formatError('Profile not found'));
    }

    db.prepare(`
      UPDATE profiles 
      SET name = COALESCE(?, name),
          bio = COALESCE(?, bio),
          looking_for = COALESCE(?, looking_for),
          location = COALESCE(?, location),
          min_age = COALESCE(?, min_age),
          max_age = COALESCE(?, max_age),
          max_distance = COALESCE(?, max_distance),
          updated_at = datetime('now')
      WHERE user_id = ?
    `).run(name, bio, looking_for, location, min_age, max_age, max_distance, userId);

    const updated = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
    res.json(formatSuccess(updated, 'Profile updated'));
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json(formatError('Failed to update profile'));
  }
};

export const getProfile = (req, res) => {
  try {
    const userId = req.params.id;
    const db = getDbSync();

    const profile = db.prepare(`
      SELECT p.*, u.last_active 
      FROM profiles p 
      JOIN users u ON p.user_id = u.id 
      WHERE p.user_id = ? AND u.is_active = 1
    `).get(userId);

    if (!profile) {
      return res.status(404).json(formatError('Profile not found'));
    }

    const photos = db.prepare('SELECT id, url, is_primary, position FROM photos WHERE user_id = ? ORDER BY position').all(userId);

    res.json(formatSuccess({ ...profile, photos, age: calculateAge(profile.birthdate) }));
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json(formatError('Failed to fetch profile'));
  }
};

export const getMyProfile = (req, res) => {
  try {
    const db = getDbSync();
    const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
    const photos = db.prepare('SELECT * FROM photos WHERE user_id = ? ORDER BY position').all(req.user.id);

    if (!profile) {
      return res.status(404).json(formatError('Profile not found'));
    }

    res.json(formatSuccess({ ...profile, photos, age: calculateAge(profile.birthdate) }));
  } catch (error) {
    console.error('Get my profile error:', error);
    res.status(500).json(formatError('Failed to fetch profile'));
  }
};
