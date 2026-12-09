import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

import Home from "./pages/Home.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import ChangePassword from "./pages/ChangePassword.jsx";
import HostelAdminDashboard from "./pages/HostelAdminDashboard.jsx";
import MessAdminDashboard from "./pages/MessAdminDashboard.jsx";
import StudentDashboard from "./pages/StudentDashboard.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
import HostelAttendance from "./pages/HostelAttendance.jsx";
import StudentAttendance from "./pages/StudentAttendance.jsx";
import NoticesAdmin from "./pages/NoticesAdmin.jsx";
import StudentNotices from "./pages/StudentNotices.jsx";
import MessMenuAdmin from "./pages/MessMenuAdmin.jsx";
import StudentMenu from "./pages/StudentMenu.jsx";
import AlertsAdmin from "./pages/AlertsAdmin.jsx";
import StudentAlerts from "./pages/StudentAlerts.jsx";
import ComplaintsAdmin from "./pages/ComplaintsAdmin.jsx";
import StudentComplaints from "./pages/StudentComplaints.jsx";

// Each <Route> maps a URL to a page.
// <ProtectedRoute roles={[...]}> decides who is allowed to open it.
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
          <Route path="/admin/hostel" element={<ProtectedRoute roles={["hostel_admin"]}><HostelAdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/hostel/attendance" element={<ProtectedRoute roles={["hostel_admin"]}><HostelAttendance /></ProtectedRoute>} />
          <Route path="/admin/hostel/notices" element={<ProtectedRoute roles={["hostel_admin"]}><NoticesAdmin /></ProtectedRoute>} />
          <Route path="/admin/hostel/alerts" element={<ProtectedRoute roles={["hostel_admin"]}><AlertsAdmin /></ProtectedRoute>} />
          <Route path="/admin/hostel/complaints" element={<ProtectedRoute roles={["hostel_admin"]}><ComplaintsAdmin /></ProtectedRoute>} />
          <Route path="/admin/hostel/:section" element={<ProtectedRoute roles={["hostel_admin"]}><ComingSoon /></ProtectedRoute>} />
          <Route path="/admin/mess" element={<ProtectedRoute roles={["mess_admin"]}><MessAdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/mess/notices" element={<ProtectedRoute roles={["mess_admin"]}><NoticesAdmin /></ProtectedRoute>} />
          <Route path="/admin/mess/menu" element={<ProtectedRoute roles={["mess_admin"]}><MessMenuAdmin /></ProtectedRoute>} />
          <Route path="/admin/mess/alerts" element={<ProtectedRoute roles={["mess_admin"]}><AlertsAdmin /></ProtectedRoute>} />
          <Route path="/admin/mess/complaints" element={<ProtectedRoute roles={["mess_admin"]}><ComplaintsAdmin /></ProtectedRoute>} />
          <Route path="/admin/mess/:section" element={<ProtectedRoute roles={["mess_admin"]}><ComingSoon /></ProtectedRoute>} />
          <Route path="/student" element={<ProtectedRoute roles={["student"]}><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/attendance" element={<ProtectedRoute roles={["student"]}><StudentAttendance /></ProtectedRoute>} />
          <Route path="/student/notices" element={<ProtectedRoute roles={["student"]}><StudentNotices /></ProtectedRoute>} />
          <Route path="/student/menu" element={<ProtectedRoute roles={["student"]}><StudentMenu /></ProtectedRoute>} />
          <Route path="/student/alerts" element={<ProtectedRoute roles={["student"]}><StudentAlerts /></ProtectedRoute>} />
          <Route path="/student/complaints" element={<ProtectedRoute roles={["student"]}><StudentComplaints /></ProtectedRoute>} />
          <Route path="/student/:section" element={<ProtectedRoute roles={["student"]}><ComingSoon /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}