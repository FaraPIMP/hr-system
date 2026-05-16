const pool = require('./db');

async function notify(userId, type, message) {
  if (!userId) return;
  await pool.query(
    `INSERT INTO notifications (user_id, type, message, is_read, created_at)
     VALUES (?, ?, ?, 0, NOW())`,
    [userId, type, message]
  );
}

module.exports = { notify };
