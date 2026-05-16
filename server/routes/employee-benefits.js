const router = require('express').Router();
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');
const { logChanges } = require('../changeLogger');
const { notify } = require('../notify');


async function canSeeEmployeeBenefits(req, employeeId) {
  const roles = (req.user && req.user.roles) || [];
  if (roles.some(r => ['admin', 'hr', 'manager'].includes(r))) return true;
  const [u] = await pool.query('SELECT employee_id FROM users WHERE id = ?', [req.user.sub]);
  return u.length && u[0].employee_id === employeeId;
}

function mapEmployeeBenefit(r) {
  const today = new Date(new Date().toISOString().slice(0, 10));
  const end = r.end_date ? new Date(r.end_date) : null;
  const isActive = !end || end >= today;
  return {
    id: r.id,
    employeeId: r.employee_id,
    benefitId: r.benefit_id,
    benefitName: r.name,
    benefitDescription: r.description,
    startDate: r.start_date,
    endDate: r.end_date,
    isActive,
  };
}

router.get('/employees/:id/benefits', authRequired, async (req, res) => {
  try {
    const employeeId = parseInt(req.params.id);
    if (!(await canSeeEmployeeBenefits(req, employeeId))) {
      return res.status(403).json({ error: 'Нет прав' });
    }
    const [rows] = await pool.query(
      `SELECT eb.id, eb.employee_id, eb.benefit_id, eb.start_date, eb.end_date,
              b.name, b.description
         FROM employee_benefits eb
         JOIN benefits b ON b.id = eb.benefit_id
        WHERE eb.employee_id = ?
        ORDER BY (eb.end_date IS NOT NULL AND eb.end_date < CURDATE()) ASC,
                 eb.start_date DESC`,
      [employeeId]
    );
    res.json(rows.map(mapEmployeeBenefit));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/employees/:id/benefits', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const employeeId = parseInt(req.params.id);
    const { benefit_id, start_date, end_date } = req.body || {};

    if (!benefit_id) return res.status(400).json({ error: 'benefit_id обязателен' });
    if (!start_date) return res.status(400).json({ error: 'start_date обязателен' });

    const [empRows] = await pool.query(
      'SELECT id, last_name, first_name FROM employees WHERE id = ?',
      [employeeId]
    );
    if (!empRows.length) return res.status(404).json({ error: 'Сотрудник не найден' });

    const [benRows] = await pool.query('SELECT id, name FROM benefits WHERE id = ?', [benefit_id]);
    if (!benRows.length) return res.status(404).json({ error: 'Льгота не найдена' });

    const [activeRows] = await pool.query(
      `SELECT id FROM employee_benefits
        WHERE employee_id = ? AND benefit_id = ?
          AND (end_date IS NULL OR end_date >= CURDATE())
        LIMIT 1`,
      [employeeId, benefit_id]
    );
    if (activeRows.length) {
      return res.status(409).json({ error: 'Льгота уже назначена' });
    }

    const [result] = await pool.query(
      `INSERT INTO employee_benefits (employee_id, benefit_id, start_date, end_date)
       VALUES (?, ?, ?, ?)`,
      [employeeId, benefit_id, start_date, end_date || null]
    );

    await logChanges(req.user.sub, 'employee_benefits', result.insertId, null,
      { employee_id: employeeId, benefit_id, start_date, end_date: end_date || null });

    const [u] = await pool.query(
      'SELECT id FROM users WHERE employee_id = ? AND is_active = 1 LIMIT 1',
      [employeeId]
    );
    if (u.length) {
      await notify(u[0].id, 'benefit_assigned', `Вам назначена льгота: ${benRows[0].name}`);
    }

    res.status(201).json({ id: result.insertId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/employee-benefits/:id', authRequired, requireRole('admin', 'hr'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [oldRows] = await pool.query('SELECT * FROM employee_benefits WHERE id = ?', [id]);
    if (!oldRows.length) return res.status(404).json({ error: 'Привязка не найдена' });

    await pool.query('DELETE FROM employee_benefits WHERE id = ?', [id]);
    await logChanges(req.user.sub, 'employee_benefits', id, oldRows[0], { deleted: 1 });

    res.status(204).end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
