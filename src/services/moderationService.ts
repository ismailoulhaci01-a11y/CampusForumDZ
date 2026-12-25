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
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateSafeId, reportSchema } from '../lib/validation';
import type {
  ModerationAction,
  ModerationActionType,
  PlatformSettings,
  Report,
  ReportReasonCategory,
  ReportStatus,
  ReportTargetType,
  UserProfile,
  UserRole,
} from '../types/models';
import { recordAuditLog } from './auditService';

export async function createReport(params: {
  reporter: UserProfile;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reasonCategory: ReportReasonCategory;
  details: string;
}): Promise<string> {
  const parsed = reportSchema.parse({
    targetType: params.targetType,
    targetId: params.targetId,
    targetTitle: params.targetTitle,
    reasonCategory: params.reasonCategory,
    details: params.details,
  });

  const id = generateSafeId('rep');
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterId: params.reporter.uid,
      reporterName: params.reporter.displayName.slice(0, 80),
      ...parsed,
      status: 'open',
      reviewerId: '',
      resolutionNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
  }
}

export async function listAllReportsAdmin(max = 50): Promise<Report[]> {
  try {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Report, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function listModerationActionsAdmin(max = 50): Promise<ModerationAction[]> {
  try {
    const q = query(collection(db, 'moderationActions'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ModerationAction, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'moderationActions');
  }
}

async function logModerationAction(params: {
  actor: UserProfile;
  actionType: ModerationActionType;
  targetType: ReportTargetType | 'report';
  targetId: string;
  reason: string;
  previousStatus: string;
  newStatus: string;
}) {
  const id = generateSafeId('modact');
  await setDoc(doc(db, 'moderationActions', id), {
    actorId: params.actor.uid,
    actorName: params.actor.displayName.slice(0, 80),
    actionType: params.actionType,
    targetType: params.targetType,
    targetId: params.targetId,
    reason: params.reason.trim().slice(0, 600) || 'Admin moderation decision',
    previousStatus: params.previousStatus.slice(0, 40),
    newStatus: params.newStatus.slice(0, 40),
    createdAt: serverTimestamp(),
  });
}

export async function resolveReportAdmin(params: {
  report: Report;
  admin: UserProfile;
  status: ReportStatus;
  resolutionNote: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', params.report.id), {
      status: params.status,
      reviewerId: params.admin.uid,
      resolutionNote: params.resolutionNote.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
    await logModerationAction({
      actor: params.admin,
      actionType: params.status === 'dismissed' ? 'dismiss_report' : 'resolve_report',
      targetType: 'report',
      targetId: params.report.id,
      reason: params.resolutionNote || `Marked report ${params.status}`,
      previousStatus: params.report.status,
      newStatus: params.status,
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'moderate_report',
      targetType: 'report',
      targetId: params.report.id,
      summary: `Set report status to ${params.status}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${params.report.id}`);
  }
}

export async function moderateContentStatus(params: {
  admin: UserProfile;
  targetType: 'question' | 'answer';
  targetId: string;
  previousStatus: string;
  newStatus: 'published' | 'hidden' | 'deleted';
  reason: string;
}): Promise<void> {
  const col = params.targetType === 'question' ? 'questions' : 'answers';
  try {
    await updateDoc(doc(db, col, params.targetId), {
      status: params.newStatus,
      updatedAt: serverTimestamp(),
    });
    await logModerationAction({
      actor: params.admin,
      actionType:
        params.newStatus === 'hidden'
          ? 'hide_content'
          : params.newStatus === 'deleted'
            ? 'delete_content'
            : 'restore_content',
      targetType: params.targetType,
      targetId: params.targetId,
      reason: params.reason || `Set status ${params.newStatus}`,
      previousStatus: params.previousStatus,
      newStatus: params.newStatus,
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: `moderate_${params.targetType}`,
      targetType: params.targetType,
      targetId: params.targetId,
      summary: `Changed ${params.targetType} status from ${params.previousStatus} to ${params.newStatus}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${col}/${params.targetId}`);
  }
}

export async function listAllUsersAdmin(max = 100): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleAndScopeAdmin(params: {
  admin: UserProfile;
  targetUser: UserProfile;
  role: UserRole;
  verificationStatus: UserProfile['verificationStatus'];
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  assignedModuleIds: string[];
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', params.targetUser.uid), {
      role: params.role,
      verificationStatus: params.verificationStatus,
      universityId: params.universityId,
      facultyId: params.facultyId,
      departmentId: params.departmentId,
      academicYearId: params.academicYearId,
      semesterId: params.semesterId,
      assignedModuleIds: params.assignedModuleIds.slice(0, 20),
      updatedAt: serverTimestamp(),
    });

    if (params.role === 'admin') {
      batch.set(doc(db, 'admins', params.targetUser.uid), {
        uid: params.targetUser.uid,
        grantedBy: params.admin.uid,
        createdAt: serverTimestamp(),
      });
    } else if (params.targetUser.role === 'admin' && params.targetUser.uid !== params.admin.uid) {
      await deleteDoc(doc(db, 'admins', params.targetUser.uid)).catch(() => {});
    }

    await batch.commit();
    await recordAuditLog({
      actorRole: 'admin',
      action: 'update_user_role_scope',
      targetType: 'user',
      targetId: params.targetUser.uid,
      summary: `Role=${params.role}, verification=${params.verificationStatus}, modules=${params.assignedModuleIds.length}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUser.uid}`);
  }
}

export async function setUserSuspensionAdmin(params: {
  admin: UserProfile;
  targetUser: UserProfile;
  suspend: boolean;
  reason: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', params.targetUser.uid), {
      accountStatus: params.suspend ? 'suspended' : 'active',
      verificationStatus: params.suspend ? 'suspended' : 'verified',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'userPrivate', params.targetUser.uid), {
      suspensionReason: params.suspend ? params.reason.trim().slice(0, 400) : '',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await logModerationAction({
      actor: params.admin,
      actionType: params.suspend ? 'suspend_user' : 'reactivate_user',
      targetType: 'user',
      targetId: params.targetUser.uid,
      reason: params.reason || (params.suspend ? 'Account suspended by admin' : 'Account reactivated by admin'),
      previousStatus: params.targetUser.accountStatus,
      newStatus: params.suspend ? 'suspended' : 'active',
    });

    await recordAuditLog({
      actorRole: 'admin',
      action: params.suspend ? 'suspend_user' : 'reactivate_user',
      targetType: 'user',
      targetId: params.targetUser.uid,
      summary: params.suspend ? 'Suspended account' : 'Reactivated account',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUser.uid}`);
  }
}

export async function savePlatformSettingsAdmin(
  adminUid: string,
  settings: Omit<PlatformSettings, 'updatedBy' | 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'platform'), {
      ...settings,
      allowedEmailDomains: settings.allowedEmailDomains
        .map((d) => d.trim().toLowerCase())
        .filter((d) => d.length > 0)
        .slice(0, 20),
      smtpConfigured: false,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorRole: 'admin',
      action: 'update_platform_settings',
      targetType: 'settings',
      targetId: 'platform',
      summary: `Updated verification policy (domains=${settings.allowedEmailDomains.length}, delegate=${settings.enableDelegateVerification})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/platform');
  }
}
