const router = require('express').Router();
const pool = require('../db');
const { authRequired } = require('../auth');


function hasAnyRole(req, ...roles) {
  const ur = (req.user && req.user.roles) || [];
  return roles.some(r => ur.includes(r));
}

async function getOwnEmployeeId(userId) {
  const [rows] = await pool.query('SELECT employee_id FROM users WHERE id = ?', [userId]);
  return rows.length ? rows[0].employee_id : null;
}

async function checkAccess(req) {
  if (hasAnyRole(req, 'admin', 'hr')) return true;
  if (req.query.table === 'employees' && req.query.record_id) {
    const recordId = parseInt(req.query.record_id);
    const own = await getOwnEmployeeId(req.user.sub);
    if (own && own === recordId) return true;
  }
  return false;
}

function formatDate(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  if (diffDays < 7) return `${diffDays} дн. назад`;
  return d.toLocaleDateString('ru-RU');
}

function resolveKind(r) {
  const fn = r.field_name;
  const nv = r.new_value;
  const ov = r.old_value;

  if (fn === 'check_in') return 'create';
  if (fn === 'check_out') return 'edit';
  if (fn === 'fire_date' && nv && nv !== '') return 'delete';
  if (fn === 'status' && nv === 'approved') return 'approve';
  if (fn === 'status' && nv === 'rejected') return 'delete';
  if (fn === 'deleted' && nv === '1') return 'delete';
  if ((!ov || ov === '') && (fn === 'name' || fn === 'title' || fn === 'last_name')) return 'create';
  return 'edit';
}

const FIELD_LABELS = {
  last_name: 'фамилия',
  first_name: 'имя',
  middle_name: 'отчество',
  birth_date: 'дата рождения',
  gender: 'пол',
  phone: 'телефон',
  email: 'email',
  inn: 'ИНН',
  snils: 'СНИЛС',
  hire_date: 'дата приёма',
  fire_date: 'дата увольнения',
  department_id: 'отдел',
  position_id: 'должность',
  photo: 'фото',
  name: 'название',
  title: 'название',
  description: 'описание',
  parent_id: 'родительский отдел',
  head_id: 'руководитель',
  is_active: 'статус активности',
  status: 'статус',
  start_date: 'дата начала',
  end_date: 'дата окончания',
  type: 'тип',
  comment: 'комментарий',
  approved_by: 'кем согласовано',
  check_in: 'приход',
  check_out: 'уход',
  note: 'примечание',
  is_late: 'опоздание',
  login: 'логин',
  roles: 'роли',
  password_reset: 'сброс пароля',
  benefit_id: 'льгота',
  employee_id: 'сотрудник',
  deleted: 'удаление',
  event: 'событие',
};

const TABLE_LABELS = {
  employees: 'сотрудники',
  departments: 'отделы',
  positions: 'должности',
  benefits: 'льготы',
  employee_benefits: 'льготы сотрудников',
  vacation_requests: 'заявки на отпуск',
  attendance: 'посещаемость',
  notifications: 'уведомления',
  users: 'пользователи',
  user_roles: 'роли пользователей',
};

function fieldLabel(fn) {
  return FIELD_LABELS[fn] || fn;
}
function tableLabel(tn) {
  return TABLE_LABELS[tn] || tn;
}

function fmtRuDate(d) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

