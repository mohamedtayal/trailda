import { Router } from 'express';
import { getDbSync } from '../config/database.js';

const router = Router();

// Simple admin page - shows all users
router.get('/', (req, res) => {
  const db = getDbSync();
  
  const users = db.prepare(`
    SELECT u.id, u.email, u.created_at, u.last_active, u.is_active,
           p.name, p.gender, p.birthdate, p.bio, p.location
    FROM users u
    LEFT JOIN profiles p ON u.id = p.user_id
    ORDER BY u.created_at DESC
  `).all();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>HeartLink Admin</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5; }
    h1 { color: #ec4899; }
    table { width: 100%; border-collapse: collapse; background: white; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #ec4899; color: white; }
    tr:hover { background: #f9f9f9; }
    .badge { padding: 4px 8px; border-radius: 4px; font-size: 12px; }
    .active { background: #10b981; color: white; }
    .inactive { background: #ef4444; color: white; }
    .info { background: #ffe4e6; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
  </style>
</head>
<body>
  <h1>💕 HeartLink Admin Panel</h1>
  
  <div class="info">
    <strong>Test Password for all users:</strong> <code>password123</code>
  </div>
  
  <h2>Users (${users.length})</h2>
  <table>
    <tr>
      <th>#</th>
      <th>Email</th>
      <th>Name</th>
      <th>Gender</th>
      <th>Location</th>
      <th>Status</th>
      <th>Created</th>
    </tr>
    ${users.map((u, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${u.email}</strong></td>
      <td>${u.name || '-'}</td>
      <td>${u.gender || '-'}</td>
      <td>${u.location || '-'}</td>
      <td><span class="badge ${u.is_active ? 'active' : 'inactive'}">${u.is_active ? 'Active' : 'Inactive'}</span></td>
      <td>${u.created_at || '-'}</td>
    </tr>
    `).join('')}
  </table>
</body>
</html>
  `;
  
  res.send(html);
});

export default router;
