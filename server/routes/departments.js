const router = require('express').Router();
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');


const PALETTE = ['#e8b84a', '#5aa9ef', '#3fc17a', '#c58bd4', '#ef7c5a', '#5fc9c9', '#d4a374', '#b9c87a'];
const ICONS   = ['code', 'cart', 'truck', 'briefcase', 'megaphone', 'box', 'building', 'users'];

const BASE_QUERY = `
  SELECT
    d.id,
    d.name,
    d.description,
    d.is_active,
    d.parent_id,
    d.head_id,
    CONCAT(
      h.last_name, ' ',
      LEFT(h.first_name, 1), '.',
      IF(h.middle_name IS NOT NULL, CONCAT(' ', LEFT(h.middle_name, 1), '.'), '')
    ) AS dept_lead,
    (SELECT COUNT(*) FROM employees
       WHERE department_id = d.id AND fire_date IS NULL) AS count
  FROM departments d
  LEFT JOIN employees h ON d.head_id = h.id
`;

function mapDept(row) {
  const count = Number(row.count) || 0;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    parent_id: row.parent_id,
    lead: row.dept_lead || null,
    head_id: row.head_id,
    icon: ICONS[row.id % ICONS.length],
    color: PALETTE[row.id % PALETTE.length],
    count,
    target: count + 2,
    is_active: row.is_active,
  };
}

function buildTree(flat) {
  const byId = {};
  flat.forEach(d => { byId[d.id] = { ...d, children: [] }; });
  const roots = [];
  flat.forEach(d => {
    if (d.parent_id != null && byId[d.parent_id]) {
      byId[d.parent_id].children.push(byId[d.id]);
    } else {
      roots.push(byId[d.id]);
    }
  });
  return roots;
}

async function getDescendants(deptId) {
  const descendants = new Set();
  let queue = [deptId];
  while (queue.length) {
    const [rows] = await pool.query(
      'SELECT id FROM departments WHERE parent_id IN (?)',
      [queue]
    );
    queue = [];
    for (const r of rows) {
      if (!descendants.has(r.id)) {
        descendants.add(r.id);
        queue.push(r.id);
      }
    }
  }
  return descendants;
}

async function fetchDeptById(id) {
  const [rows] = await pool.query(BASE_QUERY + ' WHERE d.id = ?', [id]);
  return rows.length ? mapDept(rows[0]) : null;
}

router.get('/', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_QUERY + ' WHERE d.is_active = 1 ORDER BY d.name');
    const list = rows.map(mapDept);
    if (req.query.tree === '1' || req.query.tree === 'true') {
      return res.json(buildTree(list));
    }
    res.json(list);
  } catch (e) {
    console.error('GET /departments:', e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', authRequired, async (req, res) => {
  try {
    const dept = await fetchDeptById(req.params.id);
    if (!dept) return res.status(404).json({ error: 'Отдел не найден' });
    res.json(dept);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const { name, description, parent_id, head_id } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Название обязательно' });
    }

    if (parent_id) {
      const [parRows] = await pool.query(
        'SELECT id FROM departments WHERE id = ? AND is_active = 1',
        [parent_id]
      );
      if (!parRows.length) {
        return res.status(400).json({ error: 'Родительский отдел не найден или удалён' });
      }
    }

    const [result] = await pool.query(
      `INSERT INTO departments (name, description, parent_id, head_id, created_at, is_active)
       VALUES (?, ?, ?, ?, NOW(), 1)`,
      [name.trim(), description || null, parent_id || null, head_id || null]
    );

    await logChanges(
      req.user.sub,
      'departments',
      result.insertId,
      null,
      {
        name: name.trim(),
        description: description || '',
        parent_id: parent_id || null,
        head_id: head_id || null,
        is_active: 1,
      }
    );

    const created = await fetchDeptById(result.insertId);
    res.status(201).json(created);
  } catch (e) {
    console.error('POST /departments:', e);
    res.status(500).json({ error: e.message });
  }
});

const DEPT_FIELDS = ['name', 'description', 'parent_id', 'head_id', 'is_active'];

router.patch('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [oldRows] = await pool.query('SELECT * FROM departments WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Отдел не найден' });
    const oldRow = oldRows[0];

    const entries = Object.entries(req.body || {}).filter(([k]) => DEPT_FIELDS.includes(k));
    if (!entries.length) return res.status(400).json({ error: 'Нет полей для обновления' });

    const parentEntry = entries.find(([k]) => k === 'parent_id');
    if (parentEntry) {
      const newParent = parentEntry[1] === '' || parentEntry[1] == null
        ? null
        : parseInt(parentEntry[1]);
      if (newParent !== null) {
        if (newParent === id) {
          return res.status(400).json({ error: 'Невозможно установить родителя: возник цикл' });
        }
        const descendants = await getDescendants(id);
        if (descendants.has(newParent)) {
          return res.status(400).json({ error: 'Невозможно установить родителя: возник цикл' });
        }
        const [parRows] = await pool.query(
          'SELECT id FROM departments WHERE id = ? AND is_active = 1',
          [newParent]
        );
        if (!parRows.length) {
          return res.status(400).json({ error: 'Родительский отдел не найден' });
        }
      }
    }

    const setClause = entries.map(([k]) => `${k} = ?`).join(', ');
    const params = entries.map(([, v]) => v === '' ? null : v);
    params.push(id);

    await pool.query(`UPDATE departments SET ${setClause} WHERE id = ?`, params);

    const [newRows] = await pool.query('SELECT * FROM departments WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'departments', id, oldRow, newRows[0]);

    const dept = await fetchDeptById(id);
    res.json(dept);
  } catch (e) {
    console.error('PATCH /departments:', e);
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [oldRows] = await pool.query('SELECT * FROM departments WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Отдел не найден' });

    const [empCnt] = await pool.query(
      'SELECT COUNT(*) AS n FROM employees WHERE department_id = ? AND fire_date IS NULL',
      [id]
    );
    if (empCnt[0].n > 0) {
      return res.status(409).json({ error: 'Отдел содержит активных сотрудников' });
    }

    const [childCnt] = await pool.query(
      'SELECT COUNT(*) AS n FROM departments WHERE parent_id = ? AND is_active = 1',
      [id]
    );
    if (childCnt[0].n > 0) {
      return res.status(409).json({ error: 'В отделе есть активные подразделения' });
    }

    await pool.query('UPDATE departments SET is_active = 0 WHERE id = ?', [id]);

    const [newRows] = await pool.query('SELECT * FROM departments WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'departments', id, oldRows[0], newRows[0]);

    res.status(204).end();
  } catch (e) {
    console.error('DELETE /departments:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
