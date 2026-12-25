import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'teacher' | 'delegate' | 'admin';

export type VerificationStatus =
  | 'pending'
  | 'email_verified'
  | 'pending_manual_review'
  | 'verified'
  | 'rejected'
  | 'suspended';

export type AccountStatus = 'active' | 'suspended';

export type LanguageCode = 'en' | 'ar';

export type VerificationMethod = 'university_email' | 'student_id' | 'delegate_review';

export type QuestionStatus = 'published' | 'hidden' | 'deleted' | 'under_review';
export type AnswerStatus = 'published' | 'hidden' | 'deleted';
export type AnnouncementStatus = 'draft' | 'published' | 'archived';
export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';
export type ReportTargetType = 'question' | 'answer' | 'announcement' | 'user';
export type ReportReasonCategory =
  | 'spam'
  | 'harassment'
  | 'misinformation'
  | 'off_topic'
  | 'impersonation'
  | 'other';

export type ModerationActionType =
  | 'hide_content'
  | 'restore_content'
  | 'delete_content'
  | 'suspend_user'
  | 'reactivate_user'
  | 'resolve_report'
  | 'dismiss_report';

export interface PlatformSettings {
  universityNameEn: string;
  universityNameAr: string;
  allowedEmailDomains: string[];
  enableEmailDomainVerification: boolean;
  enableStudentIdVerification: boolean;
  enableDelegateVerification: boolean;
  studentIdPattern: string;
  pilotMode: boolean;
  smtpConfigured: boolean;
  updatedBy: string;
  updatedAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  accountStatus: AccountStatus;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  assignedModuleIds: string[];
  preferredLanguage: LanguageCode;
  bio: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivate {
  uid: string;
  email: string;
  studentRegistrationNumber: string;
  rejectionReason: string;
  suspensionReason: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RoleAssignment {
  id: string;
  uid: string;
  role: UserRole;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  moduleId: string;
  active: boolean;
  grantedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VerificationRequest {
  id: string;
  uid: string;
  displayName: string;
  method: VerificationMethod;
  universityEmail: string;
  studentRegistrationNumber: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewerId: string;
  reviewerNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface University {
  id: string;
  nameEn: string;
  nameAr: string;
  code: string;
  city: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Faculty {
  id: string;
  universityId: string;
  nameEn: string;
  nameAr: string;
  code: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Department {
  id: string;
  universityId: string;
  facultyId: string;
  nameEn: string;
  nameAr: string;
  code: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AcademicYear {
  id: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  nameEn: string;
  nameAr: string;
  code: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Semester {
  id: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  nameEn: string;
  nameAr: string;
  code: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AcademicModule {
  id: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  nameEn: string;
  nameAr: string;
  code: string;
  descriptionEn: string;
  descriptionAr: string;
  teacherIds: string[];
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Question {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  moduleId: string;
  moduleCode: string;
  moduleNameEn: string;
  moduleNameAr: string;
  title: string;
  body: string;
  tags: string[];
  searchTokens: string[];
  status: QuestionStatus;
  acceptedAnswerId: string;
  answerCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Answer {
  id: string;
  questionId: string;
  moduleId: string;
  universityId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  status: AnswerStatus;
  voteCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Vote {
  id: string;
  answerId: string;
  questionId: string;
  userId: string;
  value: 1;
  createdAt?: Timestamp;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'admin';
  universityId: string;
  facultyId: string;
  departmentId: string;
  academicYearId: string;
  semesterId: string;
  moduleId: string;
  scopeLabel: string;
  status: AnnouncementStatus;
  publishedAt?: Timestamp;
  startsAt: string;
  endsAt: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reasonCategory: ReportReasonCategory;
  details: string;
  status: ReportStatus;
  reviewerId: string;
  resolutionNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ModerationAction {
  id: string;
  actorId: string;
  actorName: string;
  actionType: ModerationActionType;
  targetType: ReportTargetType | 'report';
  targetId: string;
  reason: string;
  previousStatus: string;
  newStatus: string;
  createdAt?: Timestamp;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: Timestamp;
}
