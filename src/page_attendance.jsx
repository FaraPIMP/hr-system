function PageAttendance({ search }) {
  const [records, setRecords] = useState(null);
  const [attStats, setAttStats] = useState(null);
  const [tab, setTab] = useState('today');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const canExport = hasRole('admin', 'hr');
  const currentDate = new Date().toISOString().slice(0, 10);
  const canMarkAttendance = date === currentDate;

  const load = (d) => {
    api.get('attendance?date=' + d).then(setRecords).catch(console.error);
    api.get('attendance/stats').then(setAttStats).catch(() => {});
  };

  useEffect(() => { load(date); }, [date]);

  const downloadExport = async () => {
    try {
      const r = await fetch('/api/attendance/export?date=' + date, {
        headers: {
          'Authorization': 'Bearer ' + window.SESSION.token,
          'X-CSRF-Token': window.SESSION.csrf,
        },
      });
      if (!r.ok) throw new Error('Ошибка экспорта');
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${date}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Не удалось скачать: ' + err.message);
    }
  };

  const filtered = (records || []).filter(r =>
    !search || r.name.toLowerCase().includes(search.toLowerCase())
  );

  if (!records) return <Spinner />;

  const today = attStats?.today || {};
  const onSite = (today.online || 0);
  const totalPresent = (today.online || 0) + (today.away || 0);
  const total = today.total || filtered.length;

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="pill-switch">
          <button className={tab === 'today' ? 'on' : ''} onClick={() => { setTab('today'); setDate(new Date().toISOString().slice(0, 10)); }}>Сегодня</button>
          <button className={tab === 'date' ? 'on' : ''} onClick={() => setTab('date')}>Выбрать дату</button>
        </div>
        {tab === 'date' && (
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            style={{ height: 34, padding: '0 10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 13 }}
          />
        )}
        <div className="spacer" />
        {canExport && (
          <button className="btn" onClick={downloadExport}><Ic.download /> Экспорт</button>
        )}
      </div>

      <div className="attend-top">
        <div className="card stat">
          <div className="stat-label">На работе</div>
          <div className="stat-value" style={{ color: 'var(--pos)' }}>{onSite}</div>
          <div className="stat-meta">{total > 0 ? Math.round(onSite / total * 100) : 0}% от состава</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Ушли</div>
          <div className="stat-value" style={{ color: 'var(--warn)' }}>{today.away || 0}</div>
          <div className="stat-meta">завершили рабочий день</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Опоздания</div>
          <div className="stat-value" style={{ color: 'var(--neg)' }}>{today.late_count || 0}</div>
          <div className="stat-meta">зафиксировано сегодня</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Не отмечались</div>
          <div className="stat-value">{today.off_count || 0}</div>
          <div className="stat-meta">нет отметки</div>
        </div>
      </div>

      <div className="att-table">
        <div className="att-table-head">
          <div>Сотрудник</div>
          <div>Приход</div>
          <div>Уход</div>
          <div>В работе</div>
          <div>Опоздание</div>
          <div style={{ textAlign: 'right' }}>Статус</div>
        </div>
        {filtered.map(r => (
          <div className="att-row" key={r.employeeId}>
            <div className="att-row-emp">
              <div className="emp-avatar" style={{ background: avatarColor(r.employeeId) }}>{initials(r.name)}</div>
              <div>
                <div className="att-row-emp-name">{r.name}</div>
                <div className="att-row-emp-role">{r.role}</div>
              </div>
            </div>
            <div className="mono">{r.checkIn || '—'}</div>
            <div className="mono">{r.checkOut || '—'}</div>
            <div className="mono">
              {r.hoursWorked ? `${r.hoursWorked.h}ч ${r.hoursWorked.m}м` : '—'}
            </div>
            <div className="mono" style={{ color: r.isLate ? 'var(--neg)' : 'var(--text-faint)' }}>
              {r.isLate ? 'Опоздание' : '—'}
            </div>
            <div style={{ textAlign: 'right', display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
              {r.status === 'online' && (
                <>
                  <span className="tag pos">На месте</span>
                  {canMarkAttendance && <button className="btn" style={{ padding: '3px 10px', fontSize: 12 }} onClick={() => {
                    api.post('attendance/checkout', { attendance_id: r.attendanceId })
                      .then(() => load(date))
                      .catch(err => alert(err.error || 'Не удалось отметить уход'));
                  }}>Отметить уход</button>}
                </>
              )}
              {r.status === 'away' && <span className="tag warn">Ушёл</span>}
              {r.status === 'off' && (
                <>
                  <span className="tag">Не отмечался</span>
                  {canMarkAttendance && <button className="btn primary" style={{ padding: '3px 10px', fontSize: 12 }} onClick={() => {
                    const now = new Date();
                    const scheduleStart = new Date(now); scheduleStart.setHours(9, 0, 0, 0);
                    const isLate = now > scheduleStart;
                    api.post('attendance/checkin', { employee_id: r.employeeId, is_late: isLate })
                      .then(() => load(date))
                      .catch(err => alert(err.error || 'Не удалось отметить приход'));
                  }}>Отметить приход</button>}
                </>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-faint)' }}>Нет данных</div>
        )}
      </div>
    </div>
  );
}

window.PageAttendance = PageAttendance;
