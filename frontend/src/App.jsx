import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ProgramProvider } from './context/ProgramContext'

import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import ProgramsPage from './pages/ProgramsPage'
import ProgramBuilderPage from './pages/ProgramBuilderPage'
import RulesPage from './pages/RulesPage'
import TiersPage from './pages/TiersPage'
import RewardsPage from './pages/RewardsPage'
import CampaignsPage from './pages/CampaignsPage'
import CustomersPage from './pages/CustomersPage'
import SimulationPage from './pages/SimulationPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AdminPage from './pages/AdminPage'
import Layout from './components/Layout'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Loading Loyalty Architect...</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <ProgramProvider>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="programs" element={<ProgramsPage />} />
            <Route path="programs/new" element={<ProgramBuilderPage />} />
            <Route path="programs/:programId/rules" element={<RulesPage />} />
            <Route path="programs/:programId/tiers" element={<TiersPage />} />
            <Route path="programs/:programId/rewards" element={<RewardsPage />} />
            <Route path="programs/:programId/campaigns" element={<CampaignsPage />} />
            <Route path="programs/:programId/customers" element={<CustomersPage />} />
            <Route path="programs/:programId/simulation" element={<SimulationPage />} />
            <Route path="programs/:programId/analytics" element={<AnalyticsPage />} />
            <Route path="admin" element={<AdminPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ProgramProvider>
    </AuthProvider>
  )
}
