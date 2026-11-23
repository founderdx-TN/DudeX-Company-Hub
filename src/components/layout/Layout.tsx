import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { Footer } from './Footer';
import { ToastContainer } from '../common/ToastContainer';

export const Layout: React.FC = () => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F8F5F1] dark:bg-[#17100C] text-[#2D241F] dark:text-[#EDE3D9] transition-colors selection:bg-[#5B3828] selection:text-white">
      {/* ---------------------------------------------------- */}
      {/* 1. DESKTOP HOVER-EXPANDABLE LEFT SIDEBAR (SUPABASE STUDIO FORMAT) */}
      {/* Active on Large & Extra-Large Laptops / Desktops (lg:block) */}
      {/* ---------------------------------------------------- */}
      <aside className="hidden lg:block shrink-0 relative">
        {/* Static 64px width spacer to prevent layout shift */}
        <div className="w-16 h-screen shrink-0" />
        {/* Fixed hover-to-expand sidebar */}
        <Sidebar />
      </aside>

      {/* ---------------------------------------------------- */}
      {/* 2. MOBILE & TABLET SLIDE-OVER DRAWER (SCREENSHOT 1 FORMAT) */}
      {/* Triggered by the 3 lines hamburger menu on smaller devices */}
      {/* ---------------------------------------------------- */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Darkened Backdrop Overlay */}
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            aria-hidden="true"
          />

          {/* Slide-in Sidebar Panel */}
          <div className="relative flex-1 flex flex-col max-w-xs sm:max-w-sm w-full z-10 shadow-2xl animate-in slide-in-from-left duration-250 ease-out">
            <Sidebar isMobileDrawer={true} onCloseMobile={() => setMobileDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 3. MAIN WORKSPACE CONTENT COLUMN (RIGHT OF SIDEBAR) */}
      {/* ---------------------------------------------------- */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Top Header Bar */}
        <TopHeader onOpenMobileDrawer={() => setMobileDrawerOpen(true)} />

        {/* Dynamic Page Content */}
        <main className="flex-1 w-full max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
          <Outlet />
        </main>

        {/* Footer */}
        <Footer />
      </div>

      {/* Unified Toast Notifications */}
      <ToastContainer />
    </div>
  );
};
