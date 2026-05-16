const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');

const ROLES = ['admin', 'hr', 'manager', 'employee'];

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  let pwd = '';
  for (let i = 0; i < 12; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
}

router.get('/', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.login, u.is_active, u.created_at, u.employee_id,
             u.failed_attempts, u.locked_until,
             CONCAT(e.last_name, ' ', e.first_name,
                    IF(e.middle_name IS NOT NULL, CONCAT(' ', e.middle_name), '')) AS employee_name
        FROM users u
        LEFT JOIN employees e ON e.id = u.employee_id
       ORDER BY u.id
    `);

    const [allRoles] = await pool.query(`
      SELECT ur.user_id, r.name
        FROM user_roles ur
        JOIN roles r ON r.id = ur.role_id
    `);
    const rolesByUser = {};
    for (const rr of allRoles) {
      (rolesByUser[rr.user_id] = rolesByUser[rr.user_id] || []).push(rr.name);
    }

    res.json(rows.map(u => ({
      id: u.id,
      login: u.login,
      isActive: u.is_active,
      createdAt: u.created_at,
      employeeId: u.employee_id,
      employeeName: u.employee_id ? u.employee_name : null,
      roles: rolesByUser[u.id] || [],
      failedAttempts: u.failed_attempts,
      lockedUntil: u.locked_until,
    })));
  } catch (e) {
    console.error('GET /users:', e);
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id/role', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { role } = req.body || {};

    if (!ROLES.includes(role)) {
      return res.status(400).json({ error: 'Неизвестная роль' });
    }
    if (id === req.user.sub && role !== 'admin') {
      return res.status(400).json({ error: 'Нельзя снять роль admin с самого себя' });
    }

    const [userRows] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
    if (!userRows.length) return res.status(404).json({ error: 'Пользователь не найден' });

    const [roleRows] = await pool.query('SELECT id FROM roles WHERE name = ?', [role]);
    if (!roleRows.length) return res.status(400).json({ error: 'Роль не найдена в БД' });
    const roleId = roleRows[0].id;

    const [oldRoles] = await pool.query(
      `SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ?`,
      [id]
    );

    await pool.query('DELETE FROM user_roles WHERE user_id = ?', [id]);
    await pool.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [id, roleId]);

    await logChanges(
      req.user.sub, 'users', id,
      { roles: oldRoles.map(r => r.name).sort().join(',') },
      { roles: role }
    );

    res.json({ ok: true });
  } catch (e) {
    console.error('PATCH /users/:id/role:', e);
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id/active', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const val = req.body && req.body.is_active ? 1 : 0;

    if (id === req.user.sub && val === 0) {
      return res.status(400).json({ error: 'Нельзя деактивировать самого себя' });
    }

    const [oldRows] = await pool.query('SELECT is_active FROM users WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Пользователь не найден' });

    await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [val, id]);

    await logChanges(
      req.user.sub, 'users', id,
      { is_active: oldRows[0].is_active },
      { is_active: val }
    );

    res.json({ ok: true });
  } catch (e) {
    console.error('PATCH /users/:id/active:', e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/:id/reset-password', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Пользователь не найден' });

    const newPassword = generatePassword();
    const hash = await bcrypt.hash(newPassword, 12);
    await pool.query(
      'UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?',
      [hash, id]
    );

    await logChanges(req.user.sub, 'users', id,
      { password_reset: 0 }, { password_reset: 1 });

    res.json({ newPassword });
  } catch (e) {
    console.error('POST /users/:id/reset-password:', e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/:id/unlock', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Пользователь не найден' });

    await pool.query(
      'UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?',
      [id]
    );
    res.json({ ok: true });
  } catch (e) {
    console.error('POST /users/:id/unlock:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
