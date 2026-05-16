function PageNotifications({ notifs, setNotifs }) {
  const [filter, setFilter] = useState('all');

  const kindIcons = { warn: 'warn', info: 'bell', pos: 'check', neg: 'close' };

  const visible = notifs.filter(n => {
    if (filter === 'unread') return n.unread;
    if (filter === 'read') return !n.unread;
    return true;
  });

  const unreadCount = notifs.filter(n => n.unread).length;

  const markAll = () => {
    api.patch('notifications/read-all').then(() => {
      setNotifs(notifs.map(n => ({ ...n, unread: false })));
    });
  };

  const toggle = (id) => {
    const n = notifs.find(x => x.id === id);
    if (!n) return;
    if (n.unread) {
      api.patch('notifications/' + id + '/read').then(() => {
        setNotifs(notifs.map(x => x.id === id ? { ...x, unread: false } : x));
      });
    } else {
      setNotifs(notifs.map(x => x.id === id ? { ...x, unread: true } : x));
    }
  };

  return (
    <div className="fade-in" style={{ maxWidth: 820 }}>
      <div className="toolbar">
        <div className="pill-switch">
          <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>Все {notifs.length}</button>
          <button className={filter === 'unread' ? 'on' : ''} onClick={() => setFilter('unread')}>Непрочитанные {unreadCount}</button>
          <button className={filter === 'read' ? 'on' : ''} onClick={() => setFilter('read')}>Прочитанные</button>
        </div>
        <div className="spacer" />
        <button className="btn" onClick={markAll} disabled={unreadCount === 0} style={{ opacity: unreadCount === 0 ? 0.5 : 1 }}>
          <Ic.check /> Прочитать все
        </button>
      </div>

      <div className="notif-list">
        {visible.map(n => {
          const Icon = Ic[kindIcons[n.kind]] || Ic.bell;
          return (
            <div key={n.id} className={'notif-item ' + (n.unread ? 'unread' : '')} onClick={() => toggle(n.id)}>
              <div className={'notif-icon ' + n.kind}><Icon /></div>
              <div>
                <div className="notif-title">{n.title}</div>
                <div className="notif-body">{n.body}</div>
              </div>
              <div className="notif-time">{n.time}</div>
            </div>
          );
        })}
        {visible.length === 0 && (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-faint)' }}>
            Нет уведомлений в этой категории
          </div>
        )}
      </div>
    </div>
  );
}

window.PageNotifications = PageNotifications;
