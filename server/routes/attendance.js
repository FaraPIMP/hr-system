const router = require('express').Router();
const ExcelJS = require('exceljs');
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');

async function fetchAttendanceForDate(date) {
  const [rows] = await pool.query(`
    SELECT
      e.id AS employee_id,
      e.last_name,
      e.first_name,
      e.middle_name,
      e.department_id,
      d.name AS dept_name,
      p.title AS position_title,
      a.id AS attendance_id,
      a.check_in,
      a.check_out,
      a.is_late,
      a.note
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN positions p ON e.position_id = p.id
    LEFT JOIN attendance a ON a.employee_id = e.id AND DATE(a.check_in) = ?
    WHERE e.fire_date IS NULL
    ORDER BY e.last_name, e.first_name
  `, [date]);

  return rows.map(r => {
    let status = 'off';
    if (r.attendance_id) {
      status = r.check_out ? 'away' : 'online';
    }
    const checkInDt = r.check_in ? new Date(r.check_in) : null;
    const checkOutDt = r.check_out ? new Date(r.check_out) : null;

    let hoursWorked = null;
    if (checkInDt && checkOutDt) {
      const diff = (checkOutDt - checkInDt) / 1000 / 60;
      hoursWorked = { h: Math.floor(diff / 60), m: Math.round(diff % 60) };
    }

    return {
      employeeId: r.employee_id,
      name: `${r.last_name} ${r.first_name}${r.middle_name ? ' ' + r.middle_name : ''}`,
      role: r.position_title || '',
      dept: r.department_id,
      deptName: r.dept_name || '',
      attendanceId: r.attendance_id,
      checkIn: checkInDt ? checkInDt.toTimeString().slice(0, 5) : null,
      checkOut: checkOutDt ? checkOutDt.toTimeString().slice(0, 5) : null,
      isLate: !!r.is_late,
      note: r.note,
      hoursWorked,
      status,
    };
  });
}

const STATUS_LABELS = {
  online: 'На месте',
  away: 'Ушёл',
  off: 'Не отметился',
};

function fmtRuDate(isoDate) {
  const d = new Date(isoDate);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

router.get('/', authRequired, async (req, res) => {
  try {
    const targetDate = req.query.date || new Date().toISOString().slice(0, 10);
    const data = await fetchAttendanceForDate(targetDate);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/export', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const targetDate = req.query.date || new Date().toISOString().slice(0, 10);
    const data = await fetchAttendanceForDate(targetDate);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'HR Контроль';
    workbook.created = new Date();
    const sheet = workbook.addWorksheet('Посещаемость');

    sheet.mergeCells('A1:G1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = `Отчёт по посещаемости за ${fmtRuDate(targetDate)}`;
    titleCell.font = { size: 14, bold: true };
    titleCell.alignment = { vertical: 'middle' };
    sheet.getRow(1).height = 22;

    sheet.addRow([]);
    const headerRow = sheet.addRow([
      'ФИО', 'Должность', 'Отдел', 'Приход', 'Уход',
      'Часов отработано', 'Опоздание', 'Статус',
    ]);
    headerRow.font = { bold: true };

    sheet.columns = [
      { width: 32 }, // ФИО
      { width: 22 }, // Должность
      { width: 22 }, // Отдел
      { width: 12 }, // Приход
      { width: 12 }, // Уход
      { width: 18 }, // Часов отработано
      { width: 14 }, // Опоздание
      { width: 16 }, // Статус
    ];

    for (const r of data) {
      sheet.addRow([
        r.name,
        r.role || '—',
        r.deptName || '—',
        r.checkIn || '—',
        r.checkOut || '—',
        r.hoursWorked ? `${r.hoursWorked.h}ч ${r.hoursWorked.m}м` : '—',
        r.isLate ? 'да' : 'нет',
        STATUS_LABELS[r.status] || r.status,
      ]);
    }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="attendance_${targetDate}.xlsx"`
    );
    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    console.error('GET /attendance/export:', e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/stats', authRequired, async (req, res) => {
  try {
    const [week] = await pool.query(`
      SELECT
        MIN(DAYNAME(a.check_in)) AS day_name,
        MIN(DAYOFWEEK(a.check_in)) AS day_num,
        DATE(a.check_in) AS day,
        COUNT(DISTINCT a.employee_id) AS present,
        SUM(a.is_late) AS late
      FROM attendance a
      WHERE a.check_in >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(a.check_in)
      ORDER BY day
    `);

    const [today] = await pool.query(`
      SELECT
        COUNT(DISTINCT e.id) AS total,
        SUM(a.employee_id IS NOT NULL AND a.check_out IS NULL) AS online,
        SUM(a.employee_id IS NOT NULL AND a.check_out IS NOT NULL) AS away,
        SUM(a.employee_id IS NULL) AS off_count,
        SUM(a.is_late) AS late_count
      FROM employees e
      LEFT JOIN attendance a ON a.employee_id = e.id AND DATE(a.check_in) = CURDATE()
      WHERE e.fire_date IS NULL
    `);

    res.json({ week, today: today[0] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/checkin', authRequired, async (req, res) => {
  try {
    const { employee_id, is_late, note } = req.body || {};
    const employeeId = parseInt(employee_id);
    if (!employeeId) {
      return res.status(400).json({ error: 'employee_id обязателен' });
    }

    const [employees] = await pool.query(
      'SELECT id FROM employees WHERE id = ? AND fire_date IS NULL',
      [employeeId]
    );
    if (!employees.length) {
      return res.status(404).json({ error: 'Активный сотрудник не найден' });
    }

    const [existing] = await pool.query(
      `SELECT id, check_out FROM attendance
        WHERE employee_id = ? AND DATE(check_in) = CURDATE()
        ORDER BY id DESC LIMIT 1`,
      [employeeId]
    );
    if (existing.length) {
      return res.status(409).json({
        error: existing[0].check_out
          ? 'Сотрудник уже отмечался сегодня'
          : 'Приход сотрудника уже отмечен',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO attendance (employee_id, check_in, is_late, note) VALUES (?, NOW(), ?, ?)`,
      [employeeId, is_late ? 1 : 0, note || null]
    );

    await pool.query(
      `INSERT INTO change_logs (user_id, changed_at, table_name, record_id, field_name, old_value, new_value)
       VALUES (?, NOW(), 'attendance', ?, 'check_in', NULL, ?)`,
      [req.user.sub, result.insertId, new Date().toISOString()]
    );

    res.json({ id: result.insertId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/checkout', authRequired, async (req, res) => {
  try {
    const attendanceId = parseInt(req.body && req.body.attendance_id);
    if (!attendanceId) {
      return res.status(400).json({ error: 'attendance_id обязателен' });
    }

    const [result] = await pool.query(
      `UPDATE attendance SET check_out = NOW() WHERE id = ? AND check_out IS NULL`,
      [attendanceId]
    );
    if (!result.affectedRows) {
      const [rows] = await pool.query('SELECT id FROM attendance WHERE id = ?', [attendanceId]);
      return res.status(rows.length ? 409 : 404).json({
        error: rows.length ? 'Уход уже был отмечен' : 'Запись посещения не найдена',
      });
    }

    await pool.query(
      `INSERT INTO change_logs (user_id, changed_at, table_name, record_id, field_name, old_value, new_value)
       VALUES (?, NOW(), 'attendance', ?, 'check_out', NULL, ?)`,
      [req.user.sub, attendanceId, new Date().toISOString()]
    );

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
