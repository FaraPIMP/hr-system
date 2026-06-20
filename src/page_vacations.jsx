function PageVacations() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [vacations, setVacations] = useState([]);
  const [pending, setPending] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [loading, setLoading] = useState(true);

  const MONTHS_RU = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get(`vacations?year=${year}&month=${month}`),
      api.get('vacations/pending'),
      api.get('employees'),
    ]).then(([vacs, pend, emps]) => {
      setVacations(vacs);
      setPending(pend);
      setEmployees(emps);
    }).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [year, month]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const isWeekend = (day) => {
    const dow = new Date(year, month - 1, day).getDay();
    return dow === 0 || dow === 6;
  };

  const today = now.getFullYear() === year && now.getMonth() + 1 === month ? now.getDate() : -1;

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const approve = (id) => {
    api.patch('vacations/' + id + '/approve').then(load).catch(err => alert(err.error || 'Ошибка'));
  };

  const vacByEmp = {};
  vacations.forEach(v => {
    if (!vacByEmp[v.employeeId]) vacByEmp[v.employeeId] = [];
    vacByEmp[v.employeeId].push(v);
  });

  const displayEmps = employees;

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="card-title">Календарь отпусков</div>
        <div className="spacer" />
        <button className="icon-btn" onClick={prevMonth}><Ic.chevron_left /></button>
        <div style={{ padding: '0 12px', fontWeight: 600, fontSize: 14, minWidth: 120, textAlign: 'center' }}>
          {MONTHS_RU[month - 1]} {year}
        </div>
        <button className="icon-btn" onClick={nextMonth}><Ic.chevron_right /></button>
        <button className="btn primary" onClick={() => setShowAdd(true)}><Ic.plus /> Новый отпуск</button>
      </div>

      {loading ? <Spinner /> : (
        <div className="vac-grid">
          <div className="card vac-calendar">
            <div className="vac-calendar-scroll">
              <div
                className="cal-grid"
                style={{
                  '--calendar-days': daysInMonth,
                  '--calendar-min-width': `${160 + daysInMonth * 18}px`,
                }}
              >
              <div className="cal-header-cell" style={{ textAlign: 'left', paddingLeft: 10 }}>Сотрудник</div>
              {days.map(d => (
                <div key={d} className={'cal-header-cell ' + (isWeekend(d) ? 'weekend' : '')}>{d}</div>
              ))}

              {displayEmps.map(emp => {
                const entries = vacByEmp[emp.id] || [];
                return (
                  <React.Fragment key={emp.id}>
                    <div className="cal-emp-cell">
                      <div className="emp-avatar" style={{ background: avatarColor(emp.id) }}>{initials(emp.name)}</div>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {emp.name.split(' ').slice(0, 2).join(' ')}
                      </span>
                    </div>
                    {days.map(d => {
                      let cls = '';
                      if (isWeekend(d)) cls += ' weekend';
                      const cell = new Date(year, month - 1, d);
                      const hit = entries.find(e => {
                        const s = new Date(e.startDate);
                        const en = new Date(e.endDate);
                        s.setHours(0, 0, 0, 0);
                        en.setHours(0, 0, 0, 0);
                        return cell >= s && cell <= en;
                      });
                      if (hit) {
                        cls += ' vac';
                        if (hit.status === 'pending') cls += ' pending';
                        const startD = new Date(hit.startDate); startD.setHours(0, 0, 0, 0);
                        const endD = new Date(hit.endDate); endD.setHours(0, 0, 0, 0);
                        if (cell.getTime() === startD.getTime() || d === 1) cls += ' start';
                        if (cell.getTime() === endD.getTime() || d === daysInMonth) cls += ' end';
                      }
                      if (d === today) cls += ' today';
                      return <div key={d} className={'cal-day-cell' + cls} title={hit ? `${hit.type} (${hit.status})` : ''} />;
                    })}
                  </React.Fragment>
                );
              })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 20, marginTop: 20, fontSize: 11.5, color: 'var(--text-dim)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 10, background: 'var(--accent)', borderRadius: 3 }} />
                Утверждён
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 10, background: 'color-mix(in oklab, var(--accent) 40%, transparent)', border: '1px dashed var(--accent)', borderRadius: 3 }} />
                На согласовании
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 10, background: 'var(--surface-2)', borderRadius: 3, boxShadow: 'inset 0 0 0 1.5px var(--text)' }} />
                Сегодня
              </span>
            </div>
          </div>

          <div className="card vac-pending-panel">
            <div className="card-head">
              <div className="card-title">На согласовании</div>
              <span className="tag warn">{pending.length}</span>
            </div>
            <div className="vac-pending-list">
              {pending.map(r => (
                <div className="pending-card" key={r.id}>
                  <div className="pending-head">
                    <div className="emp-avatar" style={{ background: avatarColor(r.employeeId) }}>{initials(r.employeeName)}</div>
                    <div style={{ flex: 1 }}>
                      <div className="pending-name">{r.employeeName}</div>
                      <div className="pending-dates">{fmtDate(r.startDate)} – {fmtDate(r.endDate)} · {r.days} дн.</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>Причина: {r.reason || r.type || '—'}</div>
                  <div className="pending-actions">
                    <button className="btn success" onClick={() => approve(r.id)}><Ic.check /> Согласовать</button>
                    <button className="btn" onClick={() => setRejectTarget(r)}><Ic.close /> Отклонить</button>
                  </div>
                </div>
              ))}
              {pending.length === 0 && (
                <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
                  Нет заявок на согласование
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <AddVacationModal
          employees={employees}
          onClose={() => setShowAdd(false)}
          onSave={() => { setShowAdd(false); load(); }}
        />
      )}

      {rejectTarget && (
        <RejectModal
          vacation={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onSuccess={() => { setRejectTarget(null); load(); }}
        />
      )}
    </div>
  );
}

