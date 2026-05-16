function PageMyVacations() {
  const session = window.SESSION;
  const employeeId = session && session.user && session.user.employeeId;

  const [balance, setBalance] = useState(null);
  const [list, setList] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const load = () => {
    if (!employeeId) return;
    Promise.all([
      api.get(`vacations/balance/${employeeId}`),
      api.get(`vacations?employee=${employeeId}`),
    ]).then(([b, l]) => {
      setBalance(b);
      setList(l);
    }).catch(console.error);
  };

  useEffect(() => { load(); }, []);

  if (!employeeId) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
        Ваша учётная запись не привязана к карточке сотрудника.<br />
        Обратитесь к администратору.
      </div>
    );
  }

  if (!balance || !list) return <Spinner />;

  const statusBadge = (s) => {
    const labels = { pending: 'На согласовании', approved: 'Одобрена', rejected: 'Отклонена' };
    const cls = s === 'pending' ? 'warn' : s === 'approved' ? 'pos' : 'neg';
    return <span className={'tag ' + cls}>{labels[s] || s}</span>;
  };

  return (
    <div className="fade-in">
      <div className="my-vac-top">
        <div className="card my-vac-balance">
          <div className="my-vac-balance-num">{balance.remaining}</div>
          <div className="my-vac-balance-sub">из {balance.total} дней</div>
          <div className="my-vac-balance-meta">Использовано: {balance.used} · {balance.currentYear}</div>
        </div>

        <div className="my-vac-actions">
          <button className="btn primary" onClick={() => setShowAdd(true)}>
            <Ic.plus /> Подать заявку
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Мои заявки</div>
        </div>

        {list.length === 0 ? (
          <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>
            Заявок пока нет
          </div>
        ) : (
          <table className="att-table">
            <thead>
              <tr>
                <th>Период</th>
                <th>Тип</th>
                <th style={{ width: 60 }}>Дни</th>
                <th style={{ width: 160 }}>Статус</th>
                <th>Причина отказа</th>
              </tr>
            </thead>
            <tbody>
              {list.map(v => (
                <tr key={v.id}>
                  <td>{fmtDate(v.startDate)} – {fmtDate(v.endDate)}</td>
                  <td>{v.type}</td>
                  <td>{v.days}</td>
                  <td>{statusBadge(v.status)}</td>
                  <td style={{ color: 'var(--text-dim)' }}>
                    {v.status === 'rejected' ? (v.reason || '—') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <AddVacationModal
          lockedEmployeeId={employeeId}
          onClose={() => setShowAdd(false)}
          onSave={() => { setShowAdd(false); load(); }}
        />
      )}
    </div>
  );
}

window.PageMyVacations = PageMyVacations;
