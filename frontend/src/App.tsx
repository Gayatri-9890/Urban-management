import React from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import Profile from './pages/Profile'
import Landing from './pages/Landing'
import CitizenDashboard from './pages/dashboards/CitizenDashboard'
import WorkerDashboard from './pages/dashboards/WorkerDashboard'
import SupervisorDashboard from './pages/dashboards/SupervisorDashboard'
import CitizenReport from './pages/CitizenReport'
import AdminDashboard from './pages/dashboards/AdminDashboard'
import ProtectedRoute from './components/ProtectedRoute'
import BinsAdmin from './pages/admin/BinsAdmin'
import DemoScreen from './pages/DemoScreen'

function AppRoutes() {
    const location = useLocation()
    return (
        <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot" element={<ForgotPassword />} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/dashboard/citizen" element={<ProtectedRoute allowedRoles={['citizen', 'worker', 'supervisor', 'admin']}><CitizenDashboard /></ProtectedRoute>} />
                <Route path="/report" element={<ProtectedRoute allowedRoles={['citizen', 'worker', 'supervisor', 'admin']}><CitizenReport /></ProtectedRoute>} />
                <Route path="/dashboard/worker" element={<ProtectedRoute allowedRoles={['worker', 'supervisor', 'admin']}><WorkerDashboard /></ProtectedRoute>} />
                <Route path="/dashboard/supervisor" element={<ProtectedRoute allowedRoles={['supervisor', 'admin']}><SupervisorDashboard /></ProtectedRoute>} />
                <Route path="/dashboard/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/bins" element={<ProtectedRoute allowedRoles={['admin']}><BinsAdmin /></ProtectedRoute>} />
                <Route path="/demo" element={<DemoScreen />} />
                <Route path="/" element={<Landing />} />
            </Routes>
        </AnimatePresence>
    )
}

export default function App() {
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    )
}
