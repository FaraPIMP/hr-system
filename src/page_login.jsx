function PageLogin({ onLogin }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!login.trim() || !password) {
      setError('Введите логин и пароль');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ login: login.trim(), password }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error || 'Ошибка входа');
        setLoading(false);
        return;
      }
      const session = {
        token: data.token,
        user: data.user,
        roles: data.roles || [],
        csrf: data.csrf,
        permissions: data.permissions || [],
      };
      setAppSession(session);
      onLogin(session);
    } catch (err) {
      setError('Сервер недоступен');
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <BrandLogo className="login-logo" />
          <div className="brand-sub" style={{ marginTop: 4 }}>Вход в систему</div>
        </div>

        <div className="field">
          <label>Логин</label>
          <input
            type="text"
            autoFocus
            value={login}
            onChange={e => setLogin(e.target.value)}
            placeholder="Введите логин"
          />
        </div>

        <div className="field">
          <label>Пароль</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        {error && <div className="login-error">{error}</div>}

        <button type="submit" className="btn primary" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          {loading ? 'Вход…' : 'Войти'}
        </button>
      </form>
    </div>
  );
}

window.PageLogin = PageLogin;