function formatValue(fieldName, raw) {
  if (raw == null || raw === '') return '—';
  const s = String(raw);

  if (fieldName === 'is_active' || fieldName === 'is_late' || fieldName === 'deleted') {
    if (s === '1') return 'да';
    if (s === '0') return 'нет';
  }

  if (fieldName === 'gender') {
    if (s === 'M') return 'Мужской';
    if (s === 'F') return 'Женский';
  }

  if (fieldName === 'status') {
    if (s === 'approved') return 'одобрена';
    if (s === 'rejected') return 'отклонена';
    if (s === 'pending') return 'на согласовании';
  }

  if (/_date$|^birth_date$|^hire_date$|^fire_date$|^start_date$|^end_date$|^check_in$|^check_out$/.test(fieldName)) {
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      if (fieldName === 'check_in' || fieldName === 'check_out') {
        return `${fmtRuDate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      return fmtRuDate(d);
    }
  }

  return s;
}

function esc(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildText(r, kind) {
  const fn = r.field_name;
  const tn = r.table_name;
  const fl = fieldLabel(fn);
  const ov = formatValue(fn, r.old_value);
  const nv = formatValue(fn, r.new_value);

  if (tn === 'employees') {
    const name = r.target_emp_name || `#${r.record_id}`;
    if (fn === 'fire_date' && kind === 'delete') {
      return `Уволен сотрудник <b>${esc(name)}</b>`;
    }
    if (kind === 'create') {
      return `Создан сотрудник <b>${esc(name)}</b>`;
    }
    return `Изменена <b>${esc(fl)}</b> у сотрудника <b>${esc(name)}</b>: ${esc(ov)} → ${esc(nv)}`;
  }

  if (tn === 'departments') {
    const name = r.dep_name || `#${r.record_id}`;
    if (kind === 'delete') return `Удалён отдел <b>${esc(name)}</b>`;
    if (kind === 'create') return `Создан отдел <b>${esc(name)}</b>`;
    return `Изменено поле <b>${esc(fl)}</b> у отдела <b>${esc(name)}</b>: ${esc(ov)} → ${esc(nv)}`;
  }

  if (tn === 'vacation_requests') {
    const name = r.vr_emp_name || `#${r.record_id}`;
    if (fn === 'status') {
      if (r.new_value === 'approved') return `Одобрена заявка на отпуск сотрудника <b>${esc(name)}</b>`;
      if (r.new_value === 'rejected') return `Отклонена заявка на отпуск сотрудника <b>${esc(name)}</b>`;
      if (r.new_value === 'pending') return `Создана заявка на отпуск сотрудника <b>${esc(name)}</b>`;
    }
    if (kind === 'create') return `Создана заявка на отпуск сотрудника <b>${esc(name)}</b>`;
    return `Изменено поле <b>${esc(fl)}</b> в заявке сотрудника <b>${esc(name)}</b>`;
  }

  if (tn === 'attendance') {
    const name = r.att_emp_name || `#${r.record_id}`;
    if (fn === 'check_in') {
      const d = r.new_value ? new Date(r.new_value) : null;
      const t = d && !isNaN(d.getTime())
        ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        : '';
      return `<b>${esc(name)}</b> отметил приход${t ? ' в <b>' + esc(t) + '</b>' : ''}`;
    }
    if (fn === 'check_out') {
      const d = r.new_value ? new Date(r.new_value) : null;
      const t = d && !isNaN(d.getTime())
        ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        : '';
      return `<b>${esc(name)}</b> отметил уход${t ? ' в <b>' + esc(t) + '</b>' : ''}`;
    }
    return `Корректировка посещения сотрудника <b>${esc(name)}</b>`;
  }

  if (tn === 'positions') {
    if (kind === 'create') return `Создана должность`;
    if (kind === 'delete') return `Удалена должность`;
    return `Изменено поле <b>${esc(fl)}</b> у должности (#${r.record_id}): ${esc(ov)} → ${esc(nv)}`;
  }

  if (tn === 'benefits') {
    if (kind === 'create') return `Создана льгота`;
    if (kind === 'delete') return `Удалена льгота`;
    return `Изменено поле <b>${esc(fl)}</b> у льготы (#${r.record_id}): ${esc(ov)} → ${esc(nv)}`;
  }

  if (tn === 'employee_benefits') {
    if (kind === 'delete') return `Отозвана льгота у сотрудника`;
    if (kind === 'create') return `Назначена льгота сотруднику`;
    return `Изменена привязка льготы (#${r.record_id})`;
  }

  if (tn === 'users') {
    const userLabel = r.target_user_login ? `«${r.target_user_login}»` : `#${r.record_id}`;
    if (fn === 'is_active') {
      if (r.new_value === '1' || r.new_value === 1) return `Активирован пользователь ${esc(userLabel)}`;
      if (r.new_value === '0' || r.new_value === 0) return `Деактивирован пользователь ${esc(userLabel)}`;
    }
    if (fn === 'roles') {
      return `Изменены роли пользователя ${esc(userLabel)}: ${esc(ov)} → ${esc(nv)}`;
    }
    if (fn === 'password_reset') {
      return `Сброшен пароль пользователя ${esc(userLabel)}`;
    }
    return `Изменено поле <b>${esc(fl)}</b> у пользователя ${esc(userLabel)}: ${esc(ov)} → ${esc(nv)}`;
  }

  return `Изменено поле <b>${esc(fl)}</b> в разделе <b>${esc(tableLabel(tn))}</b> (#${r.record_id}): ${esc(ov)} → ${esc(nv)}`;
}

router.get('/', authRequired, async (req, res) => {
  try {
    if (!(await checkAccess(req))) {
      return res.status(403).json({ error: 'Нет прав' });
    }

    let { kind, search, table, record_id, user, from, to } = req.query;
    let limit = parseInt(req.query.limit) || 200;
    if (limit > 1000) limit = 1000;
    if (limit < 1) limit = 1;

    let sql = `
      SELECT
        cl.id,
        cl.changed_at,
        cl.table_name,
        cl.record_id,
        cl.field_name,
        cl.old_value,
        cl.new_value,
        cl.user_id,
        CONCAT(actor_emp.last_name, ' ',
               LEFT(actor_emp.first_name, 1), '.',
               IF(actor_emp.middle_name IS NOT NULL,
                  CONCAT(' ', LEFT(actor_emp.middle_name, 1), '.'),
                  ''))                                       AS actor_emp_name,
        actor_user.login                                     AS actor_login,
        CONCAT(target_emp.last_name, ' ', target_emp.first_name) AS target_emp_name,
        target_user.login                                    AS target_user_login,
        dep.name                                             AS dep_name,
        CONCAT(vr_emp.last_name, ' ', vr_emp.first_name)     AS vr_emp_name,
        CONCAT(att_emp.last_name, ' ', att_emp.first_name)   AS att_emp_name
      FROM change_logs cl
      LEFT JOIN users     actor_user ON cl.user_id = actor_user.id
      LEFT JOIN employees actor_emp  ON actor_user.employee_id = actor_emp.id
      LEFT JOIN employees target_emp ON cl.table_name = 'employees' AND cl.record_id = target_emp.id
      LEFT JOIN users     target_user ON cl.table_name = 'users' AND cl.record_id = target_user.id
      LEFT JOIN departments dep      ON cl.table_name = 'departments' AND cl.record_id = dep.id
      LEFT JOIN vacation_requests vr ON cl.table_name = 'vacation_requests' AND cl.record_id = vr.id
      LEFT JOIN employees vr_emp     ON vr.employee_id = vr_emp.id
      LEFT JOIN attendance att       ON cl.table_name = 'attendance' AND cl.record_id = att.id
      LEFT JOIN employees att_emp    ON att.employee_id = att_emp.id
      WHERE 1=1
    `;
    const params = [];

    if (table) {
      sql += ' AND cl.table_name = ?';
      params.push(table);

      if (record_id) {
        sql += ' AND cl.record_id = ?';
        params.push(parseInt(record_id));
      }
    } else if (record_id) {
      return res.status(400).json({ error: 'record_id требует table' });
    }

    if (user) {
      sql += ' AND cl.user_id = ?';
      params.push(parseInt(user));
    }

    if (from) {
      sql += ' AND cl.changed_at >= ?';
      params.push(from);
    }
    if (to) {
      sql += ' AND cl.changed_at <= ?';
      params.push(to + ' 23:59:59');
    }

    if (search) {
      sql += ` AND (cl.new_value LIKE ? OR cl.old_value LIKE ? OR cl.field_name LIKE ?
                    OR actor_emp.last_name LIKE ? OR actor_user.login LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }

    sql += ' ORDER BY cl.changed_at DESC LIMIT ?';
    params.push(limit);

    const [rows] = await pool.query(sql, params);

    let mapped = rows.map(r => {
      const k = resolveKind(r);
      const text = buildText(r, k);
      const actor = r.actor_emp_name && r.actor_emp_name.trim() !== '.'
        ? r.actor_emp_name
        : (r.actor_login || 'Система');
      return {
        id: r.id,
        date: formatDate(r.changed_at),
        time: new Date(r.changed_at).toTimeString().slice(0, 5),
        kind: k,
        text,
        meta: r.new_value || r.old_value || '—',
        actor,
        tableName: r.table_name,
        recordId: r.record_id,
        fieldName: r.field_name,
        oldValue: r.old_value,
        newValue: r.new_value,
      };
    });

    if (kind && kind !== 'all') {
      mapped = mapped.filter(e => e.kind === kind);
    }

    res.json(mapped);
  } catch (e) {
    console.error('GET /changelog:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
