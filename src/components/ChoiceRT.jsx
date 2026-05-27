import { useState, useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';

function generateTrial(config) {
  const { baseMin, baseMax, spread, numberCountMin, numberCountMax } = config;
  const count = numberCountMin + Math.floor(Math.random() * (numberCountMax - numberCountMin + 1));

  const base = baseMin + Math.floor(Math.random() * (baseMax - baseMin + 1));
  const lo = base - spread;
  const hi = base + spread;

  const maxIdx = Math.floor(Math.random() * count);
  const nums = Array.from({ length: count }, (_, i) => {
    if (i === maxIdx) return hi;
    return lo + Math.floor(Math.random() * (hi - lo));
  });

  const maxIndices = new Set([maxIdx]);
  const positions = nums.map(() => ({
    x: 8 + Math.random() * 80,
    y: 8 + Math.random() * 80,
  }));

  return { nums, maxIndices, positions };
}

function generateVelocities(count) {
  return Array.from({ length: count }, () => {
    const speed = 0.08 + Math.random() * 0.14;
    const angle = Math.random() * Math.PI * 2;
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
  });
}

function newTrialState(config) {
  const t = generateTrial(config);
  return { trial: t, positions: t.positions, vels: generateVelocities(t.nums.length) };
}

export default function ChoiceRT({ config, onBack, onComplete, onReplay, nextLabel }) {
  const { t } = useI18n();
  const [trialIndex, setTrialIndex] = useState(0);
  const [phase, setPhase] = useState('display');
  const [{ trial, positions }, setTrialState] = useState(() => {
    const s = generateTrial(config);
    return { trial: s, positions: s.positions };
  });
  const [done, setDone] = useState(false);

  const velRef = useRef(generateVelocities(trial.nums.length));
  const animRef = useRef(null);
  const isMoving = trialIndex >= config.staticTrials;

  useEffect(() => {
    if (!isMoving || phase !== 'display') {
      cancelAnimationFrame(animRef.current);
      return;
    }

    let running = true;
    function frame() {
      if (!running) return;
      setTrialState(prev => ({
        ...prev,
        positions: prev.positions.map((pos, i) => {
          const vel = velRef.current[i];
          if (!vel) return pos;
          let { x, y } = pos;
          let { vx, vy } = vel;
          x += vx;
          y += vy;
          if (x < 5 || x > 90) { vx = -vx; x = Math.max(5, Math.min(90, x)); }
          if (y < 5 || y > 90) { vy = -vy; y = Math.max(5, Math.min(90, y)); }
          velRef.current[i] = { vx, vy };
          return { x, y };
        }),
      }));
      animRef.current = requestAnimationFrame(frame);
    }
    animRef.current = requestAnimationFrame(frame);
    return () => { running = false; cancelAnimationFrame(animRef.current); };
  }, [isMoving, phase]);

  useEffect(() => {
    if (phase !== 'display') return;
    const timer = setTimeout(() => {
      cancelAnimationFrame(animRef.current);
      setPhase('answer');
    }, config.displayMs);
    return () => clearTimeout(timer);
  }, [phase, trialIndex]);

  useEffect(() => {
    if (phase !== 'answer') return;
    const timer = setTimeout(() => {
      const next = trialIndex + 1;
      if (next >= config.trials) {
        setDone(true);
      } else {
        const s = newTrialState(config);
        velRef.current = s.vels;
        setTrialState({ trial: s.trial, positions: s.positions });
        setTrialIndex(next);
        setPhase('display');
      }
    }, config.answerDisplayMs);
    return () => clearTimeout(timer);
  }, [phase, trialIndex]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        cancelAnimationFrame(animRef.current);
        onBack();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  function handleReplay() {
    const s = newTrialState(config);
    velRef.current = s.vels;
    setTrialState({ trial: s.trial, positions: s.positions });
    setTrialIndex(0);
    setDone(false);
    setPhase('display');
  }

  if (done) {
    return (
      <div className="completion-screen">
        <div className="completion-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2>Choice RT Complete</h2>
        <p>{t.choice_rt_complete_desc(config.trials)}</p>
        <div className="stats-actions">
          <button className="btn btn-ghost" onClick={onBack}>{t.back_to_top}</button>
          <button className="btn btn-secondary" onClick={onReplay || handleReplay}>{t.replay}</button>
          {onComplete && (
            <button className="btn btn-primary" onClick={onComplete}>{nextLabel || t.next}</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="choice-screen">
      <div className="choice-progress">
        {trialIndex + 1} / {config.trials}
        {isMoving && <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.3)' }}>{t.moving}</span>}
      </div>

      {trial.nums.map((num, i) => {
        const pos = positions[i];
        if (!pos) return null;
        const isMax = trial.maxIndices.has(i);
        const fadeOut = phase === 'answer' && !isMax;
        return (
          <div
            key={i}
            className={`choice-number${fadeOut ? ' fade-out' : ''}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          >
            {num}
          </div>
        );
      })}

      <div className="choice-phase-label">
        {phase === 'display' ? t.find_largest : ''}
      </div>
    </div>
  );
}
