import { Routes, Route } from 'react-router-dom';
import { ROUTES } from './routes';
import { Overview } from '../pages/overview';
import { DrugCatalog } from '../pages/DrugCatalog';

export default function AppRouter() {
  return (
    <Routes>
        <Route path={ROUTES.CATALOG} element={<DrugCatalog onCategorySelect={(categoryId) => {}} />} />
        <Route path={ROUTES.OVERVIEW} element={<Overview />} />
    </Routes>
  );
}
