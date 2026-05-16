function PageChangelog({ search }) {
  const [entries, setEntries] = useState(null);
  const [filter, setFilter] = useState('all');

  const load = () => {
    api.get('changelog?limit=200').then(setEntries).catch(console.error);
  };

  useEffect(() => { load(); }, []);

  const kinds = [
    { id: 'all', label: 'Все' },
    { id: 'create', label: 'Создание' },
    { id: 'edit', label: 'Редактирование' },
    { id: 'delete', label: 'Удаление' },
    { id: 'approve', label: 'Согласование' },
  ];

  const kindIcons = { create: 'plus', edit: 'edit', delete: 'trash', approve: 'check' };

  const filtered = (entries || []).filter(e => {
    if (filter !== 'all' && e.kind !== filter) return false;
    if (search && !e.text.toLowerCase().includes(search.toLowerCase()) && !e.actor.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const counts = {};
  (entries || []).forEach(e => { counts[e.kind] = (counts[e.kind] || 0) + 1; });

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="log-filter-bar">
          {kinds.map(k => (
            <button key={k.id} className={'filter-chip ' + (filter === k.id ? 'on' : '')} onClick={() => setFilter(k.id)}>
              {k.label} <span style={{ opacity: 0.6 }}>{k.id === 'all' ? (entries || []).length : (counts[k.id] || 0)}</span>
            </button>
          ))}
        </div>
        <div className="spacer" />
        <button className="btn" onClick={load}><Ic.history /> Обновить</button>
      </div>

      {!entries ? <Spinner /> : (
        <div className="log-entries">
          {filtered.map((e, i) => {
            const Icon = Ic[kindIcons[e.kind]] || Ic.edit;
            return (
              <div className="log-entry" key={e.id || i}>
                <div className="log-time">
                  <div>{e.date}</div>
                  <div style={{ color: 'var(--text-faint)' }}>{e.time}</div>
                </div>
                <div className={'log-icon ' + e.kind}><Icon /></div>
                <div>
                  <div className="log-text" dangerouslySetInnerHTML={{ __html: e.text }} />
                  <div className="log-meta">{e.meta}</div>
                </div>
                <div className="log-actor">{e.actor}</div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-faint)' }}>
              Записей не найдено
            </div>
          )}
        </div>
      )}
    </div>
  );
}

window.PageChangelog = PageChangelog;
