function PagePositions({ search }) {
  const [list, setList] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const canEdit = hasRole('admin', 'hr');

  const load = () => {
    api.get('positions').then(setList).catch(console.error);
  };

  useEffect(() => { load(); }, []);

  if (!list) return <Spinner />;

  const filtered = list.filter(p =>
    !search ||
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    (p.description || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (p) => {
    if (!confirm(`Удалить должность «${p.title}»?`)) return;
    try {
      await api.del('positions/' + p.id);
      load();
    } catch (err) {
      alert(err.error || 'Ошибка');
    }
  };

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="card-title">Должности · {filtered.length}</div>
        <div className="spacer" />
        {canEdit && (
          <button className="btn primary" onClick={() => setShowAdd(true)}>
            <Ic.plus /> Добавить должность
          </button>
        )}
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>
            Должностей нет
          </div>
        ) : (
          <table className="att-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Описание</th>
                <th style={{ width: 120 }}>Сотрудников</th>
                {canEdit && <th style={{ width: 100 }}></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id}>
                  <td><b>{p.title}</b></td>
                  <td style={{ color: 'var(--text-dim)' }}>{p.description || '—'}</td>
                  <td>{p.employeeCount}</td>
                  {canEdit && (
                    <td>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="icon-btn" title="Редактировать" onClick={() => setEditTarget(p)}><Ic.edit /></button>
                        <button className="icon-btn" title="Удалить" onClick={() => handleDelete(p)}><Ic.trash /></button>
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
        <PositionModal
          onClose={() => setShowAdd(false)}
          onSave={() => { setShowAdd(false); load(); }}
        />
      )}
      {editTarget && (
        <PositionModal
          position={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={() => { setEditTarget(null); load(); }}
        />
      )}
    </div>
  );
}

function PositionModal({ position, onClose, onSave }) {
  const isEdit = !!position;
  const [f, setF] = useState({
    title: position ? position.title : '',
    description: position ? (position.description || '') : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    if (!f.title.trim() || saving) return;
    setError('');
    setSaving(true);
    const req = isEdit
      ? api.patch('positions/' + position.id, f)
      : api.post('positions', f);
    req.then(
      () => onSave(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">{isEdit ? 'Редактирование должности' : 'Новая должность'}</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>
        <div className="field">
          <label>Название *</label>
          <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="Например: Старший разработчик" autoFocus />
        </div>
        <div className="field">
          <label>Описание</label>
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Кратко об обязанностях..." />
        </div>
        {error && <div className="wizard-error">{error}</div>}
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={!f.title.trim() || saving} onClick={submit}>
            {saving ? 'Сохранение…' : (isEdit ? 'Сохранить' : 'Создать')}
          </button>
        </div>
      </div>
    </div>
  );
}

window.PagePositions = PagePositions;
