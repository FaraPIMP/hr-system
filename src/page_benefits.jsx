function PageBenefits({ search }) {
  const [list, setList] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  const canEdit = hasRole('admin', 'hr');

  const load = () => {
    api.get('benefits').then(setList).catch(console.error);
    if (canEdit) {
      api.get('employees').then(setEmployees).catch(() => {});
    }
  };

  useEffect(() => { load(); }, []);

  if (!list) return <Spinner />;

  const filtered = list.filter(b =>
    !search ||
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    (b.description || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (b) => {
    if (!confirm(`Удалить льготу «${b.name}»?`)) return;
    try {
      await api.del('benefits/' + b.id);
      load();
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="card-title">Льготы · {filtered.length}</div>
        <div className="spacer" />
        {canEdit && (
          <button className="btn primary" onClick={() => setShowAdd(true)}>
            <Ic.plus /> Добавить льготу
          </button>
        )}
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>
            Льгот нет
          </div>
        ) : (
          <table className="att-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Описание</th>
                <th style={{ width: 140 }}>Активных назначений</th>
                {canEdit && <th style={{ width: 220 }}></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b.id}>
                  <td><b>{b.name}</b></td>
                  <td style={{ color: 'var(--text-dim)' }}>{b.description || '—'}</td>
                  <td>{b.activeCount}</td>
                  {canEdit && (
                    <td>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn" onClick={() => setAssignTarget(b)} title="Назначить сотруднику">
                          <Ic.plus /> Назначить
                        </button>
                        <button className="icon-btn" title="Редактировать" onClick={() => setEditTarget(b)}><Ic.edit /></button>
                        <button className="icon-btn" title="Удалить" onClick={() => handleDelete(b)}><Ic.trash /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <BenefitModal
          onClose={() => setShowAdd(false)}
          onSave={() => { setShowAdd(false); load(); }}
        />
      )}
      {editTarget && (
        <BenefitModal
          benefit={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={() => { setEditTarget(null); load(); }}
        />
      )}
      {assignTarget && (
        <AssignBenefitModal
          lockedBenefitId={assignTarget.id}
          lockedBenefitName={assignTarget.name}
          employees={employees}
          onClose={() => setAssignTarget(null)}
          onSave={() => { setAssignTarget(null); load(); }}
        />
      )}
    </div>
  );
}

function BenefitModal({ benefit, onClose, onSave }) {
  const isEdit = !!benefit;
  const [f, setF] = useState({
    name: benefit ? benefit.name : '',
    description: benefit ? (benefit.description || '') : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    if (!f.name.trim() || saving) return;
    setError('');
    setSaving(true);
    const req = isEdit
      ? api.patch('benefits/' + benefit.id, f)
      : api.post('benefits', f);
    req.then(
      () => onSave(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">{isEdit ? 'Редактирование льготы' : 'Новая льгота'}</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>
        <div className="field">
          <label>Название *</label>
          <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Например: ДМС" autoFocus />
        </div>
        <div className="field">
          <label>Описание</label>
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Кратко о льготе..." />
        </div>
        {error && <div className="wizard-error">{error}</div>}
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={!f.name.trim() || saving} onClick={submit}>
            {saving ? 'Сохранение…' : (isEdit ? 'Сохранить' : 'Создать')}
          </button>
        </div>
      </div>
    </div>
  );
}

function AssignBenefitModal({
  lockedEmployeeId, lockedEmployeeName,
  lockedBenefitId, lockedBenefitName,
  benefits, employees, existing,
  onClose, onSave,
}) {
  const [f, setF] = useState({
    employee_id: lockedEmployeeId || '',
    benefit_id: lockedBenefitId || '',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  let availableBenefits = benefits || [];
  if (lockedEmployeeId && existing) {
    const activeIds = new Set(existing.filter(b => b.isActive).map(b => b.benefitId));
    availableBenefits = availableBenefits.filter(b => !activeIds.has(b.id));
  }

  const valid = f.employee_id && f.benefit_id && f.start_date;

  const submit = () => {
    if (!valid || saving) return;
    setError('');
    setSaving(true);
    const body = {
      benefit_id: f.benefit_id,
      start_date: f.start_date,
      end_date: f.end_date || null,
    };
    api.post(`employees/${f.employee_id}/benefits`, body).then(
      () => onSave(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">Назначить льготу</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>

        <div className="field">
          <label>Сотрудник *</label>
          {lockedEmployeeId ? (
            <input value={lockedEmployeeName || ('ID ' + lockedEmployeeId)} disabled />
          ) : (
            <select value={f.employee_id} onChange={e => setF({ ...f, employee_id: e.target.value })} autoFocus>
              <option value="">— выберите —</option>
              {(employees || []).map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
          )}
        </div>

        <div className="field">
          <label>Льгота *</label>
          {lockedBenefitId ? (
            <input value={lockedBenefitName || ('ID ' + lockedBenefitId)} disabled />
          ) : (
            <select value={f.benefit_id} onChange={e => setF({ ...f, benefit_id: e.target.value })} autoFocus={!!lockedEmployeeId}>
              <option value="">— выберите —</option>
              {availableBenefits.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
          {lockedEmployeeId && availableBenefits.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 4 }}>
              Все доступные льготы уже назначены
            </div>
          )}
        </div>

        <div className="field-row">
          <div className="field">
            <label>Дата начала *</label>
            <input type="date" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })} />
          </div>
          <div className="field">
            <label>Дата окончания</label>
            <input type="date" value={f.end_date} onChange={e => setF({ ...f, end_date: e.target.value })} placeholder="бессрочно" />
          </div>
        </div>

        {error && <div className="wizard-error">{error}</div>}

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={!valid || saving} onClick={submit}>
            {saving ? 'Сохранение…' : 'Назначить'}
          </button>
        </div>
      </div>
    </div>
  );
}

window.PageBenefits = PageBenefits;
window.AssignBenefitModal = AssignBenefitModal;
