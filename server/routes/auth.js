const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const pool = require('../db');
const { signToken, authRequired } = require('../auth');

async function loadUserBundle(userId) {
  const [users] = await pool.query(
    `SELECT u.id, u.login, u.employee_id, u.is_active,
            e.last_name, e.first_name, e.middle_name
       FROM users u
       LEFT JOIN employees e ON e.id = u.employee_id
      WHERE u.id = ?`,
    [userId]
  );
  if (!users.length) return null;
  const u = users[0];

  const [roleRows] = await pool.query(
    `SELECT r.name
       FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?`,
    [userId]
  );
  const roles = roleRows.map(r => r.name);

  const fullName = u.last_name
    ? `${u.last_name} ${u.first_name || ''}${u.middle_name ? ' ' + u.middle_name : ''}`.trim()
    : u.login;

  return {
    user: {
      id: u.id,
      login: u.login,
      employeeId: u.employee_id,
      name: fullName,
    },
    roles,
  };
}

router.post('/login', async (req, res) => {
  try {
    const { login, password } = req.body || {};
    if (!login || !password) {
      return res.status(400).json({ error: 'Логин и пароль обязательны' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE login = ? LIMIT 1',
      [login]
    );
    const user = rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(423).json({ error: 'Учётная запись заблокирована, попробуйте позже' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      // Считаем неудачные попытки и блокируем после 5
      const attempts = (user.failed_attempts || 0) + 1;
      const lockUntil = attempts >= 5
        ? new Date(Date.now() + 30 * 60 * 1000)
        : null;
      await pool.query(
        'UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?',
        [attempts, lockUntil, user.id]
      );
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    await pool.query(
      'UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?',
      [user.id]
    );

    const bundle = await loadUserBundle(user.id);
    if (!bundle) return res.status(500).json({ error: 'Не удалось загрузить пользователя' });

    const token = signToken({ id: user.id, login: user.login }, bundle.roles);

    const csrf = crypto.randomBytes(24).toString('hex');
    res.cookie('csrf_token', csrf, {
      httpOnly: false,
      sameSite: 'strict',
      path: '/',
      maxAge: 8 * 60 * 60 * 1000,
    });

    res.json({
      token,
      user: bundle.user,
      roles: bundle.roles,
      csrf,
      permissions: [],
    });
  } catch (e) {
    console.error('login error:', e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('csrf_token', { path: '/' });
  res.status(204).end();
});

router.get('/me', authRequired, async (req, res) => {
  try {
    const bundle = await loadUserBundle(req.user.sub);
    if (!bundle) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({
      user: bundle.user,
      roles: bundle.roles,
      permissions: [],
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
