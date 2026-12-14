import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  Menu,
  Bell,
  Sun,
  Moon,
  User,
  CheckCircle,
  ExternalLink,
  PlusCircle,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

interface TopHeaderProps {
  onOpenMobileDrawer: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenMobileDrawer }) => {
  const {
    notifications,
    markNotificationRead,
    clearAllNotifications,
    theme,
    toggleTheme,
    currentUser,
    domains,
  } = useApp();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Determine current page title from route
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
      case '/domains':
        return 'Domain Management';
      case '/create-domain':
        return 'Create New Domain';
      case '/company-emails':
        return 'Company Email';
      case '/social-media':
        return 'Social Media Management';
      case '/products-reminders':
        return 'Products & Reminders';
      case '/qr-generator':
        return 'Dynamic QR Generator';
      case '/download-pdf':
        return 'Download Complete Company PDF';
      case '/restore-pdf':
        return 'Restore Database from PDF';
      case '/notifications':
        return 'System Notifications';
      case '/profile':
        return 'My Profile & Security Settings';
      default:
        return 'Company Hub';
    }
  };

  // Close notifications on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#1E1510]/95 backdrop-blur-md border-b border-dudex-border dark:border-[#3D2D24] shadow-subtle transition-colors">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-4">
          {/* Mobile Left: Hamburger (Three lines) + Brand Logo */}
          <div className="flex items-center gap-3 lg:hidden">
            <button
              onClick={onOpenMobileDrawer}
              className="p-2 -ml-2 rounded-xl text-dudex-primary dark:text-[#EDE3D9] hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors focus:outline-none"
              aria-label="Open navigation menu"
            >
              <Menu className="w-6 h-6" />
            </button>

            <NavLink to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg overflow-hidden border border-dudex-border/80 dark:border-[#463226] flex items-center justify-center bg-white dark:bg-[#EDE3D9] p-0.5">
                <img src="/logo.png" alt="DudeX" className="w-full h-full object-contain" />
              </div>
              <span className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                DudeX <span className="font-light text-dudex-secondary dark:text-[#D4A373]">Hub</span>
              </span>
            </NavLink>
          </div>

          {/* Desktop Left: Breadcrumb & Current Page Indicator (Supabase Style) */}
          <div className="hidden lg:flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-dudex-muted dark:text-[#A8988B] font-medium">
              <span>DudeX Innovations</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              <span className="text-dudex-primary dark:text-[#EDE3D9] font-bold">
                {getPageTitle()}
              </span>
            </div>

            <div className="h-4 w-[1px] bg-dudex-border dark:bg-[#3D2D24]" />

            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{domains.length} Domains Synchronized</span>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Action Button on Large/XL Screens */}
            <div className="hidden md:flex items-center">
              <button
                onClick={() => navigate('/create-domain')}
                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5 shadow-xs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Create Domain</span>
              </button>
            </div>

            {/* Notification Bell with Popover */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 rounded-xl text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors focus:outline-none"
                title="Renewal Notifications"
                aria-label="Renewal Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {notificationsOpen && (
                <div className="fixed inset-x-2 sm:inset-x-auto sm:right-0 top-16 sm:mt-2 w-auto sm:w-96 max-w-[calc(100vw-1rem)] bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] rounded-xl shadow-elevated p-0 z-50 animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
                  <div className="p-3.5 bg-dudex-bg dark:bg-[#1C130E] border-b border-dudex-border dark:border-[#3D2D24] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
                      <span className="font-semibold text-xs sm:text-sm text-dudex-primary dark:text-[#F4ECE4]">
                        Renewal Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200 font-semibold">
                          {unreadCount} Due
                        </span>
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <button
                        onClick={clearAllNotifications}
                        className="text-[11px] text-dudex-muted dark:text-[#B5A496] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  <div className="max-h-[60vh] sm:max-h-80 overflow-y-auto divide-y divide-dudex-beige dark:divide-[#33241C]">
                    {notifications.length === 0 ? (
                      <div className="py-8 px-4 text-center">
                        <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2 opacity-80" />
                        <p className="text-xs font-medium text-dudex-text dark:text-[#EDE3D9]">
                          All accounts up to date
                        </p>
                        <p className="text-[11px] text-dudex-muted dark:text-[#B5A496] mt-1">
                          No pending subscription renewal alerts.
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs transition-colors hover:bg-dudex-bg/60 dark:hover:bg-[#2C1F19] ${
                            !n.read
                              ? 'bg-amber-50/70 dark:bg-[#2A1D16] border-l-2 border-amber-600 dark:border-amber-500 font-medium'
                              : 'bg-white dark:bg-[#231914]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-dudex-primary dark:text-[#F4ECE4] line-clamp-1">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-dudex-muted dark:text-[#C5B4A5] shrink-0 font-medium">
                              Due: {n.renewalDate}
                            </span>
                          </div>
                          <p className="text-dudex-muted dark:text-[#D9C8BA] text-[11px] mt-1 leading-relaxed line-clamp-2">
                            {n.message}
                          </p>
                          <div className="flex items-center justify-between mt-2 pt-1 border-t border-dudex-border/50 dark:border-[#3D2D24] text-[11px]">
                            <span className="text-dudex-primary dark:text-[#E6D4C3] font-bold">
                              ₹{n.amount.toLocaleString()} ({n.paymentStatus})
                            </span>
                            <div className="flex items-center gap-2">
                              {!n.read && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markNotificationRead(n.id);
                                  }}
                                  className="text-dudex-secondary dark:text-[#D4A373] hover:underline text-[11px] font-medium"
                                >
                                  Mark read
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setNotificationsOpen(false);
                                  navigate('/notifications');
                                }}
                                className="text-dudex-primary dark:text-[#F4ECE4] font-semibold flex items-center gap-0.5 hover:underline text-[11px]"
                              >
                                View <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-dudex-bg/60 dark:bg-[#1C130E] border-t border-dudex-border dark:border-[#3D2D24] text-center">
                    <button
                      onClick={() => {
                        setNotificationsOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs font-semibold text-dudex-primary dark:text-[#D4A373] hover:underline flex items-center justify-center gap-1 w-full"
                    >
                      <span>Open All Notifications ({notifications.length}) →</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors focus:outline-none"
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            {/* Profile Avatar Pill (Desktop) */}
            {currentUser && (
              <div className="hidden sm:flex items-center pl-2 border-l border-dudex-border dark:border-[#3D2D24]">
                <button
                  onClick={() => navigate('/profile')}
                  className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-dudex-beige/60 dark:hover:bg-[#2C1F18] transition-colors text-left"
                  title="My Profile & Security Settings"
                >
                  <div className="w-8 h-8 rounded-full bg-dudex-bg dark:bg-[#2A1D16] border border-dudex-border dark:border-[#3D2D24] flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] text-xs font-bold shadow-xs">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="hidden xl:block">
                    <span className="text-xs font-bold text-dudex-primary dark:text-[#EDE3D9] block leading-none">
                      Admin Portal
                    </span>
                    <span className="text-[10px] text-dudex-muted dark:text-[#BAA79B] block leading-tight mt-0.5">
                      {currentUser.name || 'Thoufiq Ahamed'}
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
