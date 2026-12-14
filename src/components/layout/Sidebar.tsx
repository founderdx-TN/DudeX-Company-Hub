import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  Globe,
  PlusCircle,
  Share2,
  CalendarClock,
  FileDown,
  UploadCloud,
  Bell,
  X,
  Sun,
  Moon,
  LogOut,
  User,
  QrCode,
  ShieldCheck,
  Mail,
} from 'lucide-react';

interface SidebarProps {
  isMobileDrawer?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileDrawer = false, onCloseMobile }) => {
  const {
    notifications,
    setSelectedDomainId,
    theme,
    toggleTheme,
    currentUser,
    logout,
    showToast,
  } = useApp();

  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Mobile drawer is always expanded; Desktop rail expands on hover (Supabase Studio format)
  const isExpanded = isMobileDrawer || isHovered;

  const handleLogout = () => {
    logout();
    showToast('Signed out of DudeX Innovations Company Hub.', 'info');
    if (onCloseMobile) onCloseMobile();
    navigate('/signin');
  };

  const navItems = [
    { name: 'Domain Management', path: '/', icon: Globe },
    { name: 'Create New Domain', path: '/create-domain', icon: PlusCircle },
    { name: 'Company Email', path: '/company-emails', icon: Mail },
    { name: 'Social Media', path: '/social-media', icon: Share2 },
    { name: 'Products & Reminders', path: '/products-reminders', icon: CalendarClock },
    { name: 'QR Generator', path: '/qr-generator', icon: QrCode },
    { name: 'Download PDF', path: '/download-pdf', icon: FileDown },
    { name: 'Restore / Upload PDF', path: '/restore-pdf', icon: UploadCloud },
  ];

  const handleNavClick = (path: string) => {
    if (path === '/') {
      setSelectedDomainId(null);
    }
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <div
      onMouseEnter={() => !isMobileDrawer && setIsHovered(true)}
      onMouseLeave={() => !isMobileDrawer && setIsHovered(false)}
      className={`flex flex-col h-full bg-white dark:bg-[#1E1510] text-[#2D241F] dark:text-[#EDE3D9] transition-all duration-300 ease-in-out select-none ${
        isMobileDrawer
          ? 'w-full max-w-xs sm:max-w-sm'
          : `fixed top-0 left-0 h-screen z-40 border-r border-dudex-border dark:border-[#3D2D24] ${
              isHovered
                ? 'w-64 xl:w-72 shadow-2xl'
                : 'w-16 shadow-subtle'
            }`
      }`}
    >
      {/* ---------------------------------------------------- */}
      {/* HEADER: LOGO & BRANDING */}
      {/* ---------------------------------------------------- */}
      <div className="p-3 sm:p-4 border-b border-dudex-border dark:border-[#3D2D24] flex items-center justify-between gap-3 h-16 sm:h-18 shrink-0">
        <NavLink
          to="/"
          onClick={() => handleNavClick('/')}
          className="flex items-center gap-3 group focus:outline-none min-w-0"
        >
          <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-dudex-border/80 dark:border-[#463226] shadow-sm flex items-center justify-center bg-white dark:bg-[#EDE3D9] p-1 transition-all group-hover:scale-105 shrink-0 mx-auto">
            <img
              src="/logo.png"
              alt="DudeX Innovations"
              className="w-full h-full object-contain"
            />
          </div>
          <div
            className={`transition-all duration-200 overflow-hidden ${
              isExpanded ? 'opacity-100 max-w-[200px]' : 'opacity-0 max-w-0 hidden'
            }`}
          >
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="font-bold text-base tracking-tight text-dudex-primary dark:text-[#EDE3D9]">
                DudeX <span className="font-light text-dudex-secondary dark:text-[#D4A373]">Innovations</span>
              </span>
            </div>
            <span className="text-[10px] font-medium text-dudex-muted dark:text-[#BAA79B] tracking-wider uppercase block whitespace-nowrap">
              Company Hub
            </span>
          </div>
        </NavLink>

        {/* Mobile-Only Controls (Bell, Theme toggle, Close X) - Matches Screenshot 1 */}
        {isMobileDrawer && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                navigate('/notifications');
              }}
              className="relative p-2 rounded-lg text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors"
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={onCloseMobile}
              className="p-2 rounded-lg text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors"
              aria-label="Close navigation drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* MAIN NAVIGATION SCROLL AREA */}
      {/* ---------------------------------------------------- */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-3 py-4 space-y-4">
        {/* Navigation Group Header */}
        <div>
          <div
            className={`px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-dudex-muted dark:text-[#A8988B] transition-all duration-200 ${
              isExpanded ? 'opacity-100 max-h-6' : 'opacity-0 max-h-0 overflow-hidden mb-0'
            }`}
          >
            Navigation Menu
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => handleNavClick(item.path)}
                  title={!isExpanded ? item.name : undefined}
                  className={({ isActive }) =>
                    `flex items-center rounded-xl font-medium transition-all ${
                      isExpanded
                        ? 'gap-3 px-3.5 py-2.5 justify-start text-sm'
                        : 'justify-center p-2.5 w-10 h-10 mx-auto'
                    } ${
                      isActive
                        ? 'bg-[#5B3828] text-white shadow-sm font-semibold'
                        : 'text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/70 dark:hover:bg-[#2C1F18] hover:text-dudex-primary dark:hover:text-[#F4ECE4]'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span
                    className={`whitespace-nowrap transition-all duration-200 ${
                      isExpanded ? 'opacity-100 max-w-[200px]' : 'opacity-0 max-w-0 hidden'
                    }`}
                  >
                    {item.name}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Divider (Matches Supabase Studio Layout) */}
        <div className="border-t border-dudex-border/60 dark:border-[#3D2D24]/60 my-2" />

        {/* Account & Administration Group */}
        <div>
          <div
            className={`px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-dudex-muted dark:text-[#A8988B] transition-all duration-200 ${
              isExpanded ? 'opacity-100 max-h-6' : 'opacity-0 max-h-0 overflow-hidden mb-0'
            }`}
          >
            Account &amp; System
          </div>

          <nav className="space-y-1.5">
            <NavLink
              to="/notifications"
              onClick={() => handleNavClick('/notifications')}
              title={!isExpanded ? `Notifications (${unreadCount} due)` : undefined}
              className={({ isActive }) =>
                `flex items-center rounded-xl font-medium transition-all relative ${
                  isExpanded
                    ? 'justify-between px-3.5 py-2.5 text-sm'
                    : 'justify-center p-2.5 w-10 h-10 mx-auto'
                } ${
                  isActive
                    ? 'bg-[#5B3828] text-white shadow-sm font-semibold'
                    : 'text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/70 dark:hover:bg-[#2C1F18]'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Bell className="w-5 h-5 shrink-0" />
                  {!isExpanded && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-600 rounded-full ring-2 ring-white dark:ring-[#1E1510]" />
                  )}
                </div>
                <span
                  className={`whitespace-nowrap transition-all duration-200 ${
                    isExpanded ? 'opacity-100 max-w-[200px]' : 'opacity-0 max-w-0 hidden'
                  }`}
                >
                  Notifications
                </span>
              </div>
              {isExpanded && unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 text-xs font-bold">
                  {unreadCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/profile"
              onClick={() => handleNavClick('/profile')}
              title={!isExpanded ? 'My Profile & Settings' : undefined}
              className={({ isActive }) =>
                `flex items-center rounded-xl font-medium transition-all ${
                  isExpanded
                    ? 'gap-3 px-3.5 py-2.5 justify-start text-sm'
                    : 'justify-center p-2.5 w-10 h-10 mx-auto'
                } ${
                  isActive
                    ? 'bg-[#5B3828] text-white shadow-sm font-semibold'
                    : 'text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/70 dark:hover:bg-[#2C1F18]'
                }`
              }
            >
              <User className="w-5 h-5 shrink-0" />
              <span
                className={`whitespace-nowrap transition-all duration-200 ${
                  isExpanded ? 'opacity-100 max-w-[200px]' : 'opacity-0 max-w-0 hidden'
                }`}
              >
                My Profile &amp; Settings
              </span>
            </NavLink>
          </nav>
        </div>

        {/* System Health / Sync Badge (Only visible when expanded) */}
        {isExpanded && (
          <div className="p-3 rounded-xl bg-dudex-bg dark:bg-[#241B15] border border-dudex-border dark:border-[#3D2D24] text-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold mb-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">DudeX Governance</span>
            </div>
            <p className="text-[11px] text-dudex-muted dark:text-[#B5A496] leading-tight line-clamp-2">
              Supabase synchronization active for all 5 enterprise domains.
            </p>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* FOOTER: USER ACCOUNT & SIGN OUT */}
      {/* ---------------------------------------------------- */}
      <div className="p-3 sm:p-3.5 border-t border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/60 dark:bg-[#19110B] shrink-0">
        {isExpanded ? (
          <div className="flex items-center justify-between gap-2 animate-in fade-in duration-200">
            <div className="min-w-0 flex-1">
              <span className="text-xs font-medium text-dudex-muted dark:text-[#B5A496] block truncate">
                {currentUser?.email || 'founderdx@gmail.com'}
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider block">
                Super Admin
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
              title="Sign Out of Company Hub"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => navigate('/profile')}
              className="w-9 h-9 rounded-full bg-dudex-bg dark:bg-[#2A1D16] border border-dudex-border dark:border-[#3D2D24] flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] text-xs font-bold hover:border-dudex-primary transition-colors"
              title={`Logged in as ${currentUser?.email || 'founderdx@gmail.com'}`}
            >
              <User className="w-4 h-4" />
            </button>

            <button
              onClick={handleLogout}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
