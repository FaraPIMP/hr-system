function PageDashboard({ onNav }) {
  if (hasRole('employee') && !hasRole('admin', 'hr', 'manager')) {
    return <EmployeeDashboard onNav={onNav} />;
  }

  const [stats, setStats] = useState(null);
  const [biz, setBiz] = useState(null);
  const [depts, setDepts] = useState([]);
  const [pending, setPending] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('attendance/stats'),
      api.get('statistics'),
      api.get('departments'),
      api.get('vacations/pending'),
      api.get('changelog?limit=5'),
    ]).then(([attStats, stat, d, pend, log]) => {
      setStats(attStats);
      setBiz(stat);
      setDepts(d);
      setPending(pend);
      setActivity(log);

      if (stat && stat.birthdaysToday && stat.birthdaysToday.length > 0) {
        api.post('notifications/birthday-check', {}).catch(() => {});
      }
    }).catch(console.error);
  }, []);

  if (!stats || !biz) return <Spinner />;

  const today = stats.today || {};
  const totalEmp = Number(biz.totalEmployees || today.total || 0);
  const reportedOnSite = Number(today.online || 0) + Number(today.away || 0);
  const onSite = totalEmp > 0 ? Math.min(reportedOnSite, totalEmp) : reportedOnSite;
  const offSite = totalEmp > 0 ? Math.max(totalEmp - onSite, 0) : Number(today.off_count || 0);
  const presencePct = totalEmp > 0 ? Math.min(100, Math.round(onSite / totalEmp * 100)) : 0;
  const circumference = 2 * Math.PI * 58;
  const dashOffset = circumference * (1 - presencePct / 100);
  const maxDeptCount = depts.reduce((m, d) => Math.max(m, d.count), 1);

  const birthdays = biz.birthdaysToday || [];
  const hired = (biz.hiredRecent || []).slice(0, 3);

  const topStats = [
    { label: 'Активные сотрудники', value: totalEmp, meta: 'всего в штате' },
    { label: 'Дни рождения сегодня', value: birthdays.length, meta: birthdays.length ? 'именинников' : 'сегодня нет' },
    { label: 'Заявки на согласовании', value: biz.vacPending || pending.length, meta: 'отпуска ждут решения' },
    { label: 'Непрочитанные уведомления', value: biz.unreadNotifs || 0, meta: 'в вашем ящике' },
  ];

  return (
    <div className="fade-in">
      <div className="dash-top-row">
        {topStats.map((s, i) => (
          <div className="card stat" key={i}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-meta">{s.meta}</div>
          </div>
        ))}
      </div>

      <div className="dash-cards-row">
        <div className="card">
          <div className="card-head">
            <div className="card-title">🎂 Сегодня <span style={{ color: 'var(--pos)' }}>дни рождения</span></div>
            <span className="tag pos">{birthdays.length}</span>
          </div>
          {birthdays.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-faint)' }}>
              Сегодня именинников нет
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {birthdays.map(b => (
                <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="emp-avatar" style={{ background: avatarColor(b.id) }}>{initials(b.name)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{b.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                      {b.role || '—'}, {b.dept || '—'} · {b.age} лет
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Принятые <span style={{ color: 'var(--accent)' }}>за последний месяц</span></div>
            <span className="tag accent">{hired.length}</span>
          </div>
          {hired.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-faint)' }}>
              Новых сотрудников за месяц не было
            </div>
          ) : (
            <div className="hired-list">
              {hired.map(h => (
                <div className="hired-row" key={h.id}>
                  <div className="emp-avatar" style={{ background: avatarColor(h.id) }}>{initials(h.name)}</div>
                  <div className="hired-main">
                    <div className="hired-name">{h.name}</div>
                    <div className="hired-meta">
                      <span>{h.role || '—'}</span>
                      <span>{h.dept || '—'}</span>
                    </div>
                  </div>
                  <div className="hired-date">{fmtDate(h.hireDate)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="dash-grid">
        <div className="card chart-card">
          <div className="card-head">
            <div className="card-title">Сотрудники <span style={{ color: 'var(--accent)' }}>по отделам</span></div>
            <div className="spacer" />
          </div>
          <div className="dept-chart">
            {depts.map(d => (
              <div className="dept-row" key={d.id}>
                <div className="dept-name">{d.name}</div>
                <div className="dept-bar-track">
                  <div
                    className="dept-bar-fill"
                    style={{ width: (d.count / maxDeptCount * 100) + '%' }}
                  />
                </div>
                <div className="dept-count">{d.count} чел.</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card activity-card">
          <div className="card-head">
            <div className="card-title">Последние <span style={{ color: 'var(--accent)' }}>действия</span></div>
            <div className="spacer" />
            <button className="btn ghost" onClick={() => onNav('changelog')}>
              Весь журнал <Ic.arrow_right />
            </button>
          </div>
          <div className="activity-list">
            {activity.slice(0, 5).map((a, i) => {
              const cls = a.kind === 'delete' ? 'neg' : a.kind === 'approve' ? 'pos' : a.kind === 'create' ? 'pos' : 'info';
              return (
                <div className="activity-item" key={i}>
                  <div className={'activity-dot ' + cls}></div>
                  <div className="activity-body">
                    <div className="activity-text" dangerouslySetInnerHTML={{ __html: a.text }} />
                    <div className="activity-time">{a.date}, {a.time} · {a.actor}</div>
                  </div>
                </div>
              );
            })}
            {activity.length === 0 && (
              <div style={{ padding: 20, color: 'var(--text-faint)', fontSize: 13 }}>Нет записей</div>
            )}
          </div>
        </div>

        <div className="card side-card">
          <div className="card-head">
            <div className="card-title">Отпуск <span style={{ color: 'var(--accent)' }}>на согласование</span></div>
          </div>
          {pending.slice(0, 3).map(r => (
            <div className="vac-request" key={r.id}>
              <div className="avatar" style={{ background: avatarColor(r.employeeId) }}>{initials(r.employeeName)}</div>
              <div className="vac-info">
                <div className="vac-name">{r.employeeName.split(' ').slice(0, 2).join(' ')}</div>
                <div className="vac-dates">{fmtDate(r.startDate)} – {fmtDate(r.endDate)} · {r.days} дн.</div>
              </div>
              <span className="tag warn">Ожидание</span>
            </div>
          ))}
          {pending.length === 0 && (
            <div style={{ padding: 16, color: 'var(--text-faint)', fontSize: 13 }}>Нет заявок</div>
          )}
          <button
            className="btn ghost"
            style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}
            onClick={() => onNav('vacations')}
          >
            Согласовать →
          </button>
        </div>

        <div className="card side-card-2">
          <div className="card-head">
            <div className="card-title">Сегодня <span style={{ color: 'var(--pos)' }}>на работе</span></div>
          </div>
          <div className="presence-ring-wrap">
            <div className="presence-meta">
              <b>{onSite}</b>
              из {totalEmp} сотрудников
            </div>
            <div className="presence-ring">
              <svg viewBox="0 0 140 140">
                <circle cx="70" cy="70" r="58" fill="none" strokeWidth="10" className="bg-ring" />
                <circle
                  cx="70" cy="70" r="58" fill="none" strokeWidth="10" strokeLinecap="round"
                  className="fill-ring"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="presence-center">{presencePct}%</div>
            </div>
            <div className="presence-legend">
              <span>Присутствуют: <b>{onSite}</b></span>
              <span className="neg">Отсутствуют: <b>{offSite}</b></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

window.PageDashboard = PageDashboard;
