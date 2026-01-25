import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from './routes';
import { OverviewSection } from '../pages/overview';
import { Search } from '../pages/search';
import { DrugCatalog } from '../pages/DrugCatalog';
import  DrugEffectsPage from '../pages/Medicine-effects';
import DrugInteractionPage from '../pages/Interact';
import  SafetyPage from '../pages/warning';
import { AddMedicalRecordModal } from '../pages/Med_profile';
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
            <OverviewSection 
            onNavigate={() => {}}
            medicationCount={0} />
          </ProtectedRoute>
        } 
      />

      <Route 
        path="/search" 
        element={
          <ProtectedRoute>
            <Search />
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
        path="/medicine-effects" 
        element={
          <ProtectedRoute>
            <DrugEffectsPage />
          </ProtectedRoute>
        } 
      />

      <Route 
        path="/interact" 
        element={
          <ProtectedRoute>
            <DrugInteractionPage />
          </ProtectedRoute>
        } 
      />

      <Route 
        path="/warnings" 
        element={
          <ProtectedRoute>
            <SafetyPage/>
          </ProtectedRoute>
        } 
      />

      <Route 
        path="/med_profile" 
        element={
          <ProtectedRoute>
            <AddMedicalRecordModal
            isOpen={true} onSubmit={() => {}} />
          </ProtectedRoute>
        } 
      />
      
      {/* Catch all - redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}