import { useI18n } from '../i18n/I18nContext';
import BarChart from './BarChart';

function calcStats(results) {
  const times = results.filter(r => typeof r === 'number');
  if (times.length === 0) return { avg: null, best: null, worst: null, fails: results.length };
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  return {
    avg,
    best: Math.min(...times),
    worst: Math.max(...times),
    fails: results.length - times.length,
  };
}

function fmt(ms) {
  if (ms === null) return '--';
  return ms.toFixed(2) + 'ms';
}

export default function StatsScreen({ title, results, onReplay, onBack, onNext, nextLabel }) {
  const { t } = useI18n();
  const stats = calcStats(results);

  return (
    <div className="stats-screen">
      <div className="stats-inner">
        <div className="stats-header">
          <h2>{title}</h2>
          <p>
            {results.length - stats.fails} / {results.length} {t.successful}
          </p>
        </div>

        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-card-label">{t.average}</div>
            <div className="stat-card-value">{fmt(stats.avg)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">{t.best}</div>
            <div className="stat-card-value success">{fmt(stats.best)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">{t.worst}</div>
            <div className="stat-card-value">{fmt(stats.worst)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">{t.fails}</div>
            <div className={`stat-card-value ${stats.fails > 0 ? 'fail-count' : ''}`}>
              {stats.fails}
            </div>
          </div>
        </div>

        <div className="chart-container">
          <h3>{t.reaction_times}</h3>
          <BarChart results={results} />
        </div>

        <div className="stats-actions">
          {onBack && (
            <button className="btn btn-ghost" onClick={onBack}>
              {t.back_to_top}
            </button>
          )}
          {onReplay && (
            <button className="btn btn-secondary" onClick={onReplay}>
              {t.replay}
            </button>
          )}
          {onNext && (
            <button className="btn btn-primary" onClick={onNext}>
              {nextLabel || t.next}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
