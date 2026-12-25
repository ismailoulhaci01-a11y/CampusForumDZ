import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { LanguageCode, PlatformSettings, UserPrivate, UserProfile } from '../types/models';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateProfile: UserPrivate | null;
  settings: PlatformSettings | null;
  authReady: boolean;
  isAdmin: boolean;
  isVerifiedActive: boolean;
  isSuspended: boolean;
  isTeacher: boolean;
  isDelegate: boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string, displayName: string, lang: LanguageCode) => Promise<void>;
  signInGoogle: (lang: LanguageCode) => Promise<void>;
  signInGoogleRedirect: (lang: LanguageCode) => Promise<void>;
  logout: () => Promise<void>;
  sendVerification: () => Promise<void>;
  refreshUserState: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_SETTINGS: PlatformSettings = {
  universityNameEn: 'Configurable Algerian University (Pilot)',
  universityNameAr: 'جامعة جزائرية قابلة للضبط (نسخة تجريبية)',
  allowedEmailDomains: [],
  enableEmailDomainVerification: true,
  enableStudentIdVerification: true,
  enableDelegateVerification: true,
  studentIdPattern: '',
  pilotMode: true,
  smtpConfigured: false,
  updatedBy: 'system',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivate | null>(null);
  const [settings, setSettings] = useState<PlatformSettings | null>(DEFAULT_SETTINGS);
  const [authReady, setAuthReady] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'platform'));
      if (snap.exists()) {
        setSettings(snap.data() as PlatformSettings);
      } else {
        setSettings(DEFAULT_SETTINGS);
      }
    } catch {
      setSettings(DEFAULT_SETTINGS);
    }
  }, []);

  const ensureUserDocuments = useCallback(
    async (user: User, preferredName?: string, lang: LanguageCode = 'en') => {
      const userRef = doc(db, 'users', user.uid);
      const privRef = doc(db, 'userPrivate', user.uid);
      const isBootstrapAdmin =
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && user.emailVerified;

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const cleanName = (preferredName || user.displayName || user.email?.split('@')[0] || 'Student')
            .trim()
            .slice(0, 80);
          const safeName = cleanName.length >= 2 ? cleanName : 'Member';

          const payload = {
            uid: user.uid,
            displayName: safeName,
            role: isBootstrapAdmin ? 'admin' : 'student',
            verificationStatus: isBootstrapAdmin
              ? 'verified'
              : user.emailVerified
                ? 'email_verified'
                : 'pending',
            accountStatus: 'active',
            universityId: '',
            facultyId: '',
            departmentId: '',
            academicYearId: '',
            semesterId: '',
            assignedModuleIds: [],
            preferredLanguage: lang,
            bio: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, payload);
        }

        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          await setDoc(privRef, {
            uid: user.uid,
            email: (user.email || '').slice(0, 160),
            studentRegistrationNumber: '',
            rejectionReason: '',
            suspensionReason: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    []
  );

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result?.user && !cancelled) {
          let storedLang: LanguageCode = 'en';
          try {
            const raw = sessionStorage.getItem('cf_pending_auth_lang');
            if (raw === 'ar' || raw === 'en') storedLang = raw;
            sessionStorage.removeItem('cf_pending_auth_lang');
          } catch {
            // sessionStorage may be unavailable
          }
          await ensureUserDocuments(result.user, result.user.displayName || undefined, storedLang);
        }
      } catch (err) {
        console.error('Redirect sign-in error:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ensureUserDocuments]);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubPrivate: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubPrivate) {
        unsubPrivate();
        unsubPrivate = null;
      }

      setFirebaseUser(user);

      if (!user) {
        setProfile(null);
        setPrivateProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        await ensureUserDocuments(user);
      } catch {
        // surfaced cleanly by UI or error boundary
      }

      unsubProfile = onSnapshot(
        doc(db, 'users', user.uid),
        (snap) => {
          setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
          setAuthReady(true);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        }
      );

      unsubPrivate = onSnapshot(
        doc(db, 'userPrivate', user.uid),
        (snap) => {
          setPrivateProfile(snap.exists() ? (snap.data() as UserPrivate) : null);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `userPrivate/${user.uid}`);
        }
      );

      void loadSettings();
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubPrivate) unsubPrivate();
    };
  }, [ensureUserDocuments, loadSettings]);

  const signInEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserDocuments(cred.user);
  };

  const registerEmail = async (
    email: string,
    password: string,
    displayName: string,
    lang: LanguageCode
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
    await ensureUserDocuments(cred.user, displayName, lang);
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification can be re-requested from the Verification page
    }
  };

  const signInGoogleRedirect = async (lang: LanguageCode) => {
    try {
      sessionStorage.setItem('cf_pending_auth_lang', lang);
    } catch {
      // sessionStorage may be unavailable
    }
    await signInWithRedirect(auth, googleProvider);
  };

  const signInGoogle = async (lang: LanguageCode) => {
    const isTopLevel = (() => {
      try {
        return window.self === window.top;
      } catch {
        return false;
      }
    })();
    const isTouchOrMobile =
      typeof window !== 'undefined' &&
      (/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent) ||
        Boolean(window.matchMedia?.('(pointer: coarse)').matches));

    if (isTopLevel && isTouchOrMobile) {
      await signInGoogleRedirect(lang);
      return;
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserDocuments(cred.user, cred.user.displayName || undefined, lang);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('auth/popup-blocked') ||
        msg.includes('auth/operation-not-supported-in-this-environment')
      ) {
        await signInGoogleRedirect(lang);
        return;
      }
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const sendVerification = async () => {
    if (!auth.currentUser) throw new Error('Not signed in');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshUserState = async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);

    if (updatedUser.emailVerified && profile && profile.verificationStatus === 'pending' && profile.accountStatus === 'active') {
      try {
        await updateDoc(doc(db, 'users', updatedUser.uid), {
          verificationStatus: 'email_verified',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${updatedUser.uid}`);
      }
    }
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const isAdmin =
    Boolean(firebaseUser?.emailVerified && firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) ||
    profile?.role === 'admin';
  const isSuspended = profile?.accountStatus === 'suspended';
  const isVerifiedActive =
    !isSuspended &&
    Boolean(firebaseUser?.emailVerified) &&
    (profile?.verificationStatus === 'verified' || isAdmin);
  const isTeacher = !isSuspended && isVerifiedActive && profile?.role === 'teacher';
  const isDelegate = !isSuspended && isVerifiedActive && profile?.role === 'delegate';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateProfile,
        settings,
        authReady,
        isAdmin,
        isVerifiedActive,
        isSuspended,
        isTeacher,
        isDelegate,
        signInEmail,
        registerEmail,
        signInGoogle,
        signInGoogleRedirect,
        logout,
        sendVerification,
        refreshUserState,
        requestPasswordReset,
        refreshSettings: loadSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
