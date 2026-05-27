import { useI18n } from '../i18n/I18nContext';

export default function LightExerciseModal({ onClose }) {
  const { t } = useI18n();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Light Exercise</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="exercise-list">
            {t.exercises.map((ex, i) => (
              <div className="exercise-item" key={i}>
                <div className="exercise-number">{i + 1}</div>
                <div className="exercise-text">{ex.label}</div>
                <div className="exercise-count">{ex.count}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