function RejectModal({ vacation, onClose, onSuccess }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const valid = reason.trim().length >= 5;

  const submit = () => {
    if (!valid || saving) return;
    setError('');
    setSaving(true);
    api.patch(`vacations/${vacation.id}/reject`, { reason: reason.trim() }).then(
      () => onSuccess(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 440 }}>
        <div className="modal-head">
          <div className="modal-title">Отклонить заявку</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>
        <div style={{ fontSize: 13, marginBottom: 12, color: 'var(--text-dim)' }}>
          {vacation.employeeName}, {fmtDate(vacation.startDate)} – {fmtDate(vacation.endDate)}
        </div>
        <div className="field">
          <label>Причина отказа *</label>
          <textarea
            autoFocus
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Опишите причину (минимум 5 символов)"
            style={{ minHeight: 100 }}
          />
          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>
            {reason.trim().length} / минимум 5 символов
          </div>
        </div>
        {error && <div className="wizard-error">{error}</div>}
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <div style={{ flex: 1 }} />
          <button className="btn primary" disabled={!valid || saving} onClick={submit}>
            {saving ? 'Отклонение…' : 'Отклонить заявку'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AddVacationModal({ employees, lockedEmployeeId, onClose, onSave }) {
  const [f, setF] = useState({
    employee_id: lockedEmployeeId || '',
    start_date: '',
    end_date: '',
    type: 'Ежегодный отпуск',
    comment: '',
  });
  const [balance, setBalance] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const id = lockedEmployeeId || f.employee_id;
    if (!id) { setBalance(null); return; }
    api.get(`vacations/balance/${id}`).then(setBalance).catch(() => setBalance(null));
  }, [lockedEmployeeId, f.employee_id]);

  const requestedDays = (f.start_date && f.end_date && new Date(f.end_date) >= new Date(f.start_date))
    ? Math.floor((new Date(f.end_date) - new Date(f.start_date)) / 86400000) + 1
    : 0;

  const overBalance = balance && requestedDays > balance.remaining;
  const dateOrderInvalid = Boolean(f.start_date && f.end_date && f.end_date < f.start_date);

  const employeeChosen = lockedEmployeeId || f.employee_id;
  const valid = employeeChosen && f.start_date && f.end_date && !dateOrderInvalid && requestedDays > 0;

  const submit = () => {
    if (!valid || saving) return;
    setError('');
    setSaving(true);
    const payload = { ...f };
    if (lockedEmployeeId) payload.employee_id = lockedEmployeeId;
    api.post('vacations', payload).then(
      () => onSave(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">Новый отпуск</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>

        {!lockedEmployeeId && (
          <div className="field">
            <label>Сотрудник *</label>
            <select value={f.employee_id} onChange={e => setF({ ...f, employee_id: e.target.value })}>
              <option value="">— выберите —</option>
              {(employees || []).map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
          </div>
        )}

        {balance && (
          <div className="balance-widget">
            <span><Ic.calendar /></span>
            <span>Остаток: <b>{balance.remaining}</b> из {balance.total} дней</span>
            <span style={{ color: 'var(--text-faint)', fontSize: 12 }}>· использовано {balance.used} в {balance.currentYear}</span>
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label>Дата начала *</label>
            <input type="date" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })} />
          </div>
          <div className="field">
            <label>Дата окончания *</label>
            <input
              type="date"
              min={f.start_date || undefined}
              value={f.end_date}
              onChange={e => setF({ ...f, end_date: e.target.value })}
            />
          </div>
        </div>

        {dateOrderInvalid && (
          <div className="wizard-error" style={{ marginTop: -8, marginBottom: 12 }}>
            Дата окончания не может быть раньше даты начала.
          </div>
        )}

        {requestedDays > 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: -8, marginBottom: 12 }}>
            Запрашивается: <b>{requestedDays}</b> дн.
          </div>
        )}

        {overBalance && (
          <div className="balance-warn">
            <Ic.warn /> Запрашиваемые дни превышают остаток ({requestedDays} &gt; {balance.remaining}). Заявку всё равно можно отправить — HR решит вручную.
          </div>
        )}

        <div className="field">
          <label>Тип</label>
          <select value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>
            <option>Ежегодный отпуск</option>
            <option>Без сохранения зарплаты</option>
            <option>Учебный отпуск</option>
            <option>По уходу за ребёнком</option>
          </select>
        </div>

        <div className="field">
          <label>Комментарий</label>
          <textarea value={f.comment} onChange={e => setF({ ...f, comment: e.target.value })} placeholder="Необязательно..." />
        </div>

        {error && <div className="wizard-error">{error}</div>}

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button
            className="btn primary"
            disabled={!valid || saving}
            style={{ opacity: valid && !saving ? 1 : 0.5 }}
            onClick={submit}
          >
            {saving ? 'Сохранение…' : 'Создать заявку'}
          </button>
        </div>
      </div>
    </div>
  );
}

window.PageVacations = PageVacations;
window.AddVacationModal = AddVacationModal;
