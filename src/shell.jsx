const { useState, useEffect, useRef } = React;

const ROLE_RU = {
  admin: 'Администратор',
  hr: 'Кадровик',
  manager: 'Руководитель',
  employee: 'Сотрудник',
};

function userInitials(name) {
  return (name || '')
    .split(' ').filter(Boolean).slice(0, 2)
    .map(s => s[0]).join('').toUpperCase() || '?';
}

function BrandLogo({ className = '' }) {
  return (
    <div className={'brand-logo-wrap ' + className} role="img" aria-label="Русский Свет">
      <img src="logo.svg" alt="" className="brand-logo brand-logo-base" />
      <img src="logo.svg" alt="" aria-hidden="true" className="brand-logo brand-logo-light-layer" />
    </div>
  );
}

function Sidebar({ page, onNav, notifCount, onLogout }) {
  const session = window.SESSION;
  const userName = (session && session.user && session.user.name) || 'Гость';
  const roles = (session && session.roles) || [];
  const roleLabel = ROLE_RU[roles[0]] || '—';

  const allGroups = [
    { title: 'Главное', items: [
      { id: 'dashboard', label: hasRole('employee') && !hasRole('admin', 'hr', 'manager') ? 'Мой кабинет' : 'Дашборд', icon: 'dashboard', roles: ['admin', 'hr', 'manager', 'employee'] },
    ]},
    { title: 'Персонал', items: [
      { id: 'employees', label: 'Сотрудники', icon: 'users', roles: ['admin', 'hr', 'manager'] },
      { id: 'departments', label: 'Отделы', icon: 'building', roles: ['admin', 'hr'] },
      { id: 'positions', label: 'Должности', icon: 'briefcase', roles: ['admin', 'hr'] },
      { id: 'benefits', label: 'Льготы', icon: 'box', roles: ['admin', 'hr'] },
    ]},
    { title: 'Учёт', items: [
      { id: 'attendance', label: 'Посещение', icon: 'clock', roles: ['admin', 'hr', 'manager'] },
      { id: 'vacations', label: 'Отпуска', icon: 'calendar', roles: ['admin', 'hr', 'manager'] },
    ]},
    { title: 'Мой кабинет', items: [
      { id: 'my_profile', label: 'Моя карточка', icon: 'users', roles: ['employee', 'manager', 'hr', 'admin'] },
      { id: 'my_vacations', label: 'Мои отпуска', icon: 'calendar', roles: ['employee', 'manager', 'hr', 'admin'] },
      { id: 'my_benefits', label: 'Мои льготы', icon: 'box', roles: ['employee', 'manager', 'hr', 'admin'] },
    ]},
    { title: 'Аналитика', items: [
      { id: 'statistics', label: 'Статистика', icon: 'chart', roles: ['admin', 'hr'] },
      { id: 'changelog', label: 'Журнал изменений', icon: 'history', roles: ['admin', 'hr'] },
    ]},
    { title: 'Система', items: [
      { id: 'notifications', label: 'Уведомления', icon: 'bell', badge: notifCount, roles: ['admin', 'hr', 'manager', 'employee'] },
      { id: 'users', label: 'Пользователи', icon: 'users', roles: ['admin'] },
    ]},
  ];

  const groups = allGroups
    .map(g => ({
      ...g,
      items: g.items.filter(it => (it.roles || []).some(r => hasRole(r))),
    }))
    .filter(g => g.items.length > 0);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <BrandLogo />
        <div className="brand-sub">HR Контроль · Система управления</div>
      </div>

      <nav className="nav">
        {groups.map(g => (
          <div key={g.title} className="nav-group">
            <div className="nav-group-title">{g.title}</div>
            {g.items.map(it => {
              const Icon = Ic[it.icon];
              return (
                <button
                  key={it.id}
                  className={'nav-item ' + (page === it.id ? 'active' : '')}
                  onClick={() => onNav(it.id)}
                >
                  <span className="nav-icon"><Icon /></span>
                  <span className="nav-label">{it.label}</span>
                  {it.badge ? <span className="nav-badge">{it.badge}</span> : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="avatar">{userInitials(userName)}</div>
        <div className="user-info">
          <div className="user-name">{userName}</div>
          <div className="user-role">{roleLabel}</div>
        </div>
        <button className="sidebar-logout" onClick={onLogout} title="Выйти" aria-label="Выйти">
          <Ic.logout />
        </button>
      </div>
    </aside>
  );
}

function Topbar({ title, search, setSearch, theme, toggleTheme, onBell, notifCount, onLogout }) {
  return (
    <header className="topbar">
      <div className="page-title">{title}</div>
      <div className="topbar-spacer" />
      <div className="search">
        <span className="search-icon"><Ic.search /></span>
        <input
          type="text"
          placeholder="Поиск сотрудника, отдела…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      <button className="icon-btn" onClick={toggleTheme} title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}>
        {theme === 'dark' ? <Ic.sun /> : <Ic.moon />}
      </button>
      <button className="icon-btn" onClick={onBell} title="Уведомления" style={{ position: 'relative' }}>
        <Ic.bell />
        {notifCount > 0 && <span className="notif-dot" />}
      </button>
      <button className="icon-btn mobile-logout" onClick={onLogout} title="Выйти" aria-label="Выйти">
        <Ic.logout />
      </button>
    </header>
  );
}

function Spinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, color: 'var(--text-faint)' }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
        <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
        <path d="M12 2a10 10 0 0 1 10 10" stroke="var(--accent)"/>
      </svg>
    </div>
  );
}

window.Sidebar = Sidebar;
window.Topbar = Topbar;
window.Spinner = Spinner;
window.BrandLogo = BrandLogo;
