import { getDbSync } from '../config/database.js';
import { generateId, formatError, formatSuccess } from '../utils/helpers.js';
import fs from 'fs';
import path from 'path';

const MAX_PHOTOS = 6;

export const uploadPhoto = (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDbSync();

    if (!req.file) {
      return res.status(400).json(formatError('No file uploaded'));
    }

    const count = db.prepare('SELECT COUNT(*) as count FROM photos WHERE user_id = ?').get(userId);
    if (count.count >= MAX_PHOTOS) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json(formatError(`Maximum ${MAX_PHOTOS} photos allowed`));
    }

    const photoId = generateId();
    const url = `/uploads/${req.file.filename}`;
    const isPrimary = count.count === 0 ? 1 : 0;
    const position = count.count;

    db.prepare(`
      INSERT INTO photos (id, user_id, url, is_primary, position, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(photoId, userId, url, isPrimary, position);

    const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(photoId);
    res.status(201).json(formatSuccess(photo, 'Photo uploaded'));
  } catch (error) {
    console.error('Upload photo error:', error);
    res.status(500).json(formatError('Failed to upload photo'));
  }
};

export const deletePhoto = (req, res) => {
  try {
    const userId = req.user.id;
    const photoId = req.params.id;
    const db = getDbSync();

    const photo = db.prepare('SELECT * FROM photos WHERE id = ? AND user_id = ?').get(photoId, userId);
    if (!photo) {
      return res.status(404).json(formatError('Photo not found'));
    }

    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', path.basename(photo.url));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    db.prepare('DELETE FROM photos WHERE id = ?').run(photoId);

    if (photo.is_primary) {
      const nextPhoto = db.prepare('SELECT id FROM photos WHERE user_id = ? ORDER BY position LIMIT 1').get(userId);
      if (nextPhoto) {
        db.prepare('UPDATE photos SET is_primary = 1 WHERE id = ?').run(nextPhoto.id);
      }
    }

    const photos = db.prepare('SELECT id FROM photos WHERE user_id = ? ORDER BY position').all(userId);
    photos.forEach((p, idx) => {
      db.prepare('UPDATE photos SET position = ? WHERE id = ?').run(idx, p.id);
    });

    res.json(formatSuccess(null, 'Photo deleted'));
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json(formatError('Failed to delete photo'));
  }
};

export const setPrimaryPhoto = (req, res) => {
  try {
    const userId = req.user.id;
    const photoId = req.params.id;
    const db = getDbSync();

    const photo = db.prepare('SELECT * FROM photos WHERE id = ? AND user_id = ?').get(photoId, userId);
    if (!photo) {
      return res.status(404).json(formatError('Photo not found'));
    }

    db.prepare('UPDATE photos SET is_primary = 0 WHERE user_id = ?').run(userId);
    db.prepare('UPDATE photos SET is_primary = 1 WHERE id = ?').run(photoId);

    res.json(formatSuccess(null, 'Primary photo updated'));
  } catch (error) {
    console.error('Set primary photo error:', error);
    res.status(500).json(formatError('Failed to update primary photo'));
  }
};

export const getPhotos = (req, res) => {
  try {
    const db = getDbSync();
    const photos = db.prepare('SELECT * FROM photos WHERE user_id = ? ORDER BY position').all(req.user.id);
    res.json(formatSuccess(photos));
  } catch (error) {
    console.error('Get photos error:', error);
    res.status(500).json(formatError('Failed to fetch photos'));
  }
};
