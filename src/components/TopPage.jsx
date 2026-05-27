import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import LightExerciseModal from './LightExerciseModal';

function IconFlash() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function IconGrid() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  );
}

function IconEye() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconLayers() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

function IconActivity() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

export default function TopPage({ onNavigate }) {
  const [showModal, setShowModal] = useState(false);
  const { lang, switchLang, t } = useI18n();

  return (
    <div className="top-page">
      <div className="top-header">
        <h1>Reaction Trainer</h1>
        <p>{t.tagline}</p>
      </div>

      <div className="top-nav">
        <div className="nav-row-3">
          <button className="nav-card" onClick={() => onNavigate('simpleRT')}>
            <div className="nav-card-icon blue"><IconFlash /></div>
            <div className="nav-card-text">
              <h3>Simple RT</h3>
              <p>{t.simple_rt_desc}</p>
            </div>
          </button>

          <button className="nav-card" onClick={() => onNavigate('choiceRT')}>
            <div className="nav-card-icon green"><IconEye /></div>
            <div className="nav-card-text">
              <h3>Choice RT</h3>
              <p>{t.choice_rt_desc}</p>
            </div>
          </button>

          <button className="nav-card" onClick={() => onNavigate('goNoGo')}>
            <div className="nav-card-icon red"><IconGrid /></div>
            <div className="nav-card-text">
              <h3>Go / No Go</h3>
              <p>{t.go_no_go_desc}</p>
            </div>
          </button>
        </div>

        <div className="nav-row-2">
          <button className="nav-card" onClick={() => onNavigate('fullTraining')}>
            <div className="nav-card-icon purple"><IconLayers /></div>
            <div className="nav-card-text">
              <h3>Full Training</h3>
              <p>{t.full_training_desc}</p>
            </div>
          </button>

          <button className="nav-card" onClick={() => setShowModal(true)}>
            <div className="nav-card-icon yellow"><IconActivity /></div>
            <div className="nav-card-text">
              <h3>{t.light_exercise}</h3>
              <p>{t.light_exercise_desc}</p>
            </div>
          </button>
        </div>
      </div>

      <div className="top-footer">
        <div className="lang-toggle">
          <button
            className={`lang-btn${lang === 'en' ? ' active' : ''}`}
            onClick={() => switchLang('en')}
          >
            EN
          </button>
          <button
            className={`lang-btn${lang === 'ja' ? ' active' : ''}`}
            onClick={() => switchLang('ja')}
          >
            JA
          </button>
        </div>
      </div>

      {showModal && <LightExerciseModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
