const router = require('express').Router();
const path = require('path');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');
const { notify } = require('../notify');

const PHOTOS_DIR = path.join(__dirname, '..', 'uploads', 'photos');
const PHOTO_LIMIT_BYTES = 15 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PHOTOS_DIR),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
    cb(null, `${req.params.id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: PHOTO_LIMIT_BYTES },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
      cb(null, true);
    } else {
      cb(new Error('Только JPG/PNG'));
    }
  },
});

async function canUploadEmployeePhoto(req, employeeId) {
  const roles = (req.user && req.user.roles) || [];
  if (roles.includes('admin') || roles.includes('hr')) return true;
  const [rows] = await pool.query(
    'SELECT employee_id FROM users WHERE id = ? AND is_active = 1',
    [req.user.sub]
  );
  return rows.length && Number(rows[0].employee_id) === Number(employeeId);
}

const BASE_QUERY = `
  SELECT
    e.id, e.last_name, e.first_name, e.middle_name,
    e.email, e.phone, e.birth_date, e.gender, e.inn, e.snils,
    e.hire_date, e.fire_date, e.photo,
    e.department_id, e.position_id,
    p.title AS position_title,
    EXISTS(
      SELECT 1 FROM attendance a
       WHERE a.employee_id = e.id
         AND DATE(a.check_in) = CURDATE()
         AND a.check_out IS NULL
    ) AS is_online,
    EXISTS(
      SELECT 1 FROM attendance a
       WHERE a.employee_id = e.id
         AND DATE(a.check_in) = CURDATE()
    ) AS checked_in_today
  FROM employees e
  LEFT JOIN positions p ON p.id = e.position_id
`;

function mapEmployee(row) {
  let status = 'off';
  if (row.is_online) status = 'online';
  else if (row.checked_in_today) status = 'away';

  const middle = row.middle_name ? ' ' + row.middle_name : '';
  return {
    id: row.id,
    name: `${row.last_name} ${row.first_name}${middle}`,
    lastName: row.last_name,
    firstName: row.first_name,
    middleName: row.middle_name,
    role: row.position_title || '',
    dept: row.department_id,
    email: row.email || '',
    phone: row.phone || '',
    hireDate: row.hire_date,
    birthDate: row.birth_date,
    gender: row.gender,
    positionId: row.position_id,
    inn: row.inn,
    snils: row.snils,
    photo: row.photo,
    status,
  };
}

async function fetchEmployeeById(id) {
  const [rows] = await pool.query(BASE_QUERY + ' WHERE e.id = ?', [id]);
  return rows.length ? mapEmployee(rows[0]) : null;
}

const EMP_FIELDS = [
  'last_name', 'first_name', 'middle_name',
  'birth_date', 'gender',
  'phone', 'email', 'inn', 'snils',
  'hire_date', 'fire_date',
  'department_id', 'position_id',
  'photo',
];

router.get('/', authRequired, async (req, res) => {
  try {
    const { dept, status, search, includeFired } = req.query;

    let sql = BASE_QUERY + ' WHERE 1=1';
    const params = [];

    if (!includeFired || includeFired === '0' || includeFired === 'false') {
      sql += ' AND e.fire_date IS NULL';
    }
    if (dept && dept !== 'all') {
      sql += ' AND e.department_id = ?';
      params.push(dept);
    }
    if (search) {
      sql += ' AND (e.last_name LIKE ? OR e.first_name LIKE ? OR e.middle_name LIKE ? OR e.email LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }
    sql += ' ORDER BY e.last_name, e.first_name';

    const [rows] = await pool.query(sql, params);
    let list = rows.map(mapEmployee);

    if (status && ['online', 'away', 'off'].includes(status)) {
      list = list.filter(emp => emp.status === status);
    }

    res.json(list);
  } catch (e) {
    console.error('GET /employees:', e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', authRequired, async (req, res) => {
  try {
    const emp = await fetchEmployeeById(req.params.id);
    if (!emp) return res.status(404).json({ error: 'Сотрудник не найден' });
    res.json(emp);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  const required = ['last_name', 'first_name', 'birth_date', 'gender', 'email', 'hire_date', 'department_id', 'position_id'];
  for (const f of required) {
    if (req.body[f] == null || req.body[f] === '') {
      return res.status(400).json({ error: `Поле ${f} обязательно` });
    }
  }

  const { login, password } = req.body;
  const createUser = Boolean(login && password);

  if (createUser) {
    const [existing] = await pool.query('SELECT id FROM users WHERE login = ?', [login]);
    if (existing.length) {
      return res.status(409).json({ error: 'Логин уже занят' });
    }
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const {
      last_name, first_name, middle_name, birth_date, gender,
      phone, email, inn, snils, hire_date, department_id, position_id,
    } = req.body;

    const [empResult] = await connection.query(
      `INSERT INTO employees
       (last_name, first_name, middle_name, birth_date, gender,
        phone, email, inn, snils, hire_date,
        department_id, position_id, fire_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        last_name, first_name, middle_name || null, birth_date, gender,
        phone || null, email, inn || null, snils || null, hire_date,
        department_id, position_id,
      ]
    );
    const employeeId = empResult.insertId;

    if (createUser) {
      const roleName = req.body.role || 'employee';
      const [roles] = await connection.query('SELECT id FROM roles WHERE name = ?', [roleName]);
      if (!roles.length) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ error: 'Неизвестная роль' });
      }
      const roleId = roles[0].id;

      const passwordHash = await bcrypt.hash(password, 12);
      const [userResult] = await connection.query(
        `INSERT INTO users (login, password_hash, employee_id, is_active, created_at)
         VALUES (?, ?, ?, 1, NOW())`,
        [login, passwordHash, employeeId]
      );
      const userId = userResult.insertId;

      await connection.query(
        'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
        [userId, roleId]
      );
    }

    await connection.commit();
    connection.release();

    if (createUser) {
      try {
        const roleName = req.body.role || 'employee';
        const [admins] = await pool.query(
          `SELECT u.id
             FROM users u
             JOIN user_roles ur ON ur.user_id = u.id
             JOIN roles r ON r.id = ur.role_id
            WHERE r.name = 'admin' AND u.is_active = 1`
        );
        const fio = `${req.body.last_name} ${req.body.first_name}`;
        const msg = `Создан новый пользователь: ${fio} (логин: ${login}, роль: ${roleName})`;
        await Promise.all(admins.map(a => notify(a.id, 'user_created', msg)));
      } catch (e) {
        console.error('notify user_created:', e);
      }
    }

    const emp = await fetchEmployeeById(employeeId);
    res.status(201).json(emp);
  } catch (e) {
    try { await connection.rollback(); } catch (_) {}
    connection.release();
    console.error('POST /employees:', e);
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = req.params.id;

    const [oldRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Сотрудник не найден' });
    const oldRow = oldRows[0];

    const entries = Object.entries(req.body).filter(([k]) => EMP_FIELDS.includes(k));
    if (!entries.length) return res.status(400).json({ error: 'Нет полей для обновления' });

    const setClause = entries.map(([k]) => `${k} = ?`).join(', ');
    const params = entries.map(([, v]) => v === '' ? null : v);
    params.push(id);

    await pool.query(`UPDATE employees SET ${setClause} WHERE id = ?`, params);

    const [newRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [id]);
    const newRow = newRows[0];

    await logChanges(req.user.sub, 'employees', id, oldRow, newRow);

    const emp = await fetchEmployeeById(id);
    res.json(emp);
  } catch (e) {
    console.error('PATCH /employees:', e);
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = req.params.id;
    const [oldRows] = await pool.query('SELECT fire_date FROM employees WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Сотрудник не найден' });

    await pool.query('UPDATE employees SET fire_date = NOW() WHERE id = ?', [id]);
    await pool.query('UPDATE users SET is_active = 0 WHERE employee_id = ?', [id]);

    const [newRows] = await pool.query('SELECT fire_date FROM employees WHERE id = ?', [id]);
    await logChanges(
      req.user.sub,
      'employees',
      id,
      { fire_date: oldRows[0].fire_date },
      { fire_date: newRows[0].fire_date }
    );

    res.status(204).end();
  } catch (e) {
    console.error('DELETE /employees:', e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/:id/photo', authRequired, async (req, res) => {
  let employeeId;
  try {
    employeeId = parseInt(req.params.id);
    if (!employeeId) return res.status(400).json({ error: 'Некорректный ID сотрудника' });
    if (!(await canUploadEmployeePhoto(req, employeeId))) {
      return res.status(403).json({ error: 'Можно менять только своё фото' });
    }
  } catch (e) {
    console.error('POST /employees/:id/photo access:', e);
    return res.status(500).json({ error: e.message });
  }

  upload.single('photo')(req, res, async (err) => {
    if (err) {
      let msg = err.message;
      if (err.code === 'LIMIT_FILE_SIZE') msg = 'Файл больше 15MB';
      return res.status(400).json({ error: msg });
    }
    try {
      if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });

      const photoPath = `/uploads/photos/${req.file.filename}`;
      const [r] = await pool.query(
        'UPDATE employees SET photo = ? WHERE id = ?',
        [photoPath, employeeId]
      );
      if (!r.affectedRows) return res.status(404).json({ error: 'Сотрудник не найден' });

      res.json({ photo: photoPath });
    } catch (e) {
      console.error('POST /employees/:id/photo:', e);
      res.status(500).json({ error: e.message });
    }
  });
});

module.exports = router;
