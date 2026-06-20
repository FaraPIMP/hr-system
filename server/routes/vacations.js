const router = require('express').Router();
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');
const { notify } = require('../notify');


const BASE_QUERY = `
  SELECT
    vr.id,
    vr.employee_id,
    vr.start_date,
    vr.end_date,
    vr.type,
    vr.status,
    vr.comment,
    vr.approved_by,
    vr.created_at,
    DATEDIFF(vr.end_date, vr.start_date) + 1 AS days,
    e.last_name, e.first_name, e.middle_name,
    e.department_id,
    ae.last_name  AS appr_last,
    ae.first_name AS appr_first
  FROM vacation_requests vr
  JOIN employees e ON e.id = vr.employee_id
  LEFT JOIN employees ae ON ae.id = vr.approved_by
`;

function mapVacation(r) {
  const middle = r.middle_name ? ' ' + r.middle_name : '';
  const approverName = r.appr_last
    ? `${r.appr_last} ${r.appr_first ? r.appr_first[0] + '.' : ''}`
    : null;
  return {
    id: r.id,
    employeeId: r.employee_id,
    employeeName: `${r.last_name} ${r.first_name}${middle}`,
    startDate: r.start_date,
    endDate: r.end_date,
    days: r.days,
    type: r.type || 'Ежегодный отпуск',
    status: r.status,
    reason: r.comment,
    approvedBy: r.approved_by,
    approverName,
    createdAt: r.created_at,
  };
}

function hasAnyRole(req, ...roles) {
  const ur = (req.user && req.user.roles) || [];
  return roles.some(r => ur.includes(r));
}

async function getOwnEmployeeId(userId) {
  const [rows] = await pool.query('SELECT employee_id FROM users WHERE id = ?', [userId]);
  return rows.length ? rows[0].employee_id : null;
}

async function getUserIdByEmployeeId(employeeId) {
  if (!employeeId) return null;
  const [rows] = await pool.query(
    'SELECT id FROM users WHERE employee_id = ? AND is_active = 1 LIMIT 1',
    [employeeId]
  );
  return rows.length ? rows[0].id : null;
}

async function checkApproveAccess(req, vacationId) {
  if (hasAnyRole(req, 'admin', 'hr')) return true;
  if (!hasAnyRole(req, 'manager')) return false;

  const managerEmployeeId = await getOwnEmployeeId(req.user.sub);
  if (!managerEmployeeId) return false;

  const [rows] = await pool.query(
    `SELECT d.head_id
       FROM vacation_requests vr
       JOIN employees e ON e.id = vr.employee_id
       LEFT JOIN departments d ON d.id = e.department_id
      WHERE vr.id = ?`,
    [vacationId]
  );
  if (!rows.length) return false;
  return rows[0].head_id === managerEmployeeId;
}

function pad2(n) { return String(n).padStart(2, '0'); }
function fmtD(d) {
  if (!d) return '';
  const dt = new Date(d);
  return `${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)}.${dt.getFullYear()}`;
}

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year
    && d.getUTCMonth() === month - 1
    && d.getUTCDate() === day;
}

