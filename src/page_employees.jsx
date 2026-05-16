function PageEmployees({ search }) {
  const [employees, setEmployees] = useState(null);
  const [depts, setDepts] = useState([]);
  const [positions, setPositions] = useState([]);
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [openId, setOpenId] = useState(null);

  const canEdit = hasRole('admin', 'hr');

  const load = () => {
    api.get('employees').then(setEmployees).catch(console.error);
  };

  useEffect(() => {
    load();
    api.get('departments').then(setDepts).catch(() => {});
    api.get('positions').then(setPositions).catch(() => {});
  }, []);

  if (openId !== null) {
    return <PageEmployeeCard id={openId} onBack={() => { setOpenId(null); load(); }} />;
  }

  if (!employees) return <Spinner />;

  const filtered = employees.filter(e => {
    if (deptFilter !== 'all' && e.dept !== deptFilter) return false;
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (search && !e.name.toLowerCase().includes(search.toLowerCase()) && !e.role.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="fade-in">
      <div className="toolbar">
        <button
          className={'filter-chip ' + (deptFilter === 'all' ? 'on' : '')}
          onClick={() => setDeptFilter('all')}
        >
          Все отделы <span style={{ opacity: 0.6 }}>{employees.length}</span>
        </button>
        {depts.map(d => (
          <button
            key={d.id}
            className={'filter-chip ' + (deptFilter === d.id ? 'on' : '')}
            onClick={() => setDeptFilter(d.id)}
          >
            {d.name} <span style={{ opacity: 0.6 }}>{employees.filter(e => e.dept === d.id).length}</span>
          </button>
        ))}
        <div className="spacer" />
        <div className="pill-switch">
          <button className={statusFilter === 'all' ? 'on' : ''} onClick={() => setStatusFilter('all')}>Все</button>
          <button className={statusFilter === 'online' ? 'on' : ''} onClick={() => setStatusFilter('online')}>На работе</button>
          <button className={statusFilter === 'away' ? 'on' : ''} onClick={() => setStatusFilter('away')}>Отсутствуют</button>
        </div>
        {canEdit && (
          <button className="btn primary" onClick={() => setShowAdd(true)}>
            <Ic.plus /> Добавить сотрудника
          </button>
        )}
      </div>

      <div className="emp-grid">
        {filtered.map(e => {
          const dept = depts.find(d => d.id === e.dept);
          return (
            <div className="emp-card" key={e.id} onClick={() => setOpenId(e.id)}>
              <span className={'emp-status-dot ' + (e.status === 'online' ? '' : e.status === 'away' ? 'away' : 'off')}></span>
              <div className="emp-card-head">
                <div className="emp-avatar" style={{ background: avatarColor(e.id) }}>
                  {e.photo ? <img src={e.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }} /> : initials(e.name)}
                </div>
                <div>
                  <div className="emp-name">{e.name}</div>
                  <div className="emp-role">{e.role}</div>
                </div>
              </div>
              <div className="emp-meta">
                <div className="emp-meta-item"><b>{dept?.name || '—'}</b>Отдел</div>
                <div className="emp-meta-item"><b>{fmtDate(e.hireDate)}</b>Принят</div>
                <div className="emp-meta-item"><b>{e.email || '—'}</b>Email</div>
                <div className="emp-meta-item">
                  <b>{e.status === 'online' ? 'На работе' : e.status === 'away' ? 'Отсутствует' : 'Не отмечался'}</b>Статус
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1', padding: 60, textAlign: 'center', color: 'var(--text-faint)' }}>
            Никого не найдено по текущим фильтрам
          </div>
        )}
      </div>

      {showAdd && (
        <AddEmployeeWizard
          depts={depts}
          positions={positions}
          onClose={() => setShowAdd(false)}
          onCreated={() => { setShowAdd(false); load(); }}
        />
      )}
    </div>
  );
}

function transliterate(str) {
  const map = {
    'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z',
    'и':'i','й':'i','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r',
    'с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c','ч':'ch','ш':'sh','щ':'sch',
    'ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya',
  };
  return (str || '').toLowerCase().split('')
    .map(c => map[c] !== undefined ? map[c] : c)
    .join('')
    .replace(/[^a-z0-9]/g, '');
}

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  let pwd = '';
  for (let i = 0; i < 12; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
}

function AddEmployeeWizard({ depts, positions, onClose, onCreated }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({
    last_name: '', first_name: '', middle_name: '',
    birth_date: '', gender: 'M',
    phone: '', email: '',
    inn: '', snils: '',
    department_id: '', position_id: '',
    hire_date: new Date().toISOString().slice(0, 10),
    login: '', password: '', role: 'employee',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const upd = (k, v) => setF(prev => ({ ...prev, [k]: v }));

  const innValid = !f.inn || /^\d{12}$/.test(f.inn);
  const snilsValid = !f.snils || /^\d{3}-\d{3}-\d{3} \d{2}$/.test(f.snils);

  const step1Valid = f.last_name && f.first_name && f.birth_date && f.gender && f.email && innValid && snilsValid;
  const step2Valid = f.department_id && f.position_id && f.hire_date;
  const step3Valid = f.login && f.password;

  useEffect(() => {
    if (step === 3 && !f.login && f.last_name) {
      setF(prev => ({ ...prev, login: transliterate(prev.last_name) }));
    }
  }, [step]);

  const next = () => {
    if (step === 1 && !step1Valid) return;
    if (step === 2 && !step2Valid) return;
    setError('');
    setStep(step + 1);
  };

  const back = () => {
    setError('');
    if (step > 1) setStep(step - 1);
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(f.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setError('Не удалось скопировать пароль в буфер обмена');
    }
  };

  const submit = () => {
    if (!step3Valid || saving) return;
    setError('');
    setSaving(true);
    api.post('employees', f).then(
      () => onCreated(),
      err => { setError(err.error || 'Ошибка создания'); setSaving(false); }
    );
  };

  const stepTitles = ['Персональные данные', 'Трудоустройство', 'Учётная запись'];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal wizard-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">Новый сотрудник</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>

        <div className="wizard-steps">
          {[1, 2, 3].map(n => (
            <div
              key={n}
              className={'wizard-step ' + (n === step ? 'active' : n < step ? 'done' : '')}
            >
              <span className="wizard-step-circle">{n < step ? '✓' : n}</span>
              <span className="wizard-step-label">{stepTitles[n - 1]}</span>
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="wizard-content">
            <div className="field-row">
              <div className="field">
                <label>Фамилия *</label>
                <input value={f.last_name} onChange={e => upd('last_name', e.target.value)} placeholder="Иванов" />
              </div>
              <div className="field">
                <label>Имя *</label>
                <input value={f.first_name} onChange={e => upd('first_name', e.target.value)} placeholder="Иван" />
              </div>
            </div>
            <div className="field">
              <label>Отчество</label>
              <input value={f.middle_name} onChange={e => upd('middle_name', e.target.value)} placeholder="Иванович" />
            </div>
            <div className="field-row">
              <div className="field">
                <label>Дата рождения *</label>
                <input type="date" value={f.birth_date} onChange={e => upd('birth_date', e.target.value)} />
              </div>
              <div className="field">
                <label>Пол *</label>
                <select value={f.gender} onChange={e => upd('gender', e.target.value)}>
                  <option value="M">Мужской</option>
                  <option value="F">Женский</option>
                </select>
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label>Email *</label>
                <input value={f.email} onChange={e => upd('email', e.target.value)} placeholder="ivanov@company.ru" />
              </div>
              <div className="field">
                <label>Телефон</label>
                <input value={f.phone} onChange={e => upd('phone', e.target.value)} placeholder="+7 900 000 00 00" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label>ИНН</label>
                <input value={f.inn} onChange={e => upd('inn', e.target.value)} placeholder="123456789012" />
                {f.inn && !innValid && <div className="field-error">12 цифр</div>}
              </div>
              <div className="field">
                <label>СНИЛС</label>
                <input value={f.snils} onChange={e => upd('snils', e.target.value)} placeholder="123-456-789 01" />
                {f.snils && !snilsValid && <div className="field-error">Формат: XXX-XXX-XXX XX</div>}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wizard-content">
            <div className="field">
              <label>Отдел *</label>
              <select value={f.department_id} onChange={e => upd('department_id', e.target.value)}>
                <option value="">— выберите —</option>
                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Должность *</label>
              <select value={f.position_id} onChange={e => upd('position_id', e.target.value)}>
                <option value="">— выберите —</option>
                {positions.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Дата приёма *</label>
              <input type="date" value={f.hire_date} onChange={e => upd('hire_date', e.target.value)} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="wizard-content">
            <div className="field">
              <label>Логин *</label>
              <input value={f.login} onChange={e => upd('login', e.target.value)} placeholder="ivanov" />
            </div>
            <div className="field">
              <label>Пароль *</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={f.password}
                  onChange={e => upd('password', e.target.value)}
                  placeholder="нажмите «Сгенерировать»"
                  style={{ flex: 1, fontFamily: 'JetBrains Mono, monospace' }}
                />
                <button type="button" className="btn" onClick={() => upd('password', generatePassword())}>
                  Сгенерировать
                </button>
                <button type="button" className="btn" onClick={copyPassword} disabled={!f.password}>
                  {copied ? '✓ Скопировано' : 'Скопировать'}
                </button>
              </div>
            </div>
            <div className="field">
              <label>Роль *</label>
              <select value={f.role} onChange={e => upd('role', e.target.value)}>
                <option value="employee">Сотрудник</option>
                <option value="manager">Руководитель</option>
                <option value="hr">Кадровик</option>
                <option value="admin">Администратор</option>
              </select>
            </div>
            <div className="wizard-warn">
              <Ic.warn /> Покажите эти данные сотруднику сейчас. После создания пароль восстановить нельзя — только сбросить.
            </div>
          </div>
        )}

        {error && <div className="wizard-error">{error}</div>}

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <div style={{ flex: 1 }} />
          {step > 1 && <button className="btn" onClick={back}>Назад</button>}
          {step < 3 && (
            <button
              className="btn primary"
              onClick={next}
              disabled={step === 1 ? !step1Valid : !step2Valid}
            >
              Далее
            </button>
          )}
          {step === 3 && (
            <button
              className="btn primary"
              onClick={submit}
              disabled={!step3Valid || saving}
            >
              {saving ? 'Создание…' : 'Создать'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

window.PageEmployees = PageEmployees;
