const router = require('express').Router();
const ExcelJS = require('exceljs');
const db = require('../db');
const { authRequired, requireRole } = require('../auth');

function scheduleJoins(employeeAlias, deptAlias = 'ds', globalAlias = 'gs') {
  return `
    LEFT JOIN work_schedules ${deptAlias} ON ${deptAlias}.id = (
      SELECT ws.id
        FROM work_schedules ws
       WHERE ws.department_id = ${employeeAlias}.department_id
       ORDER BY ws.id DESC
       LIMIT 1
    )
    LEFT JOIN work_schedules ${globalAlias} ON ${globalAlias}.id = (
      SELECT ws.id
        FROM work_schedules ws
       WHERE ws.department_id IS NULL
       ORDER BY ws.id DESC
       LIMIT 1
    )
  `;
}

function scheduleStart(deptAlias = 'ds', globalAlias = 'gs') {
  return `COALESCE(${deptAlias}.start_time, ${globalAlias}.start_time, '09:00:00')`;
}

async function buildStatistics(userId) {
  const [totals] = await db.query(`
    SELECT COUNT(*) AS total FROM employees WHERE fire_date IS NULL
  `);

  const [depts] = await db.query(`
    SELECT d.id, d.name, COUNT(e.id) AS count
    FROM departments d
    LEFT JOIN employees e ON e.department_id = d.id AND e.fire_date IS NULL
    WHERE d.is_active = 1
    GROUP BY d.id
    ORDER BY count DESC
  `);

  const [vacApproved] = await db.query(`
    SELECT COALESCE(SUM(GREATEST(DATEDIFF(end_date, start_date) + 1, 0)), 0) AS total_days
    FROM vacation_requests
    WHERE status = 'approved'
      AND YEAR(start_date) = YEAR(CURDATE())
  `);
  const [vacPending] = await db.query(`
    SELECT COUNT(*) AS pending_count
    FROM vacation_requests
    WHERE status = 'pending'
  `);

  const [lateStats] = await db.query(`
    SELECT AVG(TIME_TO_SEC(TIMEDIFF(TIME(a.check_in), ${scheduleStart()})) / 60) AS avg_late_minutes
    FROM attendance a
    JOIN employees e ON e.id = a.employee_id
    ${scheduleJoins('e')}
    WHERE TIME(a.check_in) > ${scheduleStart()}
      AND a.check_in >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
  `);

  const [weeklyTrend] = await db.query(`
    SELECT
      DATE_SUB(MIN(a.check_in), INTERVAL WEEKDAY(MIN(a.check_in)) DAY) AS week_start,
      COUNT(DISTINCT a.employee_id) AS present_employees,
      ROUND(COUNT(DISTINCT a.employee_id) / (SELECT COUNT(*) FROM employees WHERE fire_date IS NULL) * 100) AS present_pct
    FROM attendance a
    WHERE a.check_in >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)
    GROUP BY YEARWEEK(a.check_in, 1)
    ORDER BY YEARWEEK(a.check_in, 1)
    LIMIT 12
  `);

  const [attRows] = await db.query(`
    SELECT check_in, check_out
    FROM attendance
    WHERE check_in >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
  `);
  const bucket = {};
  for (const r of attRows) {
    const ci = new Date(r.check_in);
    const co = r.check_out
      ? new Date(r.check_out)
      : new Date(ci.getTime() + 8 * 3600 * 1000);
    const dow = (ci.getDay() + 6) % 7;
    const startH = ci.getHours();
    const endH = Math.max(startH, Math.min(23, co.getHours()));
    for (let h = startH; h <= endH; h++) {
      const key = dow + '_' + h;
      bucket[key] = (bucket[key] || 0) + 1;
    }
  }
  const activityByHour = Object.entries(bucket).map(([k, cnt]) => {
    const [dow, hour] = k.split('_').map(Number);
    return { dow, hour, cnt };
  });

  const [leaders] = await db.query(`
    SELECT
      e.id,
      e.last_name,
      e.first_name,
      e.middle_name,
      MIN(p.title) AS position_title,
      e.department_id,
      ROUND(
        COUNT(a.id) / GREATEST(DATEDIFF(CURDATE(), DATE_SUB(CURDATE(), INTERVAL 30 DAY)), 1) * 100
      , 1) AS attendance_score
    FROM employees e
    LEFT JOIN positions p ON e.position_id = p.id
    LEFT JOIN attendance a ON a.employee_id = e.id
      AND a.check_in >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    WHERE e.fire_date IS NULL
    GROUP BY e.id
    ORDER BY attendance_score DESC
    LIMIT 7
  `);

  const totalEmp = totals[0].total;

  const [birthdays] = await db.query(`
    SELECT e.id, e.last_name, e.first_name, e.middle_name, e.birth_date,
           p.title AS position_title, d.name AS dept_name,
           YEAR(CURDATE()) - YEAR(e.birth_date) AS age
    FROM employees e
    LEFT JOIN positions p ON p.id = e.position_id
    LEFT JOIN departments d ON d.id = e.department_id
    WHERE e.fire_date IS NULL
      AND MONTH(e.birth_date) = MONTH(CURDATE())
      AND DAY(e.birth_date) = DAY(CURDATE())
  `);

  const [hired] = await db.query(`
    SELECT e.id, e.last_name, e.first_name, e.middle_name, e.hire_date,
           p.title AS position_title, d.name AS dept_name
    FROM employees e
    LEFT JOIN positions p ON p.id = e.position_id
    LEFT JOIN departments d ON d.id = e.department_id
    WHERE e.fire_date IS NULL
      AND e.hire_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    ORDER BY e.hire_date DESC
    LIMIT 3
  `);

  const [unread] = await db.query(
    `SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0`,
    [userId]
  );

  const fio = (r) => `${r.last_name} ${r.first_name}${r.middle_name ? ' ' + r.middle_name : ''}`;

  const deptNameById = {};
  for (const d of depts) deptNameById[d.id] = d.name;

  return {
    totalEmployees: totalEmp,
    departments: depts,
    vacDays: Number(vacApproved[0].total_days) || 0,
    vacPending: Number(vacPending[0].pending_count) || 0,
    avgLateMinutes: Math.round(lateStats[0] && lateStats[0].avg_late_minutes ? lateStats[0].avg_late_minutes : 0),
    weeklyTrend: weeklyTrend.map(w => {
      const d = new Date(w.week_start);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      return {
        w: `${dd}.${mm}`,
        present: w.present_pct,
        absent: 100 - w.present_pct,
        presentEmployees: w.present_employees,
      };
    }),
    activityByHour,
    leaders: leaders.map(e => ({
      id: e.id,
      name: fio(e),
      role: e.position_title || '',
      dept: e.department_id,
      deptName: deptNameById[e.department_id] || '',
      score: e.attendance_score || 0,
    })),
    birthdaysToday: birthdays.map(e => ({
      id: e.id,
      name: fio(e),
      role: e.position_title || '',
      dept: e.dept_name || '',
      age: e.age,
    })),
    hiredRecent: hired.map(e => ({
      id: e.id,
      name: fio(e),
      role: e.position_title || '',
      dept: e.dept_name || '',
      hireDate: e.hire_date,
    })),
    unreadNotifs: unread[0].cnt || 0,
  };
}

