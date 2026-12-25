import { Link } from 'react-router-dom';
import { ArrowRight, BookMarked, CheckCircle2, Megaphone, ShieldCheck, Users } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { primaryBtnCls, secondaryBtnCls } from '../components/ui';

export function LandingPage() {
  const { t, isRtl } = useLanguage();
  const { firebaseUser } = useAuth();

  const features = [
    { title: t.feature1Title, body: t.feature1Body, Icon: ShieldCheck },
    { title: t.feature2Title, body: t.feature2Body, Icon: BookMarked },
    { title: t.feature3Title, body: t.feature3Body, Icon: Megaphone },
    { title: t.feature4Title, body: t.feature4Body, Icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-medium text-brand-700 tracking-wide">{t.heroKicker}</p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15]">
                {t.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {t.heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={firebaseUser ? '/dashboard' : '/auth'} className={primaryBtnCls}>
                  <span>{firebaseUser ? t.navEnterApp : t.heroPrimaryCta}</span>
                  <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
                </Link>
                <a href="#structure" className={secondaryBtnCls}>
                  {t.heroSecondaryCta}
                </a>
              </div>
            </div>

            {/* Clean Typographic Hierarchy Preview Panel */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8">
              <p className="text-xs font-medium text-slate-500 mb-4">{t.hierarchyTitle}</p>
              <ol className="space-y-3">
                {t.hierarchySteps.map((step, idx) => (
                  <li key={step} className="flex items-center gap-3 text-sm">
                    <span className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-700 font-mono text-xs tabular-nums flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-slate-900">{step}</span>
                    {idx < t.hierarchySteps.length - 1 && (
                      <span className="ms-auto text-xs text-slate-400">↓</span>
                    )}
                  </li>
                ))}
              </ol>
              <div className="mt-6 pt-5 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" aria-hidden="true" />
                <span>{t.tagline}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Academic Hierarchy Overview */}
        <section id="structure" className="max-w-6xl mx-auto px-6 py-16">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">{t.hierarchyTitle}</h2>
            <p className="mt-2 text-base text-slate-600 leading-relaxed">{t.hierarchyDesc}</p>
          </div>
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {t.hierarchySteps.map((label, i) => (
              <div key={label} className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="font-mono text-xs text-slate-400 tabular-nums">0{i + 1}</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="bg-white border-y border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">{t.featuresTitle}</h2>
            <div className="mt-10 grid md:grid-cols-2 gap-x-12 gap-y-10">
              {features.map(({ title, body, Icon }) => (
                <div key={title} className="flex gap-4">
                  <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust & Pilot Scope */}
        <section id="trust" className="max-w-6xl mx-auto px-6 py-16">
          <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-4xl">
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">{t.securityTitle}</h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">{t.securityBody}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/auth" className={primaryBtnCls}>
                {t.heroPrimaryCta}
              </Link>
              <Link to="/academic" className={secondaryBtnCls}>
                {t.navAcademic}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>{t.brand} · 2026–2027</span>
          <span>{t.tagline}</span>
        </div>
      </footer>
    </div>
  );
}
