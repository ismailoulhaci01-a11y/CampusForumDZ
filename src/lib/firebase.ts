import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAP_ADMIN_EMAIL = 'ismailoulhaci01@gmail.com';

const app = initializeApp(firebaseConfig);

// CRITICAL: Explicitly pass firestoreDatabaseId from firebase-applet-config.json
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_CONSOLE_AUTH_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded') || msg.toLowerCase().includes('resource-exhausted');
}

export function formatReadableError(error: unknown, lang: 'en' | 'ar'): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.toLowerCase().includes('quota exceeded')) {
    return lang === 'ar'
      ? 'تم تجاوز الحصة اليومية المجانية لقاعدة البيانات. سيتم إعادة تعيين الحصة غداً.'
      : 'The daily Spark free-tier database quota has been reached. Quota resets tomorrow (midnight Pacific).';
  }
  try {
    const parsed = JSON.parse(raw) as FirestoreErrorInfo;
    if (parsed.error?.toLowerCase().includes('permission') || parsed.error?.toLowerCase().includes('insufficient')) {
      const target = [parsed.operationType, parsed.path].filter(Boolean).join(' ');
      const suffix = target ? ` (${target})` : '';
      return lang === 'ar'
        ? `ليس لديك الصلاحية لتنفيذ هذا الإجراء في النطاق الحالي.${suffix}`
        : `You do not have permission to perform this action within the current academic scope.${suffix}`;
    }
    return parsed.error || raw;
  } catch {
    if (raw.includes('auth/email-already-in-use')) {
      return lang === 'ar'
        ? 'تعذّر إتمام التسجيل بهذه البيانات. جرّب تسجيل الدخول أو استعادة كلمة المرور.'
        : 'Unable to complete registration with these credentials. Try signing in or resetting your password.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
      return lang === 'ar'
        ? 'بيانات الدخول غير صحيحة.'
        : 'Invalid email or password.';
    }
    if (raw.includes('auth/operation-not-allowed')) {
      return lang === 'ar'
        ? 'مزوّد البريد الإلكتروني/كلمة المرور غير مفعّل بعد في لوحة تحكم Firebase. يرجى تفعيله أو استخدام حساب Google.'
        : 'Email/Password sign-in is not yet enabled in Firebase Console. Enable it in Authentication → Sign-in method, or use Google sign-in.';
    }
    if (raw.includes('auth/weak-password')) {
      return lang === 'ar'
        ? 'كلمة المرور ضعيفة. يجب أن تتكون من 8 أحرف على الأقل.'
        : 'Password is too weak. Use at least 8 characters.';
    }
    if (raw.includes('auth/too-many-requests')) {
      return lang === 'ar'
        ? 'عدد المحاولات كبير جداً. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
        : 'Too many attempts. Please wait a moment and try again.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return lang === 'ar'
        ? 'تم إغلاق نافذة تسجيل الدخول.'
        : 'Sign-in window was closed before completing authentication.';
    }
    if (raw.includes('auth/popup-blocked')) {
      return lang === 'ar'
        ? 'قام المتصفح بحظر النافذة المنبثقة. جرّب خيار تسجيل الدخول عبر إعادة التوجيه بالأسفل.'
        : 'Your browser blocked the sign-in popup. Try the redirect sign-in option below.';
    }
    if (raw.includes('auth/cancelled-popup-request')) {
      return lang === 'ar'
        ? 'تم إلغاء طلب تسجيل الدخول السابق. يرجى المحاولة مرة أخرى.'
        : 'The previous sign-in popup was cancelled. Please try again.';
    }
    if (raw.includes('auth/unauthorized-domain')) {
      return lang === 'ar'
        ? 'هذا النطاق غير مصرح به في إعدادات Firebase Authentication (Authorized domains).'
        : 'This domain is not listed under Firebase Authentication → Settings → Authorized domains.';
    }
    if (raw.includes('auth/network-request-failed')) {
      return lang === 'ar'
        ? 'تعذّر الاتصال بخوادم المصادقة. تحقق من اتصال الإنترنت.'
        : 'Could not reach authentication servers. Check your internet connection.';
    }
    if (raw.toLowerCase().includes('permission') || raw.toLowerCase().includes('insufficient')) {
      return lang === 'ar'
        ? 'ليس لديك الصلاحية لتنفيذ هذا الإجراء.'
        : 'Permission denied for this operation.';
    }
    return raw;
  }
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
