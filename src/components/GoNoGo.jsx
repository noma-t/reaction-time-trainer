import { useState, useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';
import StatsScreen from './StatsScreen';

export default function GoNoGo({ config, onBack, onComplete, onReplay, nextLabel }) {
  const { t } = useI18n();
  const [phase, setPhase] = useState('black');
  const [displayResult, setDisplayResult] = useState(null);
  const [statsData, setStatsData] = useState(null);

  const roundRef = useRef(0);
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

  function showResult(value) {
    setDisplayResult(value);
    setPhase('result');
    timerRef.current = setTimeout(() => {
      roundRef.current += 1;
      if (roundRef.current >= config.rounds) {
        finish();
      } else {
        startBlack();
      }
    }, config.resultDisplayMs);
  }

  function startBlack() {
    setPhase('black');
    const wait = config.waitMinMs + Math.random() * (config.waitMaxMs - config.waitMinMs);
    timerRef.current = setTimeout(pickColor, wait);
  }

  function pickColor() {
    const isBlue = Math.random() < 0.5;
    if (isBlue) {
      startTimeRef.current = null;
      setPhase('blue');
    } else {
      setPhase('red');
      timerRef.current = setTimeout(startBlack, config.colorDisplayMs);
    }
  }

  useEffect(() => {
    startBlack();
    return clear;
  }, []);

  useEffect(() => {
    if (phase !== 'blue') return;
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
    if (phase === 'black' || phase === 'result') return;

    if (phase === 'red') {
      clear();
      resultsRef.current.push('false-alarm');
      showResult('false-alarm');
      return;
    }

    if (phase === 'blue') {
      if (startTimeRef.current === null) return;
      clear();
      const rt = performance.now() - startTimeRef.current;
      resultsRef.current.push(rt);
      showResult(rt);
    }
  }

  function handleReplay() {
    roundRef.current = 0;
    resultsRef.current = [];
    setStatsData(null);
    startBlack();
  }

  if (phase === 'stats') {
    return (
      <StatsScreen
        title={t.go_no_go_results}
        results={statsData}
        onReplay={onComplete ? undefined : (onReplay || handleReplay)}
        onBack={onBack}
        onNext={onComplete ? () => onComplete(statsData) : undefined}
        nextLabel={nextLabel || t.next}
      />
    );
  }

  const bgClass =
    phase === 'blue' ? 'training-blue-bg'
    : phase === 'red' ? 'training-red-bg'
    : 'training-black';

  return (
    <div className={`training-screen ${bgClass}`} onMouseDown={handleClick}>
      {phase === 'result' && (
        <div className={`result-text ${displayResult === null || displayResult === 'false-alarm' ? 'fail' : ''}`}>
          {typeof displayResult === 'number'
            ? `${displayResult.toFixed(2)}ms`
            : 'Fail'}
        </div>
      )}
      {phase === 'black' && (
        <div className="training-hint">{t.wait}</div>
      )}
      <div className="training-counter">
        {roundRef.current + 1} / {config.rounds}
      </div>
    </div>
  );
}
