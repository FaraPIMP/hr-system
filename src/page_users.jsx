const ROLE_LABELS = {
  admin: 'Администратор',
  hr: 'Кадровик',
  manager: 'Руководитель',
  employee: 'Сотрудник',
};

function PageUsers() {
  const [list, setList] = useState(null);
  const [roleTarget, setRoleTarget] = useState(null);
  const [pwdResult, setPwdResult] = useState(null);

  const myId = window.SESSION && window.SESSION.user && window.SESSION.user.id;

  const load = () => {
    api.get('users').then(setList).catch(console.error);
  };

  useEffect(() => { load(); }, []);

  if (!list) return <Spinner />;

  const isLocked = (u) => u.lockedUntil && new Date(u.lockedUntil) > new Date();

  const toggleActive = async (u) => {
    if (u.id === myId) { alert('Нельзя изменить самого себя'); return; }
    try {
      await api.patch(`users/${u.id}/active`, { is_active: u.isActive ? 0 : 1 });
      load();
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  const resetPassword = async (u) => {
    if (!confirm(`Сбросить пароль пользователя «${u.login}»?`)) return;
    try {
      const r = await api.post(`users/${u.id}/reset-password`, {});
      setPwdResult({ login: u.login, newPassword: r.newPassword });
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  const unlock = async (u) => {
    try {
      await api.post(`users/${u.id}/unlock`, {});
      load();
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="card-title">Пользователи · {list.length}</div>
      </div>

      <div className="card">
        <table className="att-table">
          <thead>
            <tr>
              <th>Логин</th>
              <th>ФИО</th>
              <th>Роли</th>
              <th style={{ width: 180 }}>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {list.map(u => {
              const locked = isLocked(u);
              const isSelf = u.id === myId;
              return (
                <tr key={u.id}>
                  <td><b>{u.login}</b>{isSelf && <span style={{ color: 'var(--text-faint)', fontSize: 11 }}> · вы</span>}</td>
                  <td style={{ color: 'var(--text-dim)' }}>{u.employeeName || '—'}</td>
                  <td>
                    {u.roles.length === 0
                      ? <span style={{ color: 'var(--text-faint)' }}>—</span>
                      : u.roles.map(r => (
                          <span key={r} className="tag" style={{ marginRight: 4 }}>{ROLE_LABELS[r] || r}</span>
                        ))}
                  </td>
                  <td>
                    {locked ? (
                      <span className="tag neg">Заблокирован до {fmtDateTime(u.lockedUntil)}</span>
                    ) : u.isActive ? (
                      <span className="tag pos">Активен</span>
                    ) : (
                      <span className="tag">Деактивирован</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <button
                        className="btn"
                        disabled={isSelf}
                        title={isSelf ? 'Нельзя изменить самого себя' : 'Сменить роль'}
                        onClick={() => !isSelf && setRoleTarget(u)}
                      >
                        Роль
                      </button>
                      <button className="btn" onClick={() => resetPassword(u)}>Сбросить пароль</button>
                      <button
                        className="btn"
                        disabled={isSelf}
                        title={isSelf ? 'Нельзя изменить самого себя' : ''}
                        onClick={() => toggleActive(u)}
                      >
                        {u.isActive ? 'Деактивировать' : 'Активировать'}
                      </button>
                      {locked && (
                        <button className="btn" onClick={() => unlock(u)}>Разблокировать</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {roleTarget && (
        <RoleModal
          user={roleTarget}
          onClose={() => setRoleTarget(null)}
          onSave={() => { setRoleTarget(null); load(); }}
        />
      )}
      {pwdResult && (
        <PasswordResultModal
          login={pwdResult.login}
          password={pwdResult.newPassword}
          onClose={() => setPwdResult(null)}
        />
      )}
    </div>
  );
}

function RoleModal({ user, onClose, onSave }) {
  const [role, setRole] = useState(user.roles[0] || 'employee');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    if (saving) return;
    setError('');
    setSaving(true);
    api.patch(`users/${user.id}/role`, { role }).then(
      () => onSave(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 380 }}>
        <div className="modal-head">
          <div className="modal-title">Роль пользователя «{user.login}»</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>
        <div className="field">
          <label>Роль</label>
          <select value={role} onChange={e => setRole(e.target.value)}>
            <option value="employee">Сотрудник</option>
            <option value="manager">Руководитель</option>
            <option value="hr">Кадровик</option>
            <option value="admin">Администратор</option>
          </select>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
          Текущая роль будет полностью заменена на выбранную.
        </div>
        {error && <div className="wizard-error">{error}</div>}
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={saving} onClick={submit}>
            {saving ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PasswordResultModal({ login, password, onClose }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 420 }}>
        <div className="modal-head">
          <div className="modal-title">Новый пароль для «{login}»</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>
        <div className="field">
          <label>Пароль (показывается один раз)</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={password}
              readOnly
              style={{ flex: 1, fontFamily: 'JetBrains Mono, monospace' }}
            />
            <button className="btn" onClick={copy}>
              {copied ? '✓ Скопировано' : 'Скопировать'}
            </button>
          </div>
        </div>
        <div className="wizard-warn">
          <Ic.warn /> Передайте пароль пользователю сейчас. Восстановить его потом нельзя — только сбросить заново.
        </div>
        <div className="modal-foot">
          <button className="btn primary" onClick={onClose} style={{ width: '100%', justifyContent: 'center' }}>
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}

function fmtDateTime(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

window.PageUsers = PageUsers;
