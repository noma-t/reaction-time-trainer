import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';

const PRESET_COUNTS = [1, 3, 5, 10, 15, 20];

const TITLES = {
  simpleRT: 'Simple RT',
  choiceRT: 'Choice RT',
  goNoGo: 'Go / No Go',
  fullTraining: 'Full Training',
};

export default function TrainingSetup({ training, defaultCount, onBack, onStart }) {
  const { t } = useI18n();
  const [isCustom, setIsCustom] = useState(!PRESET_COUNTS.includes(defaultCount));
  const [selected, setSelected] = useState(PRESET_COUNTS.includes(defaultCount) ? defaultCount : 10);
  const [customValue, setCustomValue] = useState(String(defaultCount));

  function handlePreset(n) {
    setSelected(n);
    setIsCustom(false);
  }

  function handleCustomClick() {
    setIsCustom(true);
  }

  function handleCustomChange(e) {
    setCustomValue(e.target.value);
  }

  function getCount() {
    if (isCustom) {
      const n = parseInt(customValue, 10);
      if (!n || n < 1) return 1;
      return Math.min(n, 100);
    }
    return selected;
  }

  return (
    <div className="setup-screen">
      <div className="setup-inner">
        <div className="setup-header">
          <h2>{TITLES[training]}</h2>
          <p>{t.setup_desc[training]}</p>
        </div>

        <div className="setup-count">
          <div className="setup-count-label">{t.rounds_label}</div>
          <div className="count-options">
            {PRESET_COUNTS.map(n => (
              <button
                key={n}
                className={`count-btn${!isCustom && selected === n ? ' active' : ''}`}
                onClick={() => handlePreset(n)}
              >
                {n}
              </button>
            ))}
            {isCustom ? (
              <input
                className="count-btn count-btn-input active"
                type="number"
                min="1"
                max="100"
                value={customValue}
                onChange={handleCustomChange}
                autoFocus
              />
            ) : (
              <button
                className="count-btn"
                onClick={handleCustomClick}
              >
                {t.custom}
              </button>
            )}
          </div>
        </div>

        <div className="setup-actions">
          <button className="btn btn-ghost" onClick={onBack}>{t.back_to_top}</button>
          <button className="btn btn-primary" onClick={() => onStart(getCount())}>{t.start}</button>
        </div>
      </div>
    </div>
  );
}
