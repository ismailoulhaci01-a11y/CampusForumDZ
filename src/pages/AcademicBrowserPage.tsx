import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchAcademicTree, type AcademicTreeData } from '../services/academicService';
import { EmptyState, LoadingState } from '../components/ui';

export function AcademicBrowserPage() {
  const { t, lang, isRtl } = useLanguage();
  const [tree, setTree] = useState<AcademicTreeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUni, setSelectedUni] = useState('');
  const [selectedFac, setSelectedFac] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSem, setSelectedSem] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchAcademicTree(false);
        if (!active) return;
        setTree(data);
        if (data.universities.length > 0) setSelectedUni(data.universities[0].id);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState />;
  if (!tree || tree.universities.length === 0) {
    return <EmptyState title={t.academicTitle} description={t.dashNoModules} />;
  }

  const faculties = tree.faculties.filter((f) => !selectedUni || f.universityId === selectedUni);
  const departments = tree.departments.filter(
    (d) => (!selectedUni || d.universityId === selectedUni) && (!selectedFac || d.facultyId === selectedFac)
  );
  const years = tree.years.filter(
    (y) => (!selectedDept || y.departmentId === selectedDept) && (!selectedFac || y.facultyId === selectedFac)
  );
  const semesters = tree.semesters.filter(
    (s) => (!selectedYear || s.academicYearId === selectedYear) && (!selectedDept || s.departmentId === selectedDept)
  );
  const modules = tree.modules.filter(
    (m) =>
      (!selectedUni || m.universityId === selectedUni) &&
      (!selectedFac || m.facultyId === selectedFac) &&
      (!selectedDept || m.departmentId === selectedDept) &&
      (!selectedYear || m.academicYearId === selectedYear) &&
      (!selectedSem || m.semesterId === selectedSem)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.academicTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.academicSubtitle}</p>
      </div>

      {/* Hierarchy Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <label htmlFor="ab-uni" className="block text-xs font-medium text-slate-600 mb-1">
            {t.allUniversities}
          </label>
          <select
            id="ab-uni"
            value={selectedUni}
            onChange={(e) => {
              setSelectedUni(e.target.value);
              setSelectedFac('');
              setSelectedDept('');
              setSelectedYear('');
              setSelectedSem('');
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">—</option>
            {tree.universities.map((u) => (
              <option key={u.id} value={u.id}>
                {lang === 'ar' ? u.nameAr : u.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ab-fac" className="block text-xs font-medium text-slate-600 mb-1">
            {t.allFaculties}
          </label>
          <select
            id="ab-fac"
            value={selectedFac}
            onChange={(e) => {
              setSelectedFac(e.target.value);
              setSelectedDept('');
              setSelectedYear('');
              setSelectedSem('');
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">—</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {lang === 'ar' ? f.nameAr : f.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ab-dept" className="block text-xs font-medium text-slate-600 mb-1">
            {t.allDepartments}
          </label>
          <select
            id="ab-dept"
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setSelectedYear('');
              setSelectedSem('');
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {lang === 'ar' ? d.nameAr : d.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ab-yr" className="block text-xs font-medium text-slate-600 mb-1">
            {t.allYears}
          </label>
          <select
            id="ab-yr"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setSelectedSem('');
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">—</option>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {lang === 'ar' ? y.nameAr : y.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ab-sem" className="block text-xs font-medium text-slate-600 mb-1">
            {t.allSemesters}
          </label>
          <select
            id="ab-sem"
            value={selectedSem}
            onChange={(e) => setSelectedSem(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">—</option>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {lang === 'ar' ? s.nameAr : s.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Modules List */}
      {modules.length === 0 ? (
        <EmptyState title={t.noItemsInLevel} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((mod) => {
            const dept = tree.departments.find((d) => d.id === mod.departmentId);
            const yr = tree.years.find((y) => y.id === mod.academicYearId);
            const sem = tree.semesters.find((s) => s.id === mod.semesterId);
            return (
              <Link
                key={mod.id}
                to={`/modules/${mod.id}`}
                className="bg-white border border-slate-200 rounded-xl p-6 hover:border-brand-700/60 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">{mod.code}</span>
                    {yr && <span>· {yr.code}</span>}
                    {sem && <span>· {sem.code}</span>}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {lang === 'ar' ? mod.nameAr : mod.nameEn}
                  </h2>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {lang === 'ar' ? mod.descriptionAr : mod.descriptionEn}
                  </p>
                  {dept && (
                    <p className="text-xs text-slate-400">
                      {lang === 'ar' ? dept.nameAr : dept.nameEn}
                    </p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700">
                  <span>{t.openModule}</span>
                  <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
