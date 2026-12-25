import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateSafeId, verificationRequestSchema } from '../lib/validation';
import type { UserProfile, VerificationMethod, VerificationRequest } from '../types/models';
import { recordAuditLog } from './auditService';

export async function submitVerificationRequest(params: {
  user: UserProfile;
  email: string;
  method: VerificationMethod;
  universityEmail: string;
  studentRegistrationNumber: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  note: string;
}): Promise<string> {
  const parsed = verificationRequestSchema.parse({
    method: params.method,
    universityEmail: params.universityEmail || params.email,
    studentRegistrationNumber: params.studentRegistrationNumber,
    universityId: params.universityId,
    facultyId: params.facultyId,
    departmentId: params.departmentId,
    academicYearId: params.academicYearId,
    semesterId: params.semesterId,
    note: params.note,
  });

  const requestId = generateSafeId('verif');
  try {
    await setDoc(doc(db, 'verificationRequests', requestId), {
      uid: params.user.uid,
      displayName: params.user.displayName.slice(0, 80),
      ...parsed,
      status: 'pending',
      reviewerId: '',
      reviewerNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Save private student registration number in isolated userPrivate record
    if (parsed.studentRegistrationNumber) {
      await updateDoc(doc(db, 'userPrivate', params.user.uid), {
        studentRegistrationNumber: parsed.studentRegistrationNumber,
        updatedAt: serverTimestamp(),
      });
    }

    // Move public profile scope & mark pending_manual_review (rules strictly disallow self-'verified')
    await updateDoc(doc(db, 'users', params.user.uid), {
      universityId: parsed.universityId,
      facultyId: parsed.facultyId,
      departmentId: parsed.departmentId,
      academicYearId: parsed.academicYearId,
      semesterId: parsed.semesterId,
      updatedAt: serverTimestamp(),
    });

    if (params.user.verificationStatus !== 'verified') {
      await updateDoc(doc(db, 'users', params.user.uid), {
        verificationStatus: 'pending_manual_review',
        updatedAt: serverTimestamp(),
      });
    }

    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `verificationRequests/${requestId}`);
  }
}

export async function listMyVerificationRequests(uid: string): Promise<VerificationRequest[]> {
  try {
    const q = query(
      collection(db, 'verificationRequests'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'verificationRequests');
  }
}

export async function listVerificationQueueAdmin(): Promise<VerificationRequest[]> {
  try {
    const q = query(collection(db, 'verificationRequests'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'verificationRequests');
  }
}

export async function listVerificationQueueDelegate(delegate: UserProfile): Promise<VerificationRequest[]> {
  if (!delegate.universityId) return [];
  try {
    const constraints = [
      where('universityId', '==', delegate.universityId),
      where('status', '==', 'pending'),
    ];
    if (delegate.departmentId) constraints.push(where('departmentId', '==', delegate.departmentId));
    if (delegate.academicYearId) constraints.push(where('academicYearId', '==', delegate.academicYearId));
    const q = query(collection(db, 'verificationRequests'), ...constraints, limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationRequest, 'id'>) }))
      .filter((r) => r.uid !== delegate.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'verificationRequests');
  }
}

export async function reviewVerificationRequest(params: {
  request: VerificationRequest;
  reviewer: UserProfile;
  decision: 'approved' | 'rejected';
  reviewerNote: string;
}): Promise<void> {
  if (params.request.uid === params.reviewer.uid) {
    throw new Error('You cannot review your own verification request.');
  }

  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, 'verificationRequests', params.request.id);
    const userRef = doc(db, 'users', params.request.uid);

    batch.update(reqRef, {
      status: params.decision,
      reviewerId: params.reviewer.uid,
      reviewerNote: params.reviewerNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });

    batch.update(userRef, {
      verificationStatus: params.decision === 'approved' ? 'verified' : 'rejected',
      updatedAt: serverTimestamp(),
    });

    if (params.reviewer.role === 'admin' && params.decision === 'rejected') {
      batch.update(doc(db, 'userPrivate', params.request.uid), {
        rejectionReason: params.reviewerNote.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    await recordAuditLog({
      actorRole: params.reviewer.role,
      action: params.decision === 'approved' ? 'approve_verification' : 'reject_verification',
      targetType: 'verificationRequest',
      targetId: params.request.id,
      summary: `${params.decision} verification for ${params.request.uid}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `verificationRequests/${params.request.id}`);
  }
}
