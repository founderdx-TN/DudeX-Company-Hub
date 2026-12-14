import React, { useState, useRef, useEffect } from 'react';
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
  Menu,
  X,
  Sun,
  Moon,
  CheckCircle,
  ExternalLink,
  LogOut,
  User,
  QrCode,
  Mail,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    clearAllNotifications,
    setSelectedDomainId,
    theme,
    toggleTheme,
    currentUser,
    logout,
    showToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close popups on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    showToast('Signed out of DudeX Innovations Company Hub.', 'info');
    navigate('/signin');
  };

  // Primary navigation options with responsive short and full names
  const navItems = [
    { name: 'Domain Management', shortName: 'Domains', path: '/', icon: Globe },
    { name: 'Create New Domain', shortName: 'Add Domain', path: '/create-domain', icon: PlusCircle },
    { name: 'Company Email', shortName: 'Emails', path: '/company-emails', icon: Mail },
    { name: 'Social Media', shortName: 'Social Media', path: '/social-media', icon: Share2 },
    { name: 'Products & Reminders', shortName: 'Products', path: '/products-reminders', icon: CalendarClock },
    { name: 'QR Generator', shortName: 'QR Code', path: '/qr-generator', icon: QrCode },
    { name: 'Download PDF', shortName: 'Download PDF', path: '/download-pdf', icon: FileDown },
    { name: 'Restore / Upload PDF', shortName: 'Restore PDF', path: '/restore-pdf', icon: UploadCloud },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#1E1510]/95 backdrop-blur-md border-b border-dudex-border dark:border-[#3D2D24] shadow-subtle transition-colors">
      {/* Main Navigation Bar */}
      <div className="w-full max-w-7xl 2xl:max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-6 xl:px-8 2xl:px-10">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2">
          {/* Logo & Company Title */}
          <NavLink
            to="/"
            onClick={() => setSelectedDomainId(null)}
            className="flex items-center gap-2 sm:gap-2.5 xl:gap-3 group focus:outline-none shrink-0"
          >
            <div className="relative w-9 h-9 sm:w-11 sm:h-11 xl:w-12 xl:h-12 rounded-xl overflow-hidden border border-dudex-border/80 dark:border-[#463226] shadow-sm flex items-center justify-center bg-white dark:bg-[#EDE3D9] p-1 transition-all group-hover:scale-105">
              <img
                src="/logo.png"
                alt="DudeX Innovations"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm sm:text-base xl:text-lg 2xl:text-xl tracking-tight text-dudex-primary dark:text-[#EDE3D9] whitespace-nowrap">
                  DudeX <span className="font-light text-dudex-secondary dark:text-[#D4A373]">Innovations</span>
                </span>
              </div>
              <span className="text-[9px] sm:text-[10px] xl:text-[11px] font-medium text-dudex-muted dark:text-[#BAA79B] tracking-wider uppercase block">
                Company Hub
              </span>
            </div>
          </NavLink>

          {/* Desktop Responsive Navigation Items (Never wraps, scales dynamically for laptops and XL monitors) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 2xl:gap-2 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => {
                    if (item.path === '/') {
                      setSelectedDomainId(null);
                    }
                  }}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 xl:gap-2 px-2.5 py-2 xl:px-3 2xl:px-3.5 rounded-lg text-xs xl:text-sm font-medium whitespace-nowrap shrink-0 transition-all ${
                      isActive
                        ? 'bg-[#5B3828] text-white shadow-sm'
                        : 'text-dudex-text hover:bg-dudex-beige/70 hover:text-dudex-primary'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" />
                  <span className="hidden xl:inline">{item.name}</span>
                  <span className="xl:hidden">{item.shortName}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Header Controls (Notification Bell, Theme switch, User Profile, Mobile Hamburger) */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 rounded-lg text-dudex-text hover:bg-dudex-beige/60 hover:text-dudex-primary transition-colors focus:outline-none"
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

              {/* Notification Popover (Responsive: Anchored within viewport on mobile) */}
              {notificationsOpen && (
                <div className="fixed inset-x-2 sm:inset-x-auto sm:right-0 top-16 sm:mt-2 w-auto sm:w-96 max-w-[calc(100vw-1rem)] bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] rounded-xl shadow-elevated p-0 z-50 animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
                  <div className="p-3.5 bg-dudex-bg dark:bg-[#1C130E] border-b border-dudex-border dark:border-[#3D2D24] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
                      <span className="font-semibold text-xs sm:text-sm text-dudex-primary dark:text-[#F4ECE4]">
                        Renewal Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200 font-semibold border border-transparent dark:border-red-700/40">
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
                        <p className="text-xs font-medium text-dudex-text dark:text-[#EDE3D9]">All accounts up to date</p>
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

            {/* Theme Toggle Button (Clean switch with persistence) */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-dudex-text hover:bg-dudex-beige/60 hover:text-dudex-primary transition-colors focus:outline-none"
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5 text-dudex-text" />
              )}
            </button>

            {/* User Profile Pill & Logout (Desktop) */}
            {currentUser && (
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-dudex-border dark:border-[#3D2D24]">
                <button
                  onClick={() => navigate('/profile')}
                  className="w-8 h-8 rounded-full bg-dudex-bg dark:bg-[#2A1D16] border border-dudex-border dark:border-[#3D2D24] hover:border-dudex-primary flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] text-xs font-bold transition-all hover:scale-105"
                  title="My Profile & Security Settings"
                  aria-label="User Profile"
                >
                  <User className="w-4 h-4" />
                </button>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg text-dudex-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-dudex-primary hover:bg-dudex-beige/60 transition-colors focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-dudex-border dark:border-[#3D2D24] bg-white dark:bg-[#231914] px-4 pt-3 pb-5 space-y-1 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-dudex-muted">
            Navigation Menu
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => {
                  if (item.path === '/') {
                    setSelectedDomainId(null);
                  }
                  setMobileMenuOpen(false);
                }}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#5B3828] text-white shadow-sm'
                      : 'text-dudex-text hover:bg-dudex-beige/70'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}

          {/* Quick links to Notifications & Profile on Mobile */}
          <div className="pt-2 border-t border-dudex-border/60 space-y-1">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/notifications');
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium text-dudex-text hover:bg-dudex-beige/70"
            >
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-dudex-primary" />
                <span>Notifications</span>
              </div>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/profile');
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-dudex-text hover:bg-dudex-beige/70"
            >
              <User className="w-5 h-5 text-dudex-primary" />
              <span>My Profile &amp; Settings</span>
            </button>
          </div>

          {/* User Signout on Mobile */}
          {currentUser && (
            <div className="pt-3 mt-3 border-t border-dudex-border flex items-center justify-between px-2 text-xs">
              <span className="text-dudex-muted truncate max-w-[200px]">
                {currentUser.email}
              </span>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="text-red-600 font-semibold flex items-center gap-1 hover:underline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
