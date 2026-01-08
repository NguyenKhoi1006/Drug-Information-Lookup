import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from './routes';
import { Overview } from '../pages/overview';
import { DrugCatalog } from '../pages/DrugCatalog';
import { Learning } from '../pages/learning';
import { SafetyPage } from '../pages/warning';

export default function AppRouter() {
  return (
    <Routes>
        <Route path={ROUTES.CATALOG} element={<DrugCatalog onCategorySelect={(categoryId) => {}} />} />
        <Route path={ROUTES.OVERVIEW} element={<Overview />} />
        <Route path={ROUTES.LEARNING} element={<Learning onModuleSelect={(moduleId) => {}} />} />
        <Route path={ROUTES.WARNING} element={<SafetyPage onWarningSelect={(warningId) => {}} />} />
        <Route path="*" element={<Navigate to={ROUTES.OVERVIEW} replace />} />
    </Routes>
  );
}
