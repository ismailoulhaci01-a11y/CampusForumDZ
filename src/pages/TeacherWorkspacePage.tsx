import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchAcademicTree } from '../services/academicService';
import { listMyAnnouncements } from '../services/announcementService';
import type { AcademicModule, Announcement } from '../types/models';
import { EmptyState, formatTimestamp, LoadingState, primaryBtnCls } from '../components/ui';

export function TeacherWorkspacePage() {
  const { t, lang, isRtl } = useLanguage();
  const { profile, isAdmin, isTeacher } = useAuth();
  const [modules, setModules] = useState<AcademicModule[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile || (!isTeacher && !isAdmin)) {
      setLoading(false);
      return;
    }
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [tree, mine] = await Promise.all([
          fetchAcademicTree(false),
          listMyAnnouncements(profile!.uid),
        ]);
        if (!active) return;
        const assigned = isAdmin
          ? tree.modules
          : tree.modules.filter((m) => profile!.assignedModuleIds.includes(m.id));
        setModules(assigned);
        setAnnouncements(mine);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAdmin, isTeacher, profile]);

  if (!isTeacher && !isAdmin) {
    return <EmptyState title={t.accessRestricted} description={t.accessRestrictedBody} />;
  }
  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t.teacherTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.teacherSubtitle}</p>
        </div>
        <Link to="/announcements" className={primaryBtnCls}>
          <Megaphone className="w-4 h-4" aria-hidden="true" />
          <span>{t.newAnnouncement}</span>
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">{t.assignedTeachers}</h2>
        {modules.length === 0 ? (
          <EmptyState title={t.teacherNoModules} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((m) => (
              <Link
                key={m.id}
                to={`/modules/${m.id}`}
                className="bg-white border border-slate-200 rounded-xl p-5 hover:border-brand-700/60 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="font-mono text-xs text-slate-500">{m.code}</p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">
                    {lang === 'ar' ? m.nameAr : m.nameEn}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-700">
                  <span>{t.openModule}</span>
                  <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">{t.navAnnouncements}</h2>
        {announcements.length === 0 ? (
          <p className="text-sm text-slate-500">{t.noAnnouncements}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {announcements.map((a) => (
              <div key={a.id} className="py-3 flex flex-wrap justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-500">
                    {a.scopeLabel} · {a.status} · {formatTimestamp(a.createdAt, lang)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
