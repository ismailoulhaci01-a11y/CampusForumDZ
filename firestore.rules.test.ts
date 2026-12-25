/**
 * CampusForum DZ — Firestore Security Rules Emulator Test Suite
 *
 * Run with Firebase Emulator Suite:
 *   npm install -D @firebase/rules-unit-testing vitest
 *   npx firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

const RULES = readFileSync('firestore.rules', 'utf8');

export async function runDirtyDozenSuite() {
  testEnv = await initializeTestEnvironment({
    projectId: 'campusforum-dz-test',
    firestore: { rules: RULES },
  });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'universities/u1'), {
      nameEn: 'Demo University',
      nameAr: 'جامعة تجريبية',
      code: 'DU',
      city: 'Algiers',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users/stuA'), {
      uid: 'stuA',
      displayName: 'Student A',
      role: 'student',
      verificationStatus: 'verified',
      accountStatus: 'active',
      universityId: 'u1',
      facultyId: 'f1',
      departmentId: 'd1',
      academicYearId: 'y1',
      semesterId: 's1',
      assignedModuleIds: [],
      preferredLanguage: 'en',
      bio: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'userPrivate/stuA'), {
      uid: 'stuA',
      email: 'stua@example.edu.dz',
      studentRegistrationNumber: '20260001',
      rejectionReason: '',
      suspensionReason: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users/stuSusp'), {
      uid: 'stuSusp',
      displayName: 'Suspended Student',
      role: 'student',
      verificationStatus: 'suspended',
      accountStatus: 'suspended',
      universityId: 'u1',
      facultyId: 'f1',
      departmentId: 'd1',
      academicYearId: 'y1',
      semesterId: 's1',
      assignedModuleIds: [],
      preferredLanguage: 'en',
      bio: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  const stuB = testEnv.authenticatedContext('stuB', { email: 'stub@example.edu.dz', email_verified: true });
  const spoofAdmin = testEnv.authenticatedContext('spoof', { email: 'ismailoulhaci01@gmail.com', email_verified: false });
  const suspended = testEnv.authenticatedContext('stuSusp', { email: 'susp@example.edu.dz', email_verified: true });

  // 1. Self-promotion denied on create
  await assertFails(
    setDoc(doc(stuB.firestore(), 'users/stuB'), {
      uid: 'stuB',
      displayName: 'Student B',
      role: 'admin',
      verificationStatus: 'verified',
      accountStatus: 'active',
      universityId: '',
      facultyId: '',
      departmentId: '',
      academicYearId: '',
      semesterId: '',
      assignedModuleIds: [],
      preferredLanguage: 'en',
      bio: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 2. Email spoofing denied without email_verified
  await assertFails(
    setDoc(doc(spoofAdmin.firestore(), 'universities/u-spoof'), {
      nameEn: 'Fake',
      nameAr: 'مزيف',
      code: 'FK',
      city: 'Nowhere',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 3. Cross-user PII read denied
  await assertFails(getDoc(doc(stuB.firestore(), 'userPrivate/stuA')));

  // 4. Owner PII read allowed
  const stuACtx = testEnv.authenticatedContext('stuA', { email: 'stua@example.edu.dz', email_verified: true });
  await assertSucceeds(getDoc(doc(stuACtx.firestore(), 'userPrivate/stuA')));

  // 5. Shadow field update denied
  await assertFails(updateDoc(doc(stuACtx.firestore(), 'users/stuA'), { displayName: 'Hack', isVerified: true, updatedAt: serverTimestamp() }));

  // 6. Role escalation update denied
  await assertFails(updateDoc(doc(stuACtx.firestore(), 'users/stuA'), { role: 'admin', updatedAt: serverTimestamp() }));

  // 7. Suspended user cannot create question
  await assertFails(
    setDoc(doc(suspended.firestore(), 'questions/q-susp'), {
      authorId: 'stuSusp',
      authorName: 'Suspended Student',
      authorRole: 'student',
      universityId: 'u1',
      facultyId: 'f1',
      departmentId: 'd1',
      academicYearId: 'y1',
      semesterId: 's1',
      moduleId: 'm1',
      moduleCode: 'CS101',
      moduleNameEn: 'Algorithms',
      moduleNameAr: 'الخوارزميات',
      title: 'Can a suspended user post a question here?',
      body: 'This write must be denied immediately by Firestore security rules.',
      tags: ['test'],
      searchTokens: ['suspended'],
      status: 'published',
      acceptedAnswerId: '',
      answerCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  await testEnv.cleanup();
}
