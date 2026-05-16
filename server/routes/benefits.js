const router = require('express').Router();
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');


router.get('/', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.name, b.description,
              (SELECT COUNT(*) FROM employee_benefits eb
                 JOIN employees e ON e.id = eb.employee_id
                WHERE eb.benefit_id = b.id
                  AND e.fire_date IS NULL
                  AND (eb.end_date IS NULL OR eb.end_date >= CURDATE())
              ) AS active_count
         FROM benefits b
        ORDER BY b.name`
    );
    res.json(rows.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      activeCount: Number(r.active_count) || 0,
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, description FROM benefits WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Льгота не найдена' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const { name, description } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Название обязательно' });
    }
    const cleanName = name.trim();

    const [dup] = await pool.query('SELECT id FROM benefits WHERE name = ?', [cleanName]);
    if (dup.length) {
      return res.status(409).json({ error: 'Льгота с таким названием уже существует' });
    }

    const [result] = await pool.query(
      'INSERT INTO benefits (name, description) VALUES (?, ?)',
      [cleanName, description || null]
    );
    await logChanges(req.user.sub, 'benefits', result.insertId, null,
      { name: cleanName, description: description || '' });

    const [rows] = await pool.query('SELECT id, name, description FROM benefits WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const BEN_FIELDS = ['name', 'description'];

router.patch('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [oldRows] = await pool.query('SELECT * FROM benefits WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Льгота не найдена' });

    const entries = Object.entries(req.body || {}).filter(([k]) => BEN_FIELDS.includes(k));
    if (!entries.length) return res.status(400).json({ error: 'Нет полей для обновления' });

    const setClause = entries.map(([k]) => `${k} = ?`).join(', ');
    const params = entries.map(([, v]) => v === '' ? null : v);
    params.push(id);

    await pool.query(`UPDATE benefits SET ${setClause} WHERE id = ?`, params);

    const [newRows] = await pool.query('SELECT * FROM benefits WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'benefits', id, oldRows[0], newRows[0]);

    res.json(newRows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [oldRows] = await pool.query('SELECT * FROM benefits WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Льгота не найдена' });

    const [usedCnt] = await pool.query(
      `SELECT COUNT(*) AS n
         FROM employee_benefits eb
         JOIN employees e ON e.id = eb.employee_id
        WHERE eb.benefit_id = ? AND e.fire_date IS NULL`,
      [id]
    );
    if (usedCnt[0].n > 0) {
      return res.status(409).json({ error: 'Льгота назначена активным сотрудникам' });
    }

    await pool.query('DELETE FROM benefits WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'benefits', id, oldRows[0], { deleted: 1 });

    res.status(204).end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
