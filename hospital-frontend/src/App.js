import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import PatientRegister from './pages/patient/PatientRegister';
import Navbar from './components/Navbar';

// الاستيرادات الأساسية للوحات التحكم
import AdminDashboard from './pages/admin/AdminDashboard';
import NurseDashboard from './pages/Nurse/NurseDashboard';
import EmployeeDashboard from './pages/Employee/EmployeeDashboard';
import DoctorDashboard from './pages/Doctor/DoctorDashboard'; 
import UserRegistration from './pages/admin/UserRegistration'; 
import AIConsultation from './pages/patient/AIConsultationEntry';
import PatientDashboard from './pages/patient/PatientDashboard';
import TechnicianDashboard from './pages/TechnicianDashboard';

// استيرادات واجهات الإدارة والمرافق (تأكد أن كل سطر موجود مرة واحدة فقط)
import DepartmentEntry from './pages/admin/DepartmentEntry';
import DepartmentList from './pages/admin/DepartmentList';
import RoomEntry from './pages/admin/RoomEntry';
import RoomList from './pages/admin/RoomList';
import InsuranceCompanyEntry from './pages/admin/InsuranceCompanyEntry';
import PatientHistoryView from './pages/admin/PatientHistoryView';

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('role');
  if (!token) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(userRole)) return <Navigate to="/login" />;
  return children;
}

function App() {
  return (
    <Router>
      <Navbar />
      <div className="pt-4">
        <Routes>
          <Route path="/technician/dashboard" element={<TechnicianDashboard />} />
          <Route path="/admin/patient-history/:id" element={<ProtectedRoute allowedRoles={['admin']}><PatientHistoryView /></ProtectedRoute>} />
          {/* المسارات العامة */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<PatientRegister />} />

          {/* لوحة المريض */}
          <Route path="/patient/dashboard" element={
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          } />
          <Route path="/ai-consultation" element={<ProtectedRoute allowedRoles={['patient']}><AIConsultation /></ProtectedRoute>} />

          {/* مسارات الإدارة والكادر الطبي */}
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/register-user" element={<ProtectedRoute allowedRoles={['admin']}><UserRegistration /></ProtectedRoute>} />
          
          <Route path="/doctor-dashboard" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
          <Route path="/nurse-dashboard" element={<ProtectedRoute allowedRoles={['nurse']}><NurseDashboard /></ProtectedRoute>} />
          <Route path="/employee-dashboard" element={<ProtectedRoute allowedRoles={['employee']}><EmployeeDashboard /></ProtectedRoute>} />

          {/* 🟢 روابط إدارة المرافق (أقسام، غرف، تأمين) - منظمة وبدون تكرار */}
          <Route path="/admin/departments" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><DepartmentList /></ProtectedRoute>} />
          <Route path="/admin/add-department" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><DepartmentEntry /></ProtectedRoute>} />
          
          <Route path="/admin/rooms" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><RoomList /></ProtectedRoute>} />
          <Route path="/admin/add-room" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><RoomEntry /></ProtectedRoute>} />
          
          <Route path="/admin/add-insurance" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><InsuranceCompanyEntry /></ProtectedRoute>} />

          {/* توجيه الصفحة الرئيسية */}
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;