router.get('/', authRequired, async (req, res) => {
  try {
    const stats = await buildStatistics(req.user.sub);
    res.json(stats);
  } catch (e) {
    console.error('GET /statistics:', e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/export', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const s = await buildStatistics(req.user.sub);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'HR Контроль';
    workbook.created = new Date();

    const summary = workbook.addWorksheet('Сводка');
    summary.columns = [{ width: 42 }, { width: 30 }];
    const sHead = summary.addRow(['Показатель', 'Значение']);
    sHead.font = { bold: true };
    summary.addRow(['Всего активных сотрудников', s.totalEmployees]);
    summary.addRow(['Использовано отпускных дней в этом году', s.vacDays]);
    summary.addRow(['Заявок на согласовании', s.vacPending]);
    summary.addRow(['Средние опоздания (минуты)', s.avgLateMinutes]);
    summary.addRow(['Дата формирования отчёта', new Date().toLocaleString('ru-RU')]);

    const deptSheet = workbook.addWorksheet('Сотрудники по отделам');
    deptSheet.columns = [{ width: 36 }, { width: 22 }];
    const dHead = deptSheet.addRow(['Отдел', 'Количество сотрудников']);
    dHead.font = { bold: true };
    for (const d of s.departments) {
      deptSheet.addRow([d.name, d.count]);
    }

    const leadSheet = workbook.addWorksheet('Лидеры посещаемости');
    leadSheet.columns = [{ width: 8 }, { width: 32 }, { width: 24 }, { width: 18 }];
    const lHead = leadSheet.addRow(['Место', 'ФИО', 'Должность', 'Посещаемость (%)']);
    lHead.font = { bold: true };
    s.leaders.forEach((e, i) => {
      leadSheet.addRow([i + 1, e.name, e.role || '—', Number(e.score)]);
    });

    const trendSheet = workbook.addWorksheet('Динамика посещаемости');
    trendSheet.columns = [{ width: 16 }, { width: 20 }];
    const tHead = trendSheet.addRow(['Неделя', 'Присутствие (%)']);
    tHead.font = { bold: true };
    for (const t of s.weeklyTrend) {
      trendSheet.addRow([t.w, t.present]);
    }

    const today = new Date().toISOString().slice(0, 10);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="statistics_${today}.xlsx"`
    );
    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    console.error('GET /statistics/export:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
