import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  academicYearSchema,
  departmentSchema,
  facultySchema,
  generateSafeId,
  moduleSchema,
  semesterSchema,
  universitySchema,
} from '../lib/validation';
import type {
  AcademicModule,
  AcademicYear,
  Department,
  Faculty,
  Semester,
  University,
} from '../types/models';
import { recordAuditLog } from './auditService';

export interface AcademicTreeData {
  universities: University[];
  faculties: Faculty[];
  departments: Department[];
  years: AcademicYear[];
  semesters: Semester[];
  modules: AcademicModule[];
}

async function listCollection<T>(colName: string, includeInactive: boolean): Promise<T[]> {
  try {
    const q = includeInactive
      ? query(collection(db, colName), limit(100))
      : query(collection(db, colName), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T & { id: string }, 'id'>) }) as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function fetchAcademicTree(includeInactive = false): Promise<AcademicTreeData> {
  const [universities, faculties, departments, years, semesters, modules] = await Promise.all([
    listCollection<University>('universities', includeInactive),
    listCollection<Faculty>('faculties', includeInactive),
    listCollection<Department>('departments', includeInactive),
    listCollection<AcademicYear>('academicYears', includeInactive),
    listCollection<Semester>('semesters', includeInactive),
    listCollection<AcademicModule>('modules', includeInactive),
  ]);
  return { universities, faculties, departments, years, semesters, modules };
}

export async function getModuleById(moduleId: string): Promise<AcademicModule | null> {
  try {
    const snap = await getDoc(doc(db, 'modules', moduleId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<AcademicModule, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `modules/${moduleId}`);
  }
}

export async function createUniversity(input: Omit<University, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const parsed = universitySchema.parse(input);
  const id = generateSafeId('uni');
  try {
    await setDoc(doc(db, 'universities', id), {
      ...parsed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'create_university',
      targetType: 'university',
      targetId: id,
      summary: `Created university ${parsed.code} (${parsed.nameEn})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `universities/${id}`);
  }
}

export async function createFaculty(input: Omit<Faculty, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const parsed = facultySchema.parse(input);
  const id = generateSafeId('fac');
  try {
    await setDoc(doc(db, 'faculties', id), {
      ...parsed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'create_faculty',
      targetType: 'faculty',
      targetId: id,
      summary: `Created faculty ${parsed.code} (${parsed.nameEn})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `faculties/${id}`);
  }
}

export async function createDepartment(input: Omit<Department, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const parsed = departmentSchema.parse(input);
  const id = generateSafeId('dept');
  try {
    await setDoc(doc(db, 'departments', id), {
      ...parsed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'create_department',
      targetType: 'department',
      targetId: id,
      summary: `Created department ${parsed.code} (${parsed.nameEn})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `departments/${id}`);
  }
}

export async function createAcademicYear(input: Omit<AcademicYear, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const parsed = academicYearSchema.parse(input);
  const id = generateSafeId('yr');
  try {
    await setDoc(doc(db, 'academicYears', id), {
      ...parsed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'create_academic_year',
      targetType: 'academicYear',
      targetId: id,
      summary: `Created academic year ${parsed.code}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `academicYears/${id}`);
  }
}

export async function createSemester(input: Omit<Semester, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const parsed = semesterSchema.parse(input);
  const id = generateSafeId('sem');
  try {
    await setDoc(doc(db, 'semesters', id), {
      ...parsed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'create_semester',
      targetType: 'semester',
      targetId: id,
      summary: `Created semester ${parsed.code}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `semesters/${id}`);
  }
}

export async function createModule(
  input: Omit<AcademicModule, 'id' | 'teacherIds' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const parsed = moduleSchema.parse(input);
  const id = generateSafeId('mod');
  try {
    await setDoc(doc(db, 'modules', id), {
      ...parsed,
      teacherIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'create_module',
      targetType: 'module',
      targetId: id,
      summary: `Created module ${parsed.code} (${parsed.nameEn})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `modules/${id}`);
  }
}

export async function toggleAcademicActive(colName: string, id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, colName, id), {
      active,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: active ? 'activate_academic_entity' : 'deactivate_academic_entity',
      targetType: colName,
      targetId: id,
      summary: `Set ${colName}/${id} active=${active}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function deleteAcademicEntity(colName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
    await recordAuditLog({
      actorRole: 'admin',
      action: 'delete_academic_entity',
      targetType: colName,
      targetId: id,
      summary: `Deleted ${colName}/${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}
