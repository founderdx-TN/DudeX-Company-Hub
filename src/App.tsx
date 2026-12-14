import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/layout/Layout';
import { DomainManagementPage } from './pages/DomainManagementPage';
import { CreateDomainPage } from './pages/CreateDomainPage';
import { SocialMediaPage } from './pages/SocialMediaPage';
import { ProductsRemindersPage } from './pages/ProductsRemindersPage';
import { DownloadPdfPage } from './pages/DownloadPdfPage';
import { RestorePdfPage } from './pages/RestorePdfPage';
import { SignInPage } from './pages/SignInPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { QRGeneratorPage } from './pages/QRGeneratorPage';
import { CompanyEmailsPage } from './pages/CompanyEmailsPage';

const ProtectedLayout: React.FC = () => {
  const { isAuthenticated, isAuthLoading } = useApp();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F8F5F1] dark:bg-[#17100C]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-dudex-secondary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-dudex-muted font-medium">Verifying authorization...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

  return <Layout />;
};

const AuthGate: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isAuthLoading } = useApp();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F8F5F1] dark:bg-[#17100C]">
        <div className="w-8 h-8 border-3 border-dudex-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Sign In Route */}
          <Route
            path="/signin"
            element={
              <AuthGate>
                <SignInPage />
              </AuthGate>
            }
          />

          {/* Protected Main Hub with the EXACT 5 Primary Routes */}
          <Route path="/" element={<ProtectedLayout />}>
            <Route index element={<DomainManagementPage />} />
            <Route path="domains" element={<DomainManagementPage />} />
            <Route path="create-domain" element={<CreateDomainPage />} />
            <Route path="company-emails" element={<CompanyEmailsPage />} />
            <Route path="social-media" element={<SocialMediaPage />} />
            <Route path="products-reminders" element={<ProductsRemindersPage />} />
            <Route path="qr-generator" element={<QRGeneratorPage />} />
            <Route path="download-pdf" element={<DownloadPdfPage />} />
            <Route path="restore-pdf" element={<RestorePdfPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
