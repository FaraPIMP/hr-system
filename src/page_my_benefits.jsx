function PageMyBenefits() {
  const session = window.SESSION;
  const employeeId = session && session.user && session.user.employeeId;

  const [list, setList] = useState(null);

  const load = () => {
    if (!employeeId) return;
    api.get(`employees/${employeeId}/benefits`).then(setList).catch(console.error);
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

  if (!list) return <Spinner />;

  const active = list.filter(b => b.isActive);
  const history = list.filter(b => !b.isActive);

  return (
    <div className="fade-in">
      <div className="card-title" style={{ marginBottom: 12 }}>Активные льготы</div>

      {active.length === 0 ? (
        <div className="card" style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>
          Активных льгот нет
        </div>
      ) : (
        <div className="benefits-list">
          {active.map(b => (
            <div className="benefits-item" key={b.id}>
              <div style={{ flex: 1 }}>
                <div className="benefits-name">{b.benefitName}</div>
                {b.benefitDescription && <div className="benefits-desc">{b.benefitDescription}</div>}
                <div className="benefits-dates">
                  Действует с {fmtDate(b.startDate)} по {b.endDate ? fmtDate(b.endDate) : 'бессрочно'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <>
          <div className="card-title" style={{ margin: '22px 0 12px' }}>История</div>
          <div className="benefits-list">
            {history.map(b => (
              <div className="benefits-item inactive" key={b.id}>
                <div style={{ flex: 1 }}>
                  <div className="benefits-name">{b.benefitName}</div>
                  {b.benefitDescription && <div className="benefits-desc">{b.benefitDescription}</div>}
                  <div className="benefits-dates">
                    {fmtDate(b.startDate)} — {fmtDate(b.endDate)}
                    <span className="tag neg" style={{ marginLeft: 8 }}>Истекла</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

window.PageMyBenefits = PageMyBenefits;
