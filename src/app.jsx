const PAGE_TITLES = {
  dashboard: 'Дашборд',
  employees: 'Сотрудники',
  departments: 'Отделы',
  positions: 'Должности',
  benefits: 'Льготы',
  attendance: 'Посещение',
  vacations: 'Отпуска',
  my_vacations: 'Мои отпуска',
  my_benefits: 'Мои льготы',
  my_profile: 'Моя карточка',
  statistics: 'Статистика',
  changelog: 'Журнал изменений',
  notifications: 'Уведомления',
  users: 'Управление пользователями',
};

function App() {
  const [session, setSession] = useState(window.SESSION || null);
  const [page, setPage] = useState(() => localStorage.getItem('hr-page') || 'dashboard');
  const [search, setSearch] = useState('');
  const [notifs, setNotifs] = useState([]);
  const [tweaks, setTweaks] = useState({
    theme: localStorage.getItem('hr-theme') || (window.TWEAK_DEFAULTS && window.TWEAK_DEFAULTS.theme) || 'dark',
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tweaks.theme);
    localStorage.setItem('hr-theme', tweaks.theme);
  }, [tweaks]);

  useEffect(() => {
    localStorage.setItem('hr-page', page);
    setSearch('');
  }, [page]);

  useEffect(() => {
    if (!session) {
      localStorage.removeItem('hr-page');
      setPage('dashboard');
      setNotifs([]);
      return;
    }
    api.get('notifications').then(setNotifs).catch(() => {});
    const timer = setInterval(() => {
      api.get('notifications').then(setNotifs).catch(() => {});
    }, 60000);
    return () => clearInterval(timer);
  }, [session]);

  if (!session) {
    return <PageLogin onLogin={(s) => setSession(s)} />;
  }

  const unreadCount = notifs.filter(n => n.unread).length;
  const roles = session.roles || [];
  const employeeOnly = roles.includes('employee') && !roles.some(r => ['admin', 'hr', 'manager'].includes(r));

  const updateTweaks = (t) => {
    setTweaks(t);
    document.documentElement.setAttribute('data-theme', t.theme);
  };

  const logout = async () => {
    try { await api.post('auth/logout', {}); } catch (_) {}
    setAppSession(null);
    setSession(null);
  };

  let pageEl = null;
  switch (page) {
    case 'dashboard':     pageEl = employeeOnly ? <EmployeeDashboard onNav={setPage} /> : <PageDashboard onNav={setPage} />; break;
    case 'employees':     pageEl = <PageEmployees search={search} />; break;
    case 'departments':   pageEl = <PageDepartments search={search} />; break;
    case 'positions':     pageEl = <PagePositions search={search} />; break;
    case 'benefits':      pageEl = <PageBenefits search={search} />; break;
    case 'attendance':    pageEl = <PageAttendance search={search} />; break;
    case 'vacations':     pageEl = <PageVacations />; break;
    case 'my_vacations':  pageEl = <PageMyVacations />; break;
    case 'my_benefits':   pageEl = <PageMyBenefits />; break;
    case 'my_profile':    pageEl = session.user && session.user.employeeId
      ? <PageEmployeeCard id={session.user.employeeId} onBack={() => setPage('dashboard')} />
      : <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Учётная запись не привязана к сотруднику.</div>; break;
    case 'statistics':    pageEl = <PageStatistics />; break;
    case 'changelog':     pageEl = <PageChangelog search={search} />; break;
    case 'notifications': pageEl = <PageNotifications notifs={notifs} setNotifs={setNotifs} />; break;
    case 'users':         pageEl = <PageUsers />; break;
    default:              pageEl = employeeOnly ? <EmployeeDashboard onNav={setPage} /> : <PageDashboard onNav={setPage} />;
  }

  return (
    <div className="app">
      <Sidebar page={page} onNav={setPage} notifCount={unreadCount} onLogout={logout} />
      <div className="main">
        <Topbar
          title={employeeOnly && page === 'dashboard' ? 'Мой кабинет' : PAGE_TITLES[page]}
          search={search}
          setSearch={setSearch}
          theme={tweaks.theme}
          toggleTheme={() => updateTweaks({ ...tweaks, theme: tweaks.theme === 'dark' ? 'light' : 'dark' })}
          onBell={() => setPage('notifications')}
          notifCount={unreadCount}
          onLogout={logout}
        />
        <div className="content" key={page}>
          {pageEl}
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
