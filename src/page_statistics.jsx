function PageStatistics() {
  const [data, setData] = useState(null);

  const canExport = hasRole('admin', 'hr');

  useEffect(() => {
    api.get('statistics').then(setData).catch(console.error);
  }, []);

  const downloadExport = async () => {
    try {
      const r = await fetch('/api/statistics/export', {
        headers: {
          'Authorization': 'Bearer ' + window.SESSION.token,
          'X-CSRF-Token': window.SESSION.csrf,
        },
      });
      if (!r.ok) throw new Error('Ошибка экспорта');
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `statistics_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Не удалось скачать: ' + err.message);
    }
  };

  if (!data) return <Spinner />;

  const trend = data.weeklyTrend || [];
  const depts = data.departments || [];
  const leaders = data.leaders || [];
  const total = depts.reduce((s, d) => s + d.count, 0) || 1;

  const w = 720, h = 220;
  const pad = { l: 36, r: 16, t: 16, b: 24 };

  const xs = trend.map((_, i) => pad.l + i * (w - pad.l - pad.r) / Math.max(trend.length - 1, 1));
  const minP = trend.length > 1 ? Math.max(0, Math.min(...trend.map(t => t.present)) - 10) : 0;
  const maxP = trend.length > 1 ? Math.min(100, Math.max(...trend.map(t => t.present)) + 5) : 100;
  const rangeP = maxP - minP || 10;
  const ys = trend.map(t => pad.t + (maxP - t.present) / rangeP * (h - pad.t - pad.b));
  const yTicks = [maxP, Math.round(maxP - rangeP / 3), Math.round(maxP - 2 * rangeP / 3), minP];
  const linePath = trend.map((_, i) => `${i === 0 ? 'M' : 'L'}${xs[i]},${ys[i]}`).join(' ');
  const areaPath = trend.length > 0
    ? linePath + ` L${xs[xs.length - 1]},${h - pad.b} L${xs[0]},${h - pad.b} Z`
    : '';

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'];

  const activityRaw = data.activityByHour || [];
  const heatMap = {};
  for (const a of activityRaw) heatMap[a.dow + '_' + a.hour] = a.cnt;
  const heatMax = activityRaw.reduce((m, a) => Math.max(m, a.cnt), 0) || 1;
  const heatValue = (d, h) => {
    const cnt = heatMap[d + '_' + h] || 0;
    return cnt === 0 ? 0 : Math.round(cnt / heatMax * 100);
  };
  const heatCount = (d, h) => heatMap[d + '_' + h] || 0;

  const circ = 2 * Math.PI * 54;
  let cumOffset = 0;

  const colors = ['#e8b84a', '#5aa9ef', '#3fc17a', '#c58bd4', '#ef7c5a', '#5fc9c9', '#d4a374', '#b9c87a'];

  return (
    <div className="fade-in">
      <div className="toolbar">
        <div className="spacer" />
        {canExport && (
          <button className="btn" onClick={downloadExport}><Ic.download /> Экспорт отчёта</button>
        )}
      </div>

      <div className="attend-top" style={{ marginBottom: 16 }}>
        <div className="card stat">
          <div className="stat-label">Всего сотрудников</div>
          <div className="stat-value">{data.totalEmployees}</div>
          <div className="stat-meta">активных в системе</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Отпуск дней</div>
          <div className="stat-value">{data.vacDays}</div>
          <div className="stat-meta">использовано в этом году</div>
        </div>
        <div className="card stat">
          <div className="stat-label">На согласовании</div>
          <div className="stat-value">{data.vacPending}</div>
          <div className="stat-meta">заявок на отпуск</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Средние опоздания</div>
          <div className="stat-value">{data.avgLateMinutes}<span style={{ fontSize: 20, color: 'var(--text-dim)' }}> мин</span></div>
          <div className="stat-meta">за последние 30 дней</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card line-chart-card stats-wide">
          <div className="card-head">
            <div className="card-title">Динамика посещаемости</div>
            <div className="spacer" />
            <span className="tag accent">{trend.length} недель</span>
          </div>
          {trend.length > 1 ? (
            <div className="line-chart-wrap">
              <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
                <defs>
                  <linearGradient id="area-grad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 1, 2, 3].map(i => (
                  <line key={i} className="line-chart-grid"
                    x1={pad.l} x2={w - pad.r}
                    y1={pad.t + i * (h - pad.t - pad.b) / 3}
                    y2={pad.t + i * (h - pad.t - pad.b) / 3}
                  />
                ))}
                {yTicks.map((val, i) => (
                  <text key={i} className="line-chart-axis"
                    x={pad.l - 8} y={pad.t + i * (h - pad.t - pad.b) / 3 + 3}
                    textAnchor="end"
                  >{val}%</text>
                ))}
                <path d={areaPath} fill="url(#area-grad)" />
                <path d={linePath} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                {xs.map((x, i) => (
                  <g key={i}>
                    <circle cx={x} cy={ys[i]} r="3" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2">
                      <title>{`Неделя с ${trend[i].w}: ${trend[i].present}% присутствия${trend[i].presentEmployees != null ? ` (${trend[i].presentEmployees} чел.)` : ''}`}</title>
                    </circle>
                    <text className="line-chart-axis" x={x} y={h - 6} textAnchor="middle">{trend[i].w}</text>
                  </g>
                ))}
              </svg>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-faint)' }}>Недостаточно данных для графика</div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Активность по часам</div>
            <div className="spacer" />
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>% от пика · последние 30 дней</span>
          </div>
          <div>
            {days.map((d, di) => (
              <div key={d} className="heat-grid">
                <div className="heat-label">{d}</div>
                {hours.map(h => {
                  const v = heatValue(di, h);
                  const cnt = heatCount(di, h);
                  return (
                    <div
                      key={h}
                      className="heat-cell"
                      style={{ background: v === 0 ? 'var(--surface-2)' : `color-mix(in oklab, var(--accent) ${v}%, transparent)` }}
                      title={`${d} ${String(h).padStart(2,'0')}:00 — ${cnt} чел. (${v}% от пика)`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <div className="heat-hours-header">
            <span></span>
            {hours.filter(h => h % 4 === 0).map(h => <span key={h} style={{ gridColumn: 'span 4' }}>{h}:00</span>)}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Распределение по отделам</div>
          </div>
          <div className="donut-wrap">
            <svg viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="54" fill="none" strokeWidth="16" stroke="var(--surface-2)" />
              {depts.map((d, i) => {
                const frac = d.count / total;
                const dash = frac * circ;
                const offset = -cumOffset;
                cumOffset += dash;
                return (
                  <circle key={d.id} cx="70" cy="70" r="54"
                    fill="none" strokeWidth="16"
                    stroke={colors[i % colors.length]}
                    strokeDasharray={`${dash} ${circ}`}
                    strokeDashoffset={offset}
                  />
                );
              })}
            </svg>
            <div className="donut-legend">
              {depts.map((d, i) => (
                <div className="donut-legend-row" key={d.id}>
                  <span className="donut-swatch" style={{ background: colors[i % colors.length] }}></span>
                  <span>{d.name}</span>
                  <span className="val">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card stats-wide">
          <div className="card-head">
            <div className="card-title">Топ сотрудников по посещаемости</div>
            <div className="spacer" />
            <span className="tag">последние 30 дней</span>
          </div>
          {leaders.length > 0 ? (
            <div className="leader-list">
              {leaders.map((e, i) => (
                <div className="leader-row" key={e.id}>
                  <div className={'leader-rank ' + (i < 3 ? 'top' : '')}>#{i + 1}</div>
                  <div className="emp-avatar" style={{ background: avatarColor(e.id), width: 30, height: 30, fontSize: 11 }}>{initials(e.name)}</div>
                  <div>
                    <div className="leader-name">{e.name}</div>
                    <div className="leader-role">{e.role}</div>
                  </div>
                  <div className="leader-score">
                    {Number(e.score).toFixed(1)}%
                    <small>посещаемость</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-faint)' }}>Нет данных о посещаемости</div>
          )}
        </div>
      </div>
    </div>
  );
}

window.PageStatistics = PageStatistics;
