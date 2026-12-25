import { doc, getDoc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildSearchTokens } from '../lib/search';
import type { UserProfile } from '../types/models';
import { recordAuditLog } from './auditService';

/**
 * Explicit, Admin-only fictional pilot seed data.
 * Never executes automatically on mount; clearly marked as fictional demo data.
 */
export async function seedFictionalPilotData(admin: UserProfile): Promise<{ alreadySeeded: boolean }> {
  const sentinelRef = doc(db, 'universities', 'uni_pilot_demo');
  try {
    const existing = await getDoc(sentinelRef);
    if (existing.exists()) {
      return { alreadySeeded: true };
    }

    const batch = writeBatch(db);
    const ts = serverTimestamp();

    batch.set(sentinelRef, {
      nameEn: 'Pilot University of Technology (Fictional)',
      nameAr: 'جامعة التكنولوجيا التجريبية (بيانات وهمية)',
      code: 'PUT-DEMO',
      city: 'Algiers',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'faculties', 'fac_pilot_cs'), {
      universityId: 'uni_pilot_demo',
      nameEn: 'Faculty of Exact Sciences & Computing',
      nameAr: 'كلية العلوم الدقيقة والإعلام الآلي',
      code: 'FESC',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'departments', 'dept_pilot_info'), {
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      nameEn: 'Department of Computer Science',
      nameAr: 'قسم الإعلام الآلي',
      code: 'INFO',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'academicYears', 'yr_pilot_l2'), {
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      nameEn: '2nd Year Licence (L2)',
      nameAr: 'السنة الثانية ليسانس (L2)',
      code: 'L2',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'semesters', 'sem_pilot_s3'), {
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      nameEn: 'Semester 3 (S3)',
      nameAr: 'السداسي الثالث (S3)',
      code: 'S3',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'modules', 'mod_pilot_algo'), {
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      semesterId: 'sem_pilot_s3',
      nameEn: 'Algorithms & Data Structures',
      nameAr: 'الخوارزميات وهياكل البيانات',
      code: 'ALGO3',
      descriptionEn: 'Complexity analysis, linked lists, trees, sorting, and recursive problem solving.',
      descriptionAr: 'تحليل التعقيد الزمني، القوائم المترابطة، الأشجار، الفرز والحلول التكرارية.',
      teacherIds: [],
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'modules', 'mod_pilot_db'), {
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      semesterId: 'sem_pilot_s3',
      nameEn: 'Relational Databases',
      nameAr: 'قواعد البيانات العلائقية',
      code: 'BDD3',
      descriptionEn: 'ER modeling, normalization, SQL querying, indexing, and transactions.',
      descriptionAr: 'النمذجة، التطبيع، استعلامات SQL، الفهرسة والمعاملات.',
      teacherIds: [],
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    batch.set(doc(db, 'modules', 'mod_pilot_os'), {
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      semesterId: 'sem_pilot_s3',
      nameEn: 'Operating Systems',
      nameAr: 'أنظمة التشغيل',
      code: 'SE3',
      descriptionEn: 'Processes, scheduling, memory management, deadlocks, and file systems.',
      descriptionAr: 'العمليات، الجدولة، إدارة الذاكرة، الجمود ونظام الملفات.',
      teacherIds: [],
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    await batch.commit();

    // Sample questions (separate writes so doc count stays crisp and modular)
    const q1Title = 'How do we analyze the time complexity of merge sort recursion?';
    await setDoc(doc(db, 'questions', 'q_pilot_algo_1'), {
      authorId: admin.uid,
      authorName: admin.displayName.slice(0, 80),
      authorRole: admin.role,
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      semesterId: 'sem_pilot_s3',
      moduleId: 'mod_pilot_algo',
      moduleCode: 'ALGO3',
      moduleNameEn: 'Algorithms & Data Structures',
      moduleNameAr: 'الخوارزميات وهياكل البيانات',
      title: q1Title,
      body: 'Could someone explain step by step why T(n) = 2T(n/2) + n simplifies to O(n log n) using the recursion tree method instead of only quoting the Master Theorem?',
      tags: ['recursion', 'complexity', 'sorting'],
      searchTokens: buildSearchTokens(q1Title, ['recursion', 'complexity', 'sorting'], 'ALGO3'),
      status: 'published',
      acceptedAnswerId: '',
      answerCount: 0,
      createdAt: ts,
      updatedAt: ts,
    });

    const q2Title = 'ما الفرق بين الشكل الطبيعي الثاني (2NF) والثالث (3NF) في قواعد البيانات؟';
    await setDoc(doc(db, 'questions', 'q_pilot_db_1'), {
      authorId: admin.uid,
      authorName: admin.displayName.slice(0, 80),
      authorRole: admin.role,
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      semesterId: 'sem_pilot_s3',
      moduleId: 'mod_pilot_db',
      moduleCode: 'BDD3',
      moduleNameEn: 'Relational Databases',
      moduleNameAr: 'قواعد البيانات العلائقية',
      title: q2Title,
      body: 'أواجه صعوبة في التمييز بين الاعتماد الوظيفي الجزئي والاعتماد الوظيفي المتعدي أثناء حل التمرين الثالث في الأعمال الموجهة. هل يمكن توضيح بمثال عملي؟',
      tags: ['normalization', 'تطبيع', 'sql'],
      searchTokens: buildSearchTokens(q2Title, ['normalization', 'تطبيع', 'sql'], 'BDD3'),
      status: 'published',
      acceptedAnswerId: '',
      answerCount: 0,
      createdAt: ts,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'announcements', 'ann_pilot_1'), {
      title: 'Welcome to the CampusForum DZ Pilot / مرحباً بكم في النسخة التجريبية',
      body: 'This sample announcement demonstrates the official notice channel reserved for teachers and administrators. All demo academic entries in this environment are fictional and intended solely for testing.',
      authorId: admin.uid,
      authorName: admin.displayName.slice(0, 80),
      authorRole: 'admin',
      universityId: 'uni_pilot_demo',
      facultyId: 'fac_pilot_cs',
      departmentId: 'dept_pilot_info',
      academicYearId: 'yr_pilot_l2',
      semesterId: 'sem_pilot_s3',
      moduleId: '',
      scopeLabel: 'PUT-DEMO · L2 S3',
      status: 'published',
      publishedAt: ts,
      startsAt: '',
      endsAt: '',
      createdAt: ts,
      updatedAt: ts,
    });

    await recordAuditLog({
      actorRole: 'admin',
      action: 'seed_pilot_data',
      targetType: 'system',
      targetId: 'uni_pilot_demo',
      summary: 'Seeded fictional academic pilot hierarchy, 3 modules, 2 bilingual questions, and 1 announcement.',
    });

    return { alreadySeeded: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedFictionalPilotData');
  }
}
