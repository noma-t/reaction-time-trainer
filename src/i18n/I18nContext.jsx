import { createContext, useContext, useState, useEffect } from 'react';
import translations from './translations.js';

const I18nContext = createContext(null);

function detectLang() {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  if (urlLang === 'ja' || urlLang === 'en') return urlLang;
  const browserLang = (navigator.language || '').toLowerCase();
  return browserLang.startsWith('ja') ? 'ja' : 'en';
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(detectLang);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('lang')) {
      params.set('lang', lang);
      window.history.replaceState(null, '', '?' + params.toString());
    }
  }, []);

  function switchLang(newLang) {
    setLang(newLang);
    const params = new URLSearchParams(window.location.search);
    params.set('lang', newLang);
    window.history.pushState(null, '', '?' + params.toString());
  }

  return (
    <I18nContext.Provider value={{ lang, switchLang, t: translations[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
