import { useState, useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';
import StatsScreen from './StatsScreen';

export default function SimpleRT({ config, onBack, onComplete, onReplay, nextLabel }) {
  const { t } = useI18n();
  const [phase, setPhase] = useState('black');
  const [displayResult, setDisplayResult] = useState(null);
  const [statsData, setStatsData] = useState(null);

  const trialRef = useRef(0);
  const resultsRef = useRef([]);
  const startTimeRef = useRef(null);
  const timerRef = useRef(null);
  const rafRef = useRef(null);

  function clear() {
    cancelAnimationFrame(rafRef.current);
    clearTimeout(timerRef.current);
  }

  function finish() {
    setStatsData([...resultsRef.current]);
    setPhase('stats');
  }

  function showResult(rt) {
    setDisplayResult(rt);
    setPhase('result');
    timerRef.current = setTimeout(() => {
      trialRef.current += 1;
      if (trialRef.current >= config.trials) {
        finish();
      } else {
        startBlack();
      }
    }, config.resultDisplayMs);
  }

  function startGo() {
    startTimeRef.current = null;
    setPhase('go');
  }

  function startBlack() {
    setPhase('black');
    const wait = config.waitMinMs + Math.random() * (config.waitMaxMs - config.waitMinMs);
    timerRef.current = setTimeout(startGo, wait);
  }

  useEffect(() => {
    startBlack();
    return clear;
  }, []);

  useEffect(() => {
    if (phase !== 'go') return;
    let goTimeoutId;
    rafRef.current = requestAnimationFrame(() => {
      startTimeRef.current = performance.now();
      goTimeoutId = setTimeout(() => {
        resultsRef.current.push(null);
        showResult(null);
      }, config.timeoutMs);
      timerRef.current = goTimeoutId;
    });
    return () => {
      cancelAnimationFrame(rafRef.current);
      clearTimeout(goTimeoutId);
    };
  }, [phase]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        clear();
        onBack();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  function handleClick() {
    if (phase !== 'go' || startTimeRef.current === null) return;
    clear();
    const rt = performance.now() - startTimeRef.current;
    resultsRef.current.push(rt);
    showResult(rt);
  }

  function handleReplay() {
    trialRef.current = 0;
    resultsRef.current = [];
    setStatsData(null);
    startBlack();
  }

  if (phase === 'stats') {
    return (
      <StatsScreen
        title={t.simple_rt_results}
        results={statsData}
        onReplay={onComplete ? undefined : (onReplay || handleReplay)}
        onBack={onBack}
        onNext={onComplete ? () => onComplete(statsData) : undefined}
        nextLabel={nextLabel || t.next}
      />
    );
  }

  return (
    <div
      className={`training-screen ${
        phase === 'go' ? 'training-go' : 'training-black'
      }`}
      onMouseDown={handleClick}
    >
      {phase === 'result' && (
        <div className={`result-text ${displayResult === null ? 'fail' : ''}`}>
          {displayResult !== null ? `${displayResult.toFixed(2)}ms` : 'Fail'}
        </div>
      )}
      {phase === 'black' && (
        <div className="training-hint">{t.tap_green}</div>
      )}
      <div className="training-counter">
        {trialRef.current + 1} / {config.trials}
      </div>
    </div>
  );
}
