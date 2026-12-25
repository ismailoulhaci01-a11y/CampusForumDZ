import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { announcementSchema, generateSafeId } from '../lib/validation';
import type { Announcement, AnnouncementStatus, UserProfile } from '../types/models';
import { recordAuditLog } from './auditService';

export async function listPublishedAnnouncements(max = 30): Promise<Announcement[]> {
  try {
    const q = query(
      collection(db, 'announcements'),
      where('status', '==', 'published'),
      orderBy('createdAt', 'desc'),
      limit(max)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function listMyAnnouncements(authorId: string): Promise<Announcement[]> {
  try {
    const q = query(
      collection(db, 'announcements'),
      where('authorId', '==', authorId),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function listAllAnnouncementsAdmin(max = 50): Promise<Announcement[]> {
  try {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function createAnnouncement(params: {
  author: UserProfile;
  title: string;
  body: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  moduleId: string;
  scopeLabel: string;
  status: AnnouncementStatus;
  startsAt: string;
  endsAt: string;
}): Promise<string> {
  if (params.author.role !== 'admin' && params.author.role !== 'teacher') {
    throw new Error('Only assigned teachers and administrators may publish official announcements.');
  }

  const parsed = announcementSchema.parse({
    title: params.title,
    body: params.body,
    universityId: params.universityId,
    facultyId: params.facultyId,
    departmentId: params.departmentId,
    academicYearId: params.academicYearId,
    semesterId: params.semesterId,
    moduleId: params.moduleId,
    scopeLabel: params.scopeLabel,
    status: params.status,
    startsAt: params.startsAt,
    endsAt: params.endsAt,
  });

  const id = generateSafeId('ann');
  try {
    await setDoc(doc(db, 'announcements', id), {
      ...parsed,
      authorId: params.author.uid,
      authorName: params.author.displayName.slice(0, 80),
      authorRole: params.author.role,
      publishedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: params.author.role,
      action: 'create_announcement',
      targetType: 'announcement',
      targetId: id,
      summary: `${parsed.status} official announcement: ${parsed.title.slice(0, 80)}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `announcements/${id}`);
  }
}

export async function updateAnnouncementStatus(
  announcementId: string,
  status: AnnouncementStatus,
  actorRole: 'teacher' | 'admin'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'announcements', announcementId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole,
      action: 'update_announcement_status',
      targetType: 'announcement',
      targetId: announcementId,
      summary: `Changed announcement status to ${status}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `announcements/${announcementId}`);
  }
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', announcementId));
    await recordAuditLog({
      actorRole: 'admin',
      action: 'delete_announcement',
      targetType: 'announcement',
      targetId: announcementId,
      summary: `Removed announcement ${announcementId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${announcementId}`);
  }
}
