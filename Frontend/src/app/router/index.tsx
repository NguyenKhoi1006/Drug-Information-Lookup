import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from './routes';
import { Overview } from '../pages/overview';
import { DrugCatalog } from '../pages/DrugCatalog';
import { Learning } from '../pages/learning';
import { SafetyPage } from '../pages/warning';
import { AuthPage } from "../pages/AuthPage";
import { useAuth } from '../../contexts/AuthContext';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

export default function AppRouter() {
  const { currentUser } = useAuth();

  return (
    <Routes>
      {/* Public route - redirect nếu đã login */}
      <Route 
        path="/auth" 
        element={currentUser ? <Navigate to="/" replace /> : <AuthPage />} 
      />
      
      {/* Protected routes */}
      <Route 
        path="/" 
        element={
          <ProtectedRoute>
            <Overview />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/catalog" 
        element={
          <ProtectedRoute>
            <DrugCatalog onCategorySelect={(categoryId) => {}} />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/learning" 
        element={
          <ProtectedRoute>
            <Learning onModuleSelect={(moduleId) => {}} />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/warning" 
        element={
          <ProtectedRoute>
            <SafetyPage onWarningSelect={(warningId) => {}} />
          </ProtectedRoute>
        } 
      />
      
      {/* Catch all - redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}