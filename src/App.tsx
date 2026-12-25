import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { LoadingState } from './components/ui';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { AcademicBrowserPage } from './pages/AcademicBrowserPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { AskQuestionPage } from './pages/AskQuestionPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DelegateWorkspacePage } from './pages/DelegateWorkspacePage';
import { LandingPage } from './pages/LandingPage';
import { ModulePage } from './pages/ModulePage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { QuestionDetailPage } from './pages/QuestionDetailPage';
import { SearchPage } from './pages/SearchPage';
import { TeacherWorkspacePage } from './pages/TeacherWorkspacePage';
import { VerificationPage } from './pages/VerificationPage';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { firebaseUser, authReady } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingState />
      </div>
    );
  }
  if (!firebaseUser) {
    return <Navigate to="/auth" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function PublicOrShell({ children }: { children: React.ReactNode }) {
  const { firebaseUser, authReady } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingState />
      </div>
    );
  }
  if (firebaseUser) return <AppShell>{children}</AppShell>;
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-6xl mx-auto p-6">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <OfflineBanner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="/academic"
                element={
                  <PublicOrShell>
                    <AcademicBrowserPage />
                  </PublicOrShell>
                }
              />
              <Route
                path="/modules/:moduleId"
                element={
                  <ProtectedShell>
                    <ModulePage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedShell>
                    <DashboardPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/verification"
                element={
                  <ProtectedShell>
                    <VerificationPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/search"
                element={
                  <ProtectedShell>
                    <SearchPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/ask"
                element={
                  <ProtectedShell>
                    <AskQuestionPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/questions/:questionId"
                element={
                  <ProtectedShell>
                    <QuestionDetailPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/announcements"
                element={
                  <ProtectedShell>
                    <AnnouncementsPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedShell>
                    <ProfileSettingsPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/teacher"
                element={
                  <ProtectedShell>
                    <TeacherWorkspacePage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/delegate"
                element={
                  <ProtectedShell>
                    <DelegateWorkspacePage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedShell>
                    <AdminDashboardPage />
                  </ProtectedShell>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
