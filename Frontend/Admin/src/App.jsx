import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

import Login from './pages/Login';
import Landing from './pages/Landing';

// Kids views
import KidsLayout from './layouts/KidsLayout';
import Learn from './pages/kids/Learn';
import Rewards from './pages/kids/Rewards';
import KidsMessages from './pages/kids/Messages';

// Parent views
import ParentLayout from './layouts/ParentLayout';
import Dashboard from './pages/parents/Dashboard';
import ScreenTime from './pages/parents/ScreenTime';
import Gradebook from './pages/parents/Gradebook';
import ParentMessages from './pages/parents/Messages';
import Billing from './pages/parents/Billing';

// Teacher views
import TeacherLayout from './layouts/TeacherLayout';
import CurriculumBuilder from './pages/teacher/CurriculumBuilder';
import GradingQueue from './pages/teacher/GradingQueue';
import LiveSessions from './pages/teacher/LiveSessions';
import CohortAnalytics from './pages/teacher/CohortAnalytics';
import TeacherMessages from './pages/teacher/Messages';

// Admin Console
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          {/* Kids Routes */}
          <Route
            path="/kids"
            element={
              <ProtectedRoute role="kid">
                <KidsLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="learn" replace />} />
            <Route path="learn" element={<Learn />} />
            <Route path="rewards" element={<Rewards />} />
            <Route path="messages" element={<KidsMessages />} />
          </Route>

          {/* Parents Routes */}
          <Route
            path="/parents"
            element={
              <ProtectedRoute role="parent">
                <ParentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="screen-time" element={<ScreenTime />} />
            <Route path="gradebook" element={<Gradebook />} />
            <Route path="messages" element={<ParentMessages />} />
            <Route path="billing" element={<Billing />} />
          </Route>

          {/* Teacher Routes */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute role="teacher">
                <TeacherLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="curriculum" replace />} />
            <Route path="curriculum" element={<CurriculumBuilder />} />
            <Route path="grading" element={<GradingQueue />} />
            <Route path="live" element={<LiveSessions />} />
            <Route path="analytics" element={<CohortAnalytics />} />
            <Route path="messages" element={<TeacherMessages />} />
          </Route>

          {/* Admin Console (Strict role: 'admin') */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<AdminDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}