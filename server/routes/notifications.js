const router = require('express').Router();
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { notify } = require('../notify');

const KIND_BY_TYPE = {
  user_created: 'info',
  vacation_new: 'warn',
  vacation_approved: 'pos',
  vacation_rejected: 'neg',
  benefit_assigned: 'pos',
  birthday: 'info',
};

const TITLE_BY_TYPE = {
  user_created: 'Новый пользователь',
  vacation_new: 'Новая заявка на отпуск',
  vacation_approved: 'Отпуск одобрен',
  vacation_rejected: 'Отпуск отклонён',
  benefit_assigned: 'Назначена льгота',
  birthday: 'День рождения',
};

router.get('/', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT id, type, message, is_read, created_at
        FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100
    `, [req.user.sub]);

    res.json(rows.map(n => ({
      id: n.id,
      kind: KIND_BY_TYPE[n.type] || 'info',
      title: TITLE_BY_TYPE[n.type] || 'Уведомление',
      body: n.message,
      time: formatTime(n.created_at),
      unread: !n.is_read,
    })));
  } catch (e) {
    console.error('GET /notifications:', e);
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id/read', authRequired, async (req, res) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.sub]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/read-all', authRequired, async (req, res) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE user_id = ?`,
      [req.user.sub]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/birthday-check', authRequired, requireRole('admin', 'hr'), birthdayCheck);
router.post('/birthday-check', authRequired, requireRole('admin', 'hr'), birthdayCheck);

async function birthdayCheck(req, res) {
  try {
    const [bdays] = await pool.query(`
      SELECT e.last_name, e.first_name, e.middle_name,
             d.name AS dept_name,
             YEAR(CURDATE()) - YEAR(e.birth_date) AS age
      FROM employees e
      LEFT JOIN departments d ON d.id = e.department_id
      WHERE e.fire_date IS NULL
        AND MONTH(e.birth_date) = MONTH(CURDATE())
        AND DAY(e.birth_date) = DAY(CURDATE())
    `);
    if (!bdays.length) return res.json({ sent: 0 });

    const [recipients] = await pool.query(`
      SELECT DISTINCT u.id
      FROM users u
      JOIN user_roles ur ON ur.user_id = u.id
      JOIN roles r ON r.id = ur.role_id
      WHERE r.name IN ('admin', 'hr') AND u.is_active = 1
    `);

    let sent = 0;
    for (const b of bdays) {
      const fio = `${b.last_name} ${b.first_name}${b.middle_name ? ' ' + b.middle_name : ''}`;
      const msg = `Сегодня день рождения у ${fio} (отдел: ${b.dept_name || '—'}, ${b.age} лет)`;
      for (const rcp of recipients) {
        const [dup] = await pool.query(
          `SELECT id FROM notifications
            WHERE user_id = ? AND type = 'birthday' AND message = ?
              AND DATE(created_at) = CURDATE()`,
          [rcp.id, msg]
        );
        if (dup.length) continue;
        await notify(rcp.id, 'birthday', msg);
        sent++;
      }
    }
    res.json({ sent });
  } catch (e) {
    console.error('birthday-check:', e);
    res.status(500).json({ error: e.message });
  }
}

function formatTime(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return 'только что';
  if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
  const days = Math.floor(diff / 86400);
  if (days === 1) return 'Вчера';
  if (days < 7) return `${days} дня назад`;
  return d.toLocaleDateString('ru-RU');
}

module.exports = router;
