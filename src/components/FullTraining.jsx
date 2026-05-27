import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import SimpleRT from './SimpleRT';
import ChoiceRT from './ChoiceRT';
import GoNoGo from './GoNoGo';
import BarChart from './BarChart';

function calcStats(results) {
  const times = results.filter(r => typeof r === 'number');
  if (times.length === 0) return { avg: null, best: null, worst: null, fails: results.length };
  return {
    avg: times.reduce((a, b) => a + b, 0) / times.length,
    best: Math.min(...times),
    worst: Math.max(...times),
    fails: results.length - times.length,
  };
}

function fmt(ms) {
  if (ms === null) return '--';
  return ms.toFixed(2) + 'ms';
}

export default function FullTraining({ config, onBack, onReplay }) {
  const { t } = useI18n();
  const [step, setStep] = useState('simpleRT');
  const [simpleResults, setSimpleResults] = useState(null);
  const [goNoGoResults, setGoNoGoResults] = useState(null);

  if (step === 'simpleRT') {
    return (
      <SimpleRT
        config={config.simpleRT}
        onBack={onBack}
        nextLabel={t.next_choice}
        onComplete={results => {
          setSimpleResults(results);
          setStep('choiceRT');
        }}
      />
    );
  }

  if (step === 'choiceRT') {
    return (
      <ChoiceRT
        config={config.choiceRT}
        onBack={onBack}
        nextLabel={t.next_go}
        onComplete={() => setStep('goNoGo')}
      />
    );
  }

  if (step === 'goNoGo') {
    return (
      <GoNoGo
        config={config.goNoGo}
        onBack={onBack}
        nextLabel={t.view_summary}
        onComplete={results => {
          setGoNoGoResults(results);
          setStep('summary');
        }}
      />
    );
  }

  if (step === 'summary') {
    const sStats = calcStats(simpleResults);
    const gStats = calcStats(goNoGoResults);

    return (
      <div className="summary-screen">
        <h2>{t.training_complete}</h2>

        <div className="summary-blocks">
          <div className="summary-block">
            <h3>Simple RT</h3>
            <div className="summary-stats">
              <div className="summary-stat">
                <div className="summary-stat-label">{t.average}</div>
                <div className="summary-stat-value">{fmt(sStats.avg)}</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">{t.best}</div>
                <div className="summary-stat-value">{fmt(sStats.best)}</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">{t.fails}</div>
                <div className="summary-stat-value">{sStats.fails}</div>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <BarChart results={simpleResults} />
            </div>
          </div>

          <div className="summary-block">
            <h3>Choice RT</h3>
            <p className="summary-choice">{t.visual_drill}</p>
          </div>

          <div className="summary-block">
            <h3>Go / No Go</h3>
            <div className="summary-stats">
              <div className="summary-stat">
                <div className="summary-stat-label">{t.average}</div>
                <div className="summary-stat-value">{fmt(gStats.avg)}</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">{t.best}</div>
                <div className="summary-stat-value">{fmt(gStats.best)}</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">{t.fails}</div>
                <div className="summary-stat-value">{gStats.fails}</div>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <BarChart results={goNoGoResults} />
            </div>
          </div>
        </div>

        <div className="stats-actions">
          <button className="btn btn-ghost" onClick={onBack}>{t.back_to_top}</button>
          <button className="btn btn-primary" onClick={onReplay || (() => {
            setSimpleResults(null);
            setGoNoGoResults(null);
            setStep('simpleRT');
          })}>
            {t.replay_full}
          </button>
        </div>
      </div>
    );
  }

  return null;
}
