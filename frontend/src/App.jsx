import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import CandidateLogin from './pages/CandidateLogin.jsx';
import CandidatePortal from './pages/CandidatePortal.jsx';
import CandidateRegister from './pages/CandidateRegister.jsx';
import Home from './pages/Home.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/candidate/register" element={<CandidateRegister />} />
          <Route path="/candidate/login" element={<CandidateLogin />} />
          <Route path="/candidate/portal" element={<CandidatePortal />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
