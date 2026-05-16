function PageDepartments({ search }) {
  const [depts, setDepts] = useState(null);
  const [tree, setTree] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [view, setView] = useState('cards');
  const [showAdd, setShowAdd] = useState(false);

  const canEdit = hasRole('admin', 'hr');

  const load = () => {
    api.get('departments').then(setDepts).catch(console.error);
    api.get('departments?tree=1').then(setTree).catch(() => setTree([]));
    api.get('employees').then(setEmployees).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  if (!depts) return <Spinner />;

  const filtered = depts.filter(d => !search || d.name.toLowerCase().includes(search.toLowerCase()));

  const handleDelete = async (d) => {
    if (!confirm(`Удалить отдел «${d.name}»?`)) return;
    try {
      await api.del('departments/' + d.id);
      load();
    } catch (err) {
      alert(err.error || 'Ошибка удаления');
    }
  };

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="card-title">
          {filtered.length} отделов · {filtered.reduce((s, d) => s + d.count, 0)} сотрудников
        </div>
        <div className="spacer" />
        <div className="pill-switch">
          <button className={view === 'cards' ? 'on' : ''} onClick={() => setView('cards')}>Карточки</button>
          <button className={view === 'tree' ? 'on' : ''} onClick={() => setView('tree')}>Дерево</button>
        </div>
        {canEdit && (
          <button className="btn primary" onClick={() => setShowAdd(true)}>
            <Ic.plus /> Добавить отдел
          </button>
        )}
      </div>

      {view === 'cards' && (
        <div className="dept-grid">
          {filtered.map(d => {
            const Icon = Ic[d.icon] || Ic.building;
            const members = employees.filter(e => e.dept === d.id).slice(0, 5);
            const pct = d.target > 0 ? Math.round(d.count / d.target * 100) : 100;
            return (
              <div className="card dept-card" key={d.id}>
                <div className="dept-card-head">
                  <div className="dept-icon" style={{ background: d.color + '22', color: d.color }}><Icon /></div>
                  <div style={{ flex: 1 }}>
                    <div className="dept-name-big">{d.name}</div>
                    <div className="dept-lead">Руководитель: {d.lead || '—'}</div>
                  </div>
                  {canEdit && (
                    <button className="icon-btn" title="Удалить" onClick={() => handleDelete(d)}>
                      <Ic.trash />
                    </button>
                  )}
                </div>

                <div className="dept-stats">
                  <div>
                    <div className="dept-stat-num">{d.count}</div>
                    <div className="dept-stat-lbl">Сотрудников</div>
                  </div>
                  <div>
                    <div className="dept-stat-num" style={{ color: pct >= 100 ? 'var(--pos)' : 'var(--accent)' }}>{pct}%</div>
                    <div className="dept-stat-lbl">Укомплектованность</div>
                  </div>
                  <div>
                    <div className="dept-stat-num">{Math.max(0, d.target - d.count)}</div>
                    <div className="dept-stat-lbl">Вакансий</div>
                  </div>
                </div>

                <div className="dept-roster">
                  {members.map(m => (
                    <div key={m.id} className="emp-avatar" style={{ background: avatarColor(m.id) }} title={m.name}>
                      {initials(m.name)}
                    </div>
                  ))}
                  {d.count > 5 && <span className="more">+{d.count - 5} ещё</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'tree' && (
        <div className="card">
          {tree === null ? <Spinner /> : tree.length === 0
            ? <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>Нет отделов</div>
            : <DeptTree nodes={tree} />}
        </div>
      )}

      {showAdd && (
        <AddDeptModal
          depts={depts}
          employees={employees}
          onClose={() => setShowAdd(false)}
          onSave={() => { setShowAdd(false); load(); }}
        />
      )}
    </div>
  );
}

function DeptTree({ nodes }) {
  const [open, setOpen] = useState(() => {
    const initial = {};
    nodes.forEach(n => { initial[n.id] = true; });
    return initial;
  });

  const toggle = (id) => setOpen(o => ({ ...o, [id]: !o[id] }));

  return (
    <div className="dept-tree">
      {nodes.map(n => (
        <DeptTreeNode key={n.id} node={n} open={open} toggle={toggle} depth={0} />
      ))}
    </div>
  );
}

function DeptTreeNode({ node, open, toggle, depth }) {
  const hasChildren = node.children && node.children.length > 0;
  const isOpen = !!open[node.id];

  return (
    <div>
      <div
        className={'dept-tree-node' + (hasChildren ? ' has-children' : '')}
        style={{ paddingLeft: 10 + depth * 20 }}
        onClick={() => hasChildren && toggle(node.id)}
      >
        <span className={'dept-tree-toggle' + (hasChildren ? '' : ' empty') + (isOpen ? ' open' : '')}>
          {hasChildren ? <Ic.chevron_right /> : null}
        </span>
        <span className="dept-icon-small" style={{ background: node.color + '22', color: node.color }}>
          {(Ic[node.icon] || Ic.building)()}
        </span>
        <span className="dept-tree-name">{node.name}</span>
        <span className="dept-tree-count">({node.count} чел.)</span>
        {node.lead && <span className="dept-tree-lead">· {node.lead}</span>}
      </div>
      {hasChildren && isOpen && node.children.map(c => (
        <DeptTreeNode key={c.id} node={c} open={open} toggle={toggle} depth={depth + 1} />
      ))}
    </div>
  );
}

function AddDeptModal({ depts, employees, onClose, onSave }) {
  const [f, setF] = useState({ name: '', description: '', parent_id: '', head_id: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    if (!f.name.trim() || saving) return;
    setError('');
    setSaving(true);
    api.post('departments', f).then(
      () => onSave(),
      err => { setError(err.error || 'Ошибка'); setSaving(false); }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">Новый отдел</div>
          <button className="close-btn" onClick={onClose}><Ic.close /></button>
        </div>
        <div className="field">
          <label>Название *</label>
          <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Например: Аналитика" />
        </div>
        <div className="field">
          <label>Описание</label>
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Чем занимается отдел..." />
        </div>
        <div className="field">
          <label>Родительский отдел</label>
          <select value={f.parent_id} onChange={e => setF({ ...f, parent_id: e.target.value })}>
            <option value="">— нет (отдел верхнего уровня) —</option>
            {(depts || []).filter(d => d.is_active).map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Руководитель</label>
          <select value={f.head_id} onChange={e => setF({ ...f, head_id: e.target.value })}>
            <option value="">— не назначен —</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>

        {error && <div className="wizard-error">{error}</div>}

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={!f.name.trim() || saving} onClick={submit}>
            {saving ? 'Сохранение…' : 'Создать'}
          </button>
        </div>
      </div>
    </div>
  );
}

window.PageDepartments = PageDepartments;
