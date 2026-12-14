import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  const { setSelectedDomainId } = useApp();

  return (
    <footer className="bg-white dark:bg-[#1E1510] border-t border-dudex-border dark:border-[#3D2D24] mt-auto">
      <div className="w-full max-w-7xl 2xl:max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-6 xl:px-8 2xl:px-10 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-dudex-border/80 dark:border-[#463226] bg-white dark:bg-[#EDE3D9] flex items-center justify-center p-1 shadow-xs">
                <img
                  src="/logo.png"
                  alt="DudeX Innovations"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                  DudeX <span className="font-light text-dudex-secondary dark:text-[#D4A373]">Innovations</span>
                </span>
                <span className="text-[10px] text-dudex-muted dark:text-[#BAA79B] block uppercase tracking-wider">
                  Company Hub
                </span>
              </div>
            </div>
            <p className="text-xs text-dudex-muted dark:text-[#BAA79B] leading-relaxed max-w-md">
              Centralized enterprise management platform for DudeX Innovations. Unified single-page
              governance for domain registrations, multi-provider business mailboxes (Zoho & Google),
              GitHub, Supabase, hosting, dynamic certificates, social profiles, and automated monthly
              product renewal tracking.
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-dudex-bg dark:bg-[#2C1F18] text-dudex-primary dark:text-[#EDE3D9] text-xs font-medium border border-dudex-border dark:border-[#463226]">
              <ShieldCheck className="w-3.5 h-3.5 text-dudex-secondary dark:text-[#D4A373]" />
              <span>Enterprise Governance & Security</span>
            </div>
          </div>

          {/* Quick Primary Navigation */}
          <div>
            <h4 className="text-xs font-bold text-dudex-primary dark:text-[#EDE3D9] uppercase tracking-wider mb-3">
              Primary Navigation
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <NavLink
                  to="/"
                  onClick={() => setSelectedDomainId(null)}
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  Domain Management
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/create-domain"
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  Create New Domain
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/company-emails"
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  Company Email
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/social-media"
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  Social Media Management
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/products-reminders"
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  Products & Reminders
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/qr-generator"
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  QR Code Generator
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/download-pdf"
                  className="text-dudex-muted dark:text-[#BAA79B] hover:text-dudex-primary dark:hover:text-[#EDE3D9] transition-colors"
                >
                  Download Complete PDF
                </NavLink>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal bar */}
        <div className="pt-6 border-t border-dudex-border dark:border-[#3D2D24] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-dudex-muted dark:text-[#BAA79B]">
          <div>
            © {new Date().getFullYear()} DudeX Innovations Private Limited. All rights reserved.
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <span>Engineered for DudeX Innovations</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

