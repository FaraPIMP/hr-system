const router = require('express').Router();
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');

router.get('/', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.title, p.description,
              (SELECT COUNT(*) FROM employees WHERE position_id = p.id AND fire_date IS NULL) AS employees_count
         FROM positions p
        ORDER BY p.title`
    );
    res.json(rows.map(r => ({
      id: r.id,
      title: r.title,
      description: r.description,
      employeeCount: Number(r.employees_count) || 0,
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, title, description FROM positions WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Должность не найдена' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const { title, description } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Название должности обязательно' });
    }
    const cleanTitle = title.trim();

    const [dup] = await pool.query('SELECT id FROM positions WHERE title = ?', [cleanTitle]);
    if (dup.length) {
      return res.status(409).json({ error: 'Должность с таким названием уже существует' });
    }

    const [result] = await pool.query(
      'INSERT INTO positions (title, description) VALUES (?, ?)',
      [cleanTitle, description || null]
    );
    await logChanges(req.user.sub, 'positions', result.insertId, null,
      { title: cleanTitle, description: description || '' });

    const [rows] = await pool.query('SELECT id, title, description FROM positions WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const POS_FIELDS = ['title', 'description'];

router.patch('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [oldRows] = await pool.query('SELECT * FROM positions WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Должность не найдена' });

    const entries = Object.entries(req.body || {}).filter(([k]) => POS_FIELDS.includes(k));
    if (!entries.length) return res.status(400).json({ error: 'Нет полей для обновления' });

    const setClause = entries.map(([k]) => `${k} = ?`).join(', ');
    const params = entries.map(([, v]) => v === '' ? null : v);
    params.push(id);

    await pool.query(`UPDATE positions SET ${setClause} WHERE id = ?`, params);

    const [newRows] = await pool.query('SELECT * FROM positions WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'positions', id, oldRows[0], newRows[0]);

    res.json(newRows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [oldRows] = await pool.query('SELECT * FROM positions WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Должность не найдена' });

    const [usedCnt] = await pool.query(
      'SELECT COUNT(*) AS n FROM employees WHERE position_id = ? AND fire_date IS NULL',
      [id]
    );
    if (usedCnt[0].n > 0) {
      return res.status(409).json({ error: 'Должность используется активными сотрудниками' });
    }

    await pool.query('DELETE FROM positions WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'positions', id, oldRows[0], { deleted: 1 });

    res.status(204).end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
