import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import TemplesPage from './pages/TemplesPage';
import TempleDetailPage from './pages/TempleDetailPage';
import DonatePage from './pages/DonatePage';
import DonationConfirmationPage from './pages/DonationConfirmationPage';
import DonationTransparencyPage from './pages/DonationTransparencyPage';
import ExpenseManagementPage from './pages/ExpenseManagementPage';
import FestivalsPage from './pages/FestivalsPage';
import FestivalDetailPage from './pages/FestivalDetailPage';
import FinancialTransparencyPage from './pages/FinancialTransparencyPage';
import MonthlyReportsPage from './pages/MonthlyReportsPage';
import UserProfilePage from './pages/UserProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AuditorDashboardPage from './pages/AuditorDashboardPage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/temples" element={<TemplesPage />} />
            <Route path="/temples/:id" element={<TempleDetailPage />} />
            <Route path="/donate" element={<DonatePage />} />
            <Route
              path="/donations/confirmation/:id"
              element={
                <ProtectedRoute>
                  <DonationConfirmationPage />
                </ProtectedRoute>
              }
            />
            <Route path="/donations" element={<DonationTransparencyPage />} />
            <Route path="/expenses" element={<ExpenseManagementPage />} />
            <Route path="/festivals" element={<FestivalsPage />} />
            <Route path="/festivals/:id" element={<FestivalDetailPage />} />
            <Route path="/transparency" element={<FinancialTransparencyPage />} />
            <Route path="/reports" element={<MonthlyReportsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/auditor"
              element={
                <ProtectedRoute roles={['auditor', 'admin']}>
                  <AuditorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
