import 'dotenv/config';
import { getDb } from '../src/config/database.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const seedUsers = [
  { email: 'alice@example.com', name: 'Alice', gender: 'female', bio: 'Love hiking and coffee', birthdate: '1995-03-15', looking_for: 'male' },
  { email: 'bob@example.com', name: 'Bob', gender: 'male', bio: 'Software dev, dog lover', birthdate: '1992-07-22', looking_for: 'female' },
  { email: 'carol@example.com', name: 'Carol', gender: 'female', bio: 'Artist and musician', birthdate: '1998-11-08', looking_for: 'male' },
  { email: 'david@example.com', name: 'David', gender: 'male', bio: 'Fitness enthusiast', birthdate: '1990-01-30', looking_for: 'female' },
  { email: 'emma@example.com', name: 'Emma', gender: 'female', bio: 'Bookworm and traveler', birthdate: '1996-05-12', looking_for: 'male' },
];

async function seed() {
  console.log('Seeding database...');
  
  const db = await getDb();
  const passwordHash = await bcrypt.hash('password123', 12);

  for (const user of seedUsers) {
    const userId = uuidv4();
    const profileId = uuidv4();
    
    // Check if user exists
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(user.email);
    if (existing) {
      console.log(`User ${user.email} already exists, skipping...`);
      continue;
    }
    
    db.prepare(`
      INSERT INTO users (id, email, password_hash, is_verified, created_at, updated_at, last_active)
      VALUES (?, ?, ?, 1, datetime('now'), datetime('now'), datetime('now'))
    `).run(userId, user.email, passwordHash);
    
    db.prepare(`
      INSERT INTO profiles (id, user_id, name, birthdate, gender, bio, looking_for, location, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(profileId, userId, user.name, user.birthdate, user.gender, user.bio, user.looking_for, 'New York, NY');
    
    console.log(`Created user: ${user.email}`);
  }
  
  console.log('Seeding completed! Test accounts created with password: password123');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
