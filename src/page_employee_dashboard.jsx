function EmployeeDashboard({ onNav }) {
  const session = window.SESSION;
  const user = (session && session.user) || {};
  const employeeId = user.employeeId;

  const [balance, setBalance] = useState(null);
  const [lastRequest, setLastRequest] = useState(undefined);
  const [benefits, setBenefits] = useState(null);
  const [unread, setUnread] = useState(null);

  useEffect(() => {
    if (!employeeId) return;
    api.get(`vacations/balance/${employeeId}`).then(setBalance).catch(() => setBalance(null));
    api.get(`vacations?employee=${employeeId}`)
      .then(list => setLastRequest(list && list.length ? list[0] : null))
      .catch(() => setLastRequest(null));
    api.get(`employees/${employeeId}/benefits`)
      .then(list => setBenefits((list || []).filter(b => b.isActive)))
      .catch(() => setBenefits([]));
    api.get('notifications')
      .then(list => setUnread((list || []).filter(n => n.unread).length))
      .catch(() => setUnread(0));
  }, [employeeId]);

  if (!employeeId) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
        Ваша учётная запись не привязана к карточке сотрудника.<br />
        Обратитесь к администратору.
      </div>
    );
  }

  const firstName = user.name ? user.name.split(' ')[1] || user.name.split(' ')[0] : 'коллега';

  const statusLabel = (s) => {
    if (s === 'approved') return { text: 'Одобрена', cls: 'pos' };
    if (s === 'rejected') return { text: 'Отклонена', cls: 'neg' };
    return { text: 'На согласовании', cls: 'warn' };
  };

  return (
    <div className="fade-in">
      <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>
        Привет, {firstName}!
      </div>

      <div className="emp-dash-grid">
        <div className="card my-vac-balance">
          <div className="my-vac-balance-num">
            {balance ? balance.remaining : '—'}
          </div>
          <div className="my-vac-balance-sub">
            {balance ? `из ${balance.total} дней` : 'загрузка…'}
          </div>
          {balance && (
            <div className="my-vac-balance-meta">Использовано: {balance.used} · {balance.currentYear}</div>
          )}
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom: 10 }}>Последняя заявка</div>
          {lastRequest === undefined ? (
            <div style={{ color: 'var(--text-faint)', fontSize: 13 }}>Загрузка…</div>
          ) : lastRequest === null ? (
            <div style={{ color: 'var(--text-faint)', fontSize: 13 }}>Заявок ещё не было</div>
          ) : (
            <div>
              <span className={'tag ' + statusLabel(lastRequest.status).cls}>
                {statusLabel(lastRequest.status).text}
              </span>
              <div style={{ marginTop: 8, fontSize: 14 }}>
                {lastRequest.days} дн. · {fmtDate(lastRequest.startDate)} – {fmtDate(lastRequest.endDate)}
              </div>
              {lastRequest.status === 'rejected' && lastRequest.reason && (
                <div style={{ marginTop: 6, fontSize: 12, color: 'var(--neg)' }}>
                  Причина: {lastRequest.reason}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card emp-dash-mini" onClick={() => onNav('my_benefits')}>
          <div className="emp-dash-mini-num">{benefits === null ? '—' : benefits.length}</div>
          <div className="emp-dash-mini-label">активных льгот</div>
        </div>

        <div className="card emp-dash-mini" onClick={() => onNav('notifications')}>
          <div className="emp-dash-mini-num">{unread === null ? '—' : unread}</div>
          <div className="emp-dash-mini-label">непрочитанных уведомлений</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>Быстрые действия</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => onNav('my_profile')}>
            <Ic.users /> Моя карточка
          </button>
          <button className="btn primary" onClick={() => onNav('my_vacations')}>
            <Ic.calendar /> Подать заявку на отпуск
          </button>
          <button className="btn" onClick={() => onNav('my_benefits')}>
            <Ic.box /> Мои льготы
          </button>
          <button className="btn" onClick={() => onNav('notifications')}>
            <Ic.bell /> Уведомления
          </button>
        </div>
      </div>
    </div>
  );
}

window.EmployeeDashboard = EmployeeDashboard;
