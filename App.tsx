
import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import Spinner from './components/Spinner';

const Login = lazy(() => import('./components/Login'));
const SignUp = lazy(() => import('./components/SignUp'));
const LearnerDashboard = lazy(() => import('./components/LearnerDashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

const App: React.FC = () => {
  const { user, loading, userData } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <Spinner />
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen bg-gray-100"><Spinner /></div>}>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to={userData?.role === 'admin' ? '/admin' : '/dashboard'} replace />} />
        <Route path="/signup" element={!user ? <SignUp /> : <Navigate to={userData?.role === 'admin' ? '/admin' : '/dashboard'} replace />} />
        
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute roles={['learner']}>
              <LearnerDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to={user ? (userData?.role === 'admin' ? '/admin' : '/dashboard') : '/login'} replace />} />
      </Routes>
    </Suspense>
  );
};

export default App;
