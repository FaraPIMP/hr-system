function InlineField({ label, value, displayValue, field, type, options, canEdit, onSave }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value == null ? '' : value);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const start = () => {
    if (!canEdit) return;
    let v = value;
    if (type === 'date' && v) v = new Date(v).toISOString().slice(0, 10);
    setVal(v == null ? '' : v);
    setError('');
    setEditing(true);
  };

  const cancel = () => { setEditing(false); setError(''); };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave(field, val === '' ? null : val);
      setEditing(false);
    } catch (err) {
      setError(err.error || 'Ошибка');
    } finally {
      setSaving(false);
    }
  };

  const onKey = (e) => {
    if (e.key === 'Escape') cancel();
    if (e.key === 'Enter' && type !== 'select') save();
  };

  const shown = displayValue != null ? displayValue : (value == null || value === '' ? '—' : value);

  return (
    <div className="inline-field">
      <div className="inline-field-label">{label}</div>
      {editing ? (
        <div className="inline-field-edit">
          {type === 'select' ? (
            <select value={val} onChange={e => setVal(e.target.value)} onKeyDown={onKey} autoFocus>
              <option value="">— не выбрано —</option>
              {(options || []).map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ) : (
            <input
              type={type || 'text'}
              value={val}
              onChange={e => setVal(e.target.value)}
              onKeyDown={onKey}
              autoFocus
            />
          )}
          <div className="inline-edit-actions">
            <button className="btn primary" onClick={save} disabled={saving} title="Сохранить"><Ic.check /></button>
            <button className="btn" onClick={cancel} title="Отменить"><Ic.close /></button>
          </div>
        </div>
      ) : (
        <div
          className={'inline-field-value ' + (canEdit ? 'editable' : '')}
          onClick={start}
        >
          <span>{shown}</span>
          {canEdit && <span className="inline-field-pencil"><Ic.edit /></span>}
        </div>
      )}
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}

function PageEmployeeCard({ id, onBack }) {
  const [emp, setEmp] = useState(null);
  const [tab, setTab] = useState('main');
  const [depts, setDepts] = useState([]);
  const [positions, setPositions] = useState([]);
  const [photoBust, setPhotoBust] = useState(Date.now());
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [history, setHistory] = useState(null);
  const fileInputRef = useRef();

  const sessionEmployeeId = window.SESSION && window.SESSION.user && window.SESSION.user.employeeId;
  const canEdit = hasRole('admin', 'hr');
  const canUploadPhoto = canEdit || Number(sessionEmployeeId) === Number(id);

  useEffect(() => {
    api.get('employees/' + id).then(setEmp).catch(() => {});
    api.get('departments').then(setDepts).catch(() => {});
    api.get('positions').then(setPositions).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (tab !== 'history' || history !== null) return;
    api.get(`changelog?table=employees&record_id=${id}&limit=200`)
      .then(setHistory)
      .catch(() => setHistory([]));
  }, [tab, id]);

  if (!emp) return <Spinner />;

  const patchField = async (field, value) => {
    const updated = await api.patch('employees/' + id, { [field]: value });
    setEmp(updated);
  };

  const onPickFile = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const onFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;

    setPhotoUploading(true);
    setPhotoError('');
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const r = await fetch('/api/employees/' + id + '/photo', {
        method: 'POST',
        body: fd,
        credentials: 'include',
        headers: {
          'Authorization': 'Bearer ' + (window.SESSION ? window.SESSION.token : ''),
          'X-CSRF-Token': window.SESSION ? window.SESSION.csrf : '',
        },
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Ошибка загрузки');
      setEmp(prev => ({ ...prev, photo: data.photo }));
      setPhotoBust(Date.now());
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoUploading(false);
    }
  };

  const fire = async () => {
    if (!confirm(`Уволить сотрудника ${emp.name}?`)) return;
    try {
      await api.del('employees/' + id);
      onBack();
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  const dept = depts.find(d => d.id === emp.dept);
  const position = positions.find(p => p.id === emp.positionId);

  const statusLabel = emp.status === 'online' ? 'На работе'
                    : emp.status === 'away' ? 'Отсутствует'
                    : 'Не отмечался';

  const tabs = [
    { id: 'main', label: 'Основные' },
    { id: 'work', label: 'Трудоустройство' },
    { id: 'attendance', label: 'Посещаемость' },
    { id: 'vacations', label: 'Отпуска' },
    { id: 'benefits', label: 'Льготы' },
    { id: 'history', label: 'История' },
  ];

  return (
    <div className="fade-in">
      <div className="emp-card-header">
        <button className="btn" onClick={onBack}><Ic.chevron_left /> Назад</button>
        <div className="emp-card-title">{emp.name}</div>
        {canEdit && (
          <button className="btn" style={{ color: 'var(--neg)' }} onClick={fire}>
            <Ic.trash /> Уволить
          </button>
        )}
      </div>

      <div className="card emp-card-hero">
        <div className="emp-card-photo-wrap">
          <div
            className="emp-card-photo"
            style={!emp.photo ? { background: avatarColor(emp.id) } : null}
          >
            {emp.photo
              ? <img src={emp.photo + '?t=' + photoBust} alt="" />
              : <span>{initials(emp.name)}</span>}
          </div>
          {canUploadPhoto && (
            <button className="btn" onClick={onPickFile} disabled={photoUploading} style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}>
              {photoUploading ? 'Загрузка…' : 'Загрузить фото'}
            </button>
          )}
          {photoError && <div className="field-error">{photoError}</div>}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            style={{ display: 'none' }}
            onChange={onFileChange}
          />
        </div>
        <div className="emp-card-hero-info">
          <div className="emp-card-hero-role">{position ? position.title : (emp.role || '—')} · {dept ? dept.name : '—'}</div>
          <div className="emp-card-hero-meta">
            <span><Ic.mail /> {emp.email || '—'}</span>
            <span><Ic.phone /> {emp.phone || '—'}</span>
            <span className={'emp-status-tag ' + emp.status}>● {statusLabel}</span>
          </div>
        </div>
      </div>

      <div className="tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={'tab ' + (tab === t.id ? 'active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card">
        {tab === 'main' && (
          <div className="inline-grid">
            <InlineField label="Фамилия" value={emp.lastName} field="last_name" canEdit={canEdit} onSave={patchField} />
            <InlineField label="Имя" value={emp.firstName} field="first_name" canEdit={canEdit} onSave={patchField} />
            <InlineField label="Отчество" value={emp.middleName} field="middle_name" canEdit={canEdit} onSave={patchField} />
            <InlineField
              label="Дата рождения"
              value={emp.birthDate}
              displayValue={fmtDate(emp.birthDate)}
              field="birth_date"
              type="date"
              canEdit={canEdit}
              onSave={patchField}
            />
            <InlineField
              label="Пол"
              value={emp.gender}
              displayValue={emp.gender === 'M' ? 'Мужской' : emp.gender === 'F' ? 'Женский' : '—'}
              field="gender"
              type="select"
              options={[{ value: 'M', label: 'Мужской' }, { value: 'F', label: 'Женский' }]}
              canEdit={canEdit}
              onSave={patchField}
            />
            <InlineField label="Телефон" value={emp.phone} field="phone" canEdit={canEdit} onSave={patchField} />
            <InlineField label="Email" value={emp.email} field="email" canEdit={canEdit} onSave={patchField} />
            <InlineField label="ИНН" value={emp.inn} field="inn" canEdit={canEdit} onSave={patchField} />
            <InlineField label="СНИЛС" value={emp.snils} field="snils" canEdit={canEdit} onSave={patchField} />
          </div>
        )}

        {tab === 'work' && (
          <div className="inline-grid">
            <InlineField
              label="Отдел"
              value={emp.dept}
              displayValue={dept ? dept.name : '—'}
              field="department_id"
              type="select"
              options={depts.map(d => ({ value: d.id, label: d.name }))}
              canEdit={canEdit}
              onSave={patchField}
            />
            <InlineField
              label="Должность"
              value={emp.positionId}
              displayValue={position ? position.title : '—'}
              field="position_id"
              type="select"
              options={positions.map(p => ({ value: p.id, label: p.title }))}
              canEdit={canEdit}
              onSave={patchField}
            />
            <InlineField
              label="Дата приёма"
              value={emp.hireDate}
              displayValue={fmtDate(emp.hireDate)}
              field="hire_date"
              type="date"
              canEdit={canEdit}
              onSave={patchField}
            />
            <div className="inline-field">
              <div className="inline-field-label">Дата увольнения</div>
              <div className="inline-field-value">
                <span>{emp.fireDate ? fmtDate(emp.fireDate) : '—'}</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'attendance' && <StubTab />}
        {tab === 'vacations' && <StubTab />}
        {tab === 'benefits' && <BenefitsTab employeeId={id} employeeName={emp.name} canEdit={canEdit} />}

        {tab === 'history' && (
          history === null ? <Spinner />
            : history.length === 0 ? <div style={{ color: 'var(--text-faint)', padding: 30, textAlign: 'center' }}>Изменений нет</div>
            : (
              <div className="history-list">
                {history.map(h => (
                  <div key={h.id} className="history-item">
                    <div className="history-time">{h.date} · {h.time}</div>
                    <div className="history-text" dangerouslySetInnerHTML={{ __html: h.text }} />
                    <div className="history-actor">{h.actor}</div>
                  </div>
                ))}
              </div>
            )
        )}
      </div>
    </div>
  );
}

function BenefitsTab({ employeeId, employeeName, canEdit }) {
  const [list, setList] = useState(null);
  const [allBenefits, setAllBenefits] = useState([]);
  const [showAdd, setShowAdd] = useState(false);

  const load = () => {
    api.get(`employees/${employeeId}/benefits`)
      .then(setList)
      .catch(() => setList([]));
  };

  useEffect(() => {
    load();
    if (canEdit) api.get('benefits').then(setAllBenefits).catch(() => {});
  }, [employeeId]);

  if (list === null) return <Spinner />;

  const handleRemove = async (id) => {
    if (!confirm('Снять эту льготу?')) return;
    try {
      await api.del('employee-benefits/' + id);
      load();
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 13, color: 'var(--text-dim)' }}>Назначено: {list.length}</div>
        <div style={{ flex: 1 }} />
        {canEdit && (
          <button className="btn primary" onClick={() => setShowAdd(true)}>
            <Ic.plus /> Назначить льготу
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>
          Льготы не назначены
        </div>
      ) : (
        <div className="benefits-list">
          {list.map(b => (
            <div className={'benefits-item' + (b.isActive ? '' : ' inactive')} key={b.id}>
              <div style={{ flex: 1 }}>
                <div className="benefits-name">{b.benefitName}</div>
                {b.benefitDescription && <div className="benefits-desc">{b.benefitDescription}</div>}
                <div className="benefits-dates">
                  {fmtDate(b.startDate)} — {b.endDate ? fmtDate(b.endDate) : 'бессрочно'}
                  {!b.isActive && <span className="tag neg" style={{ marginLeft: 8 }}>Истекла</span>}
                </div>
              </div>
              {canEdit && b.isActive && (
                <button className="icon-btn" title="Отозвать" onClick={() => handleRemove(b.id)}>
                  <Ic.trash />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <AssignBenefitModal
          lockedEmployeeId={employeeId}
          lockedEmployeeName={employeeName}
          benefits={allBenefits}
          existing={list}
          onClose={() => setShowAdd(false)}
          onSave={() => { setShowAdd(false); load(); }}
        />
      )}
    </div>
  );
}

function StubTab() {
  return (
    <div style={{ padding: 50, textAlign: 'center', color: 'var(--text-faint)' }}>
      <div style={{ fontSize: 16, marginBottom: 6 }}>В разработке</div>
      <div style={{ fontSize: 13 }}>Появится в следующих этапах</div>
    </div>
  );
}

window.PageEmployeeCard = PageEmployeeCard;
