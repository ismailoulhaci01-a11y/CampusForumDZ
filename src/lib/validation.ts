import { z } from 'zod';

// Synchronized verbatim with firebase-blueprint.json maxLength and pattern constraints
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const idSchema = z.string().min(1).max(128).regex(ID_PATTERN, 'Invalid identifier');
export const optionalIdSchema = z
  .string()
  .max(128)
  .refine((v) => v === '' || ID_PATTERN.test(v), 'Invalid identifier');

export const displayNameSchema = z.string().trim().min(2).max(80);
export const bioSchema = z.string().trim().max(300);

export const emailSchema = z.string().trim().email().max(160);
export const passwordSchema = z.string().min(8).max(128);

export const universitySchema = z.object({
  nameEn: z.string().trim().min(2).max(140),
  nameAr: z.string().trim().min(2).max(140),
  code: z.string().trim().min(2).max(24),
  city: z.string().trim().max(80),
  active: z.boolean(),
});

export const facultySchema = z.object({
  universityId: idSchema,
  nameEn: z.string().trim().min(2).max(140),
  nameAr: z.string().trim().min(2).max(140),
  code: z.string().trim().min(1).max(24),
  active: z.boolean(),
});

export const departmentSchema = z.object({
  universityId: idSchema,
  facultyId: idSchema,
  nameEn: z.string().trim().min(2).max(140),
  nameAr: z.string().trim().min(2).max(140),
  code: z.string().trim().min(1).max(24),
  active: z.boolean(),
});

export const academicYearSchema = z.object({
  universityId: idSchema,
  facultyId: idSchema,
  departmentId: idSchema,
  nameEn: z.string().trim().min(2).max(120),
  nameAr: z.string().trim().min(2).max(120),
  code: z.string().trim().min(1).max(24),
  active: z.boolean(),
});

export const semesterSchema = z.object({
  universityId: idSchema,
  facultyId: idSchema,
  departmentId: idSchema,
  academicYearId: idSchema,
  nameEn: z.string().trim().min(2).max(120),
  nameAr: z.string().trim().min(2).max(120),
  code: z.string().trim().min(1).max(24),
  active: z.boolean(),
});

export const moduleSchema = z.object({
  universityId: idSchema,
  facultyId: idSchema,
  departmentId: idSchema,
  academicYearId: idSchema,
  semesterId: idSchema,
  nameEn: z.string().trim().min(2).max(140),
  nameAr: z.string().trim().min(2).max(140),
  code: z.string().trim().min(2).max(24),
  descriptionEn: z.string().trim().max(500),
  descriptionAr: z.string().trim().max(500),
  active: z.boolean(),
});

export const questionSchema = z.object({
  moduleId: idSchema,
  title: z.string().trim().min(10).max(180),
  body: z.string().trim().min(20).max(6000),
  tags: z.array(z.string().trim().min(1).max(32)).max(5),
});

export const answerSchema = z.object({
  questionId: idSchema,
  body: z.string().trim().min(5).max(6000),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(5).max(180),
  body: z.string().trim().min(10).max(6000),
  universityId: optionalIdSchema,
  facultyId: optionalIdSchema,
  departmentId: optionalIdSchema,
  academicYearId: optionalIdSchema,
  semesterId: optionalIdSchema,
  moduleId: optionalIdSchema,
  scopeLabel: z.string().trim().max(180),
  status: z.enum(['draft', 'published', 'archived']),
  startsAt: z.string().trim().max(32),
  endsAt: z.string().trim().max(32),
});

export const verificationRequestSchema = z.object({
  method: z.enum(['university_email', 'student_id', 'delegate_review']),
  universityEmail: z.string().trim().max(160),
  studentRegistrationNumber: z.string().trim().max(64),
  universityId: idSchema,
  facultyId: optionalIdSchema,
  departmentId: optionalIdSchema,
  academicYearId: optionalIdSchema,
  semesterId: optionalIdSchema,
  note: z.string().trim().max(500),
});

export const reportSchema = z.object({
  targetType: z.enum(['question', 'answer', 'announcement', 'user']),
  targetId: idSchema,
  targetTitle: z.string().trim().max(180),
  reasonCategory: z.enum(['spam', 'harassment', 'misinformation', 'off_topic', 'impersonation', 'other']),
  details: z.string().trim().max(1000),
});

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'id';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  return `${cleanPrefix}_${rand}`;
}