router.get('/', authRequired, async (req, res) => {
  try {
    let { year, month, employee, status } = req.query;

    if (!hasAnyRole(req, 'admin', 'hr', 'manager')) {
      employee = await getOwnEmployeeId(req.user.sub);
    }

    let sql = BASE_QUERY + ' WHERE 1=1';
    const params = [];

    if (year && month) {
      const y = parseInt(year);
      const m = parseInt(month);
      const firstDay = `${y}-${pad2(m)}-01`;
      const lastDay = new Date(y, m, 0);
      const lastDayStr = `${y}-${pad2(m)}-${pad2(lastDay.getDate())}`;
      sql += ' AND vr.start_date <= ? AND vr.end_date >= ?';
      params.push(lastDayStr, firstDay);
    } else if (year) {
      sql += ' AND YEAR(vr.start_date) = ?';
      params.push(parseInt(year));
    }

    if (employee) {
      sql += ' AND vr.employee_id = ?';
      params.push(employee);
    }

    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      sql += ' AND vr.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY vr.start_date DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows.map(mapVacation));
  } catch (e) {
    console.error('GET /vacations:', e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/pending', authRequired, requireRole('admin', 'hr', 'manager'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      BASE_QUERY + " WHERE vr.status = 'pending' ORDER BY vr.created_at"
    );
    res.json(rows.map(mapVacation));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/balance/:employeeId', authRequired, async (req, res) => {
  try {
    const employeeId = parseInt(req.params.employeeId);

    if (!hasAnyRole(req, 'admin', 'hr', 'manager')) {
      const own = await getOwnEmployeeId(req.user.sub);
      if (own !== employeeId) {
        return res.status(403).json({ error: 'Можно смотреть только свой остаток' });
      }
    }

    const [rows] = await pool.query(
      `SELECT COALESCE(SUM(DATEDIFF(end_date, start_date) + 1), 0) AS used
         FROM vacation_requests
        WHERE employee_id = ?
          AND status = 'approved'
          AND YEAR(start_date) = YEAR(NOW())`,
      [employeeId]
    );

    const used = Number(rows[0].used) || 0;
    const total = 28;
    const remaining = Math.max(0, total - used);
    const currentYear = new Date().getFullYear();

    res.json({ total, used, remaining, currentYear });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    let { employee_id, start_date, end_date, type, comment } = req.body;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'Даты обязательны' });
    }
    if (!isValidIsoDate(start_date) || !isValidIsoDate(end_date)) {
      return res.status(400).json({ error: 'Некорректный формат даты' });
    }
    if (end_date < start_date) {
      return res.status(400).json({ error: 'Дата окончания не может быть раньше даты начала' });
    }

    if (!hasAnyRole(req, 'admin', 'hr', 'manager')) {
      employee_id = await getOwnEmployeeId(req.user.sub);
      if (!employee_id) {
        return res.status(400).json({ error: 'Учётка не привязана к сотруднику' });
      }
    }
    if (!employee_id) {
      return res.status(400).json({ error: 'employee_id обязателен' });
    }

    const [employees] = await pool.query(
      'SELECT id FROM employees WHERE id = ? AND fire_date IS NULL',
      [employee_id]
    );
    if (!employees.length) {
      return res.status(404).json({ error: 'Активный сотрудник не найден' });
    }

    const [overlaps] = await pool.query(
      `SELECT id FROM vacation_requests
        WHERE employee_id = ?
          AND status IN ('pending', 'approved')
          AND start_date <= ?
          AND end_date >= ?
        LIMIT 1`,
      [employee_id, end_date, start_date]
    );
    if (overlaps.length) {
      return res.status(409).json({ error: 'На выбранные даты уже есть заявка или утверждённый отпуск' });
    }

    const [result] = await pool.query(
      `INSERT INTO vacation_requests
       (employee_id, start_date, end_date, type, status, comment, created_at)
       VALUES (?, ?, ?, ?, 'pending', ?, NOW())`,
      [employee_id, start_date, end_date, type || 'Ежегодный отпуск', comment || null]
    );

    await logChanges(
      req.user.sub,
      'vacation_requests',
      result.insertId,
      null,
      { status: 'pending', start_date, end_date, type: type || 'Ежегодный отпуск' }
    );

    const [emps] = await pool.query(
      'SELECT last_name, first_name, middle_name, department_id FROM employees WHERE id = ?',
      [employee_id]
    );
    const emp = emps[0];
    const fio = `${emp.last_name} ${emp.first_name ? emp.first_name[0] + '.' : ''}${emp.middle_name ? emp.middle_name[0] + '.' : ''}`;
    const msg = `${fio} подал заявку на отпуск с ${fmtD(start_date)} по ${fmtD(end_date)}`;

    let notified = false;
    if (emp.department_id) {
      const [depts] = await pool.query(
        'SELECT head_id FROM departments WHERE id = ?',
        [emp.department_id]
      );
      if (depts.length && depts[0].head_id) {
        const headUserId = await getUserIdByEmployeeId(depts[0].head_id);
        if (headUserId) {
          await notify(headUserId, 'vacation_new', msg);
          notified = true;
        }
      }
    }

    if (!notified) {
      const [admins] = await pool.query(
        `SELECT DISTINCT ur.user_id
           FROM user_roles ur
           JOIN roles r ON r.id = ur.role_id
          WHERE r.name IN ('admin', 'hr')`
      );
      for (const u of admins) {
        await notify(u.user_id, 'vacation_new', msg);
      }
    }

    const [created] = await pool.query(BASE_QUERY + ' WHERE vr.id = ?', [result.insertId]);
    res.status(201).json(mapVacation(created[0]));
  } catch (e) {
    console.error('POST /vacations:', e);
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id/approve', authRequired, async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const ok = await checkApproveAccess(req, id);
    if (!ok) return res.status(403).json({ error: 'Нет прав на одобрение этой заявки' });

    const [oldRows] = await pool.query('SELECT * FROM vacation_requests WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Заявка не найдена' });
    const oldRow = oldRows[0];
    if (oldRow.status !== 'pending') {
      return res.status(409).json({ error: 'Решение по этой заявке уже принято' });
    }

    const approverEmployeeId = await getOwnEmployeeId(req.user.sub);

    await pool.query(
      `UPDATE vacation_requests SET status = 'approved', approved_by = ? WHERE id = ?`,
      [approverEmployeeId, id]
    );

    const [newRows] = await pool.query('SELECT * FROM vacation_requests WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'vacation_requests', id, oldRow, newRows[0]);

    const targetUserId = await getUserIdByEmployeeId(oldRow.employee_id);
    if (targetUserId) {
      await notify(
        targetUserId,
        'vacation_approved',
        `Ваша заявка на отпуск с ${fmtD(oldRow.start_date)} по ${fmtD(oldRow.end_date)} одобрена`
      );
    }

    const [updated] = await pool.query(BASE_QUERY + ' WHERE vr.id = ?', [id]);
    res.json(mapVacation(updated[0]));
  } catch (e) {
    console.error('PATCH /vacations/:id/approve:', e);
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id/reject', authRequired, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const reason = (req.body && req.body.reason) || '';

    if (reason.trim().length < 5) {
      return res.status(400).json({ error: 'Причина обязательна, минимум 5 символов' });
    }

    const ok = await checkApproveAccess(req, id);
    if (!ok) return res.status(403).json({ error: 'Нет прав на отклонение этой заявки' });

    const [oldRows] = await pool.query('SELECT * FROM vacation_requests WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Заявка не найдена' });
    const oldRow = oldRows[0];
    if (oldRow.status !== 'pending') {
      return res.status(409).json({ error: 'Решение по этой заявке уже принято' });
    }

    const approverEmployeeId = await getOwnEmployeeId(req.user.sub);

    await pool.query(
      `UPDATE vacation_requests
          SET status = 'rejected', approved_by = ?, comment = ?
        WHERE id = ?`,
      [approverEmployeeId, reason, id]
    );

    const [newRows] = await pool.query('SELECT * FROM vacation_requests WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'vacation_requests', id, oldRow, newRows[0]);

    const targetUserId = await getUserIdByEmployeeId(oldRow.employee_id);
    if (targetUserId) {
      await notify(targetUserId, 'vacation_rejected', `Ваша заявка отклонена: ${reason}`);
    }

    const [updated] = await pool.query(BASE_QUERY + ' WHERE vr.id = ?', [id]);
    res.json(mapVacation(updated[0]));
  } catch (e) {
    console.error('PATCH /vacations/:id/reject:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
