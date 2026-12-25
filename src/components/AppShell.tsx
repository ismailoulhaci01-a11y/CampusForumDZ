import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  Globe,
  GraduationCap,
  Home,
  LogOut,
  Megaphone,
  Menu,
  MessageSquarePlus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandMark, roleLabel, StatusText } from './ui';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t, toggleLang } = useLanguage();
  const { profile, isAdmin, isTeacher, isDelegate, isVerifiedActive, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems: Array<{ to: string; label: string; Icon: typeof Home; show: boolean }> = [
    { to: '/dashboard', label: t.navDashboard, Icon: Home, show: true },
    { to: '/academic', label: t.navAcademic, Icon: BookOpen, show: true },
    { to: '/search', label: t.navSearch, Icon: Search, show: isVerifiedActive || isAdmin },
    { to: '/ask', label: t.navAsk, Icon: MessageSquarePlus, show: isVerifiedActive || isAdmin },
    { to: '/announcements', label: t.navAnnouncements, Icon: Megaphone, show: true },
    { to: '/verification', label: t.navVerification, Icon: ShieldCheck, show: true },
    { to: '/teacher', label: t.navTeacher, Icon: GraduationCap, show: isTeacher || isAdmin },
    { to: '/delegate', label: t.navDelegate, Icon: ClipboardCheck, show: isDelegate || isAdmin },
    { to: '/admin', label: t.navAdmin, Icon: Shield, show: isAdmin },
    { to: '/profile', label: t.navProfile, Icon: Settings, show: true },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderNav = (onClickItem?: () => void) => (
    <nav className="flex flex-col gap-1" aria-label="Workspace navigation">
      {navItems
        .filter((item) => item.show)
        .map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClickItem}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-brand-50 text-brand-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col bg-white border-e border-slate-200 sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <Link to="/dashboard" className="inline-flex items-center gap-2.5 font-bold text-slate-900 whitespace-nowrap">
            <BrandMark className="w-6 h-6 shrink-0" />
            <span className="text-base">{t.brand}</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{renderNav()}</div>

        <div className="p-4 border-t border-slate-200 space-y-3">
          {profile && (
            <div className="text-start space-y-0.5">
              <p className="text-sm font-medium text-slate-900 truncate">{profile.displayName}</p>
              <p className="text-xs text-slate-500">{roleLabel(profile.role, t)}</p>
              <StatusText status={profile.accountStatus === 'suspended' ? 'suspended' : profile.verificationStatus} />
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-e border-slate-200 shadow-xl">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <div className="inline-flex items-center gap-2 font-bold text-slate-900">
                <BrandMark className="w-6 h-6 shrink-0" />
                <span>{t.brand}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">{renderNav(() => setMobileOpen(false))}</div>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{t.signOut}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ms-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden font-semibold text-sm text-slate-900 truncate">{t.brand}</span>
            <span className="hidden lg:inline text-xs text-slate-500 truncate">{t.tagline}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.langSwitch}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
