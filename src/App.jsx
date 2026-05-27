import { useState } from 'react';
import { useConfig } from './hooks/useConfig';
import { I18nProvider } from './i18n/I18nContext';
import TopPage from './components/TopPage';
import TrainingSetup from './components/TrainingSetup';
import SimpleRT from './components/SimpleRT';
import ChoiceRT from './components/ChoiceRT';
import GoNoGo from './components/GoNoGo';
import FullTraining from './components/FullTraining';
import './App.css';

function Inner() {
  const [page, setPage] = useState('top');
  const [phase, setPhase] = useState('setup');
  const [trialsCount, setTrialsCount] = useState(null);
  const config = useConfig();

  if (!config) {
    return <div className="loading">Loading...</div>;
  }

  function navigate(target) {
    setPage(target);
    setPhase('setup');
    setTrialsCount(null);
  }

  function handleStart(count) {
    setTrialsCount(count);
    setPhase('training');
  }

  function handleReplayToSetup() {
    setPhase('setup');
    setTrialsCount(null);
  }

  function handleBack() {
    setPage('top');
  }

  if (page === 'top') {
    return <TopPage onNavigate={navigate} />;
  }

  if (phase === 'setup') {
    const defaultCounts = {
      simpleRT: config.simpleRT.trials,
      choiceRT: config.choiceRT.trials,
      goNoGo: config.goNoGo.rounds,
      fullTraining: config.simpleRT.trials,
    };
    return (
      <TrainingSetup
        training={page}
        defaultCount={defaultCounts[page]}
        onBack={handleBack}
        onStart={handleStart}
      />
    );
  }

  const n = trialsCount;

  if (page === 'simpleRT') {
    return (
      <SimpleRT
        config={{ ...config.simpleRT, trials: n }}
        onBack={handleBack}
        onReplay={handleReplayToSetup}
      />
    );
  }

  if (page === 'choiceRT') {
    return (
      <ChoiceRT
        config={{ ...config.choiceRT, trials: n, staticTrials: Math.min(config.choiceRT.staticTrials, Math.floor(n / 2)) }}
        onBack={handleBack}
        onReplay={handleReplayToSetup}
      />
    );
  }

  if (page === 'goNoGo') {
    return (
      <GoNoGo
        config={{ ...config.goNoGo, rounds: n }}
        onBack={handleBack}
        onReplay={handleReplayToSetup}
      />
    );
  }

  if (page === 'fullTraining') {
    const fullConfig = {
      simpleRT: { ...config.simpleRT, trials: n },
      choiceRT: { ...config.choiceRT, trials: n, staticTrials: Math.min(config.choiceRT.staticTrials, Math.floor(n / 2)) },
      goNoGo: { ...config.goNoGo, rounds: n },
    };
    return (
      <FullTraining
        config={fullConfig}
        onBack={handleBack}
        onReplay={handleReplayToSetup}
      />
    );
  }

  return null;
}

export default function App() {
  return (
    <I18nProvider>
      <Inner />
    </I18nProvider>
  );
}
