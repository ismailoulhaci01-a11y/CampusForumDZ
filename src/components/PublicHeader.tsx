import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark, primaryBtnCls } from './ui';

export function PublicHeader() {
  const { t, toggleLang } = useLanguage();
  const { firebaseUser } = useAuth();

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto h-full px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span>{t.brand}</span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Primary">
          <a href="/#structure" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            {t.navHierarchy}
          </a>
          <a href="/#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            {t.navFeatures}
          </a>
          <a href="/#trust" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            {t.navSecurity}
          </a>
          <button
            type="button"
            onClick={toggleLang}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.langSwitch}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="md:hidden text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.langSwitch}
          </button>
          <Link to={firebaseUser ? '/dashboard' : '/auth'} className={primaryBtnCls}>
            {firebaseUser ? t.navEnterApp : t.navSignIn}
          </Link>
        </div>
      </div>
    </header>
  );
}
