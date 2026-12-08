import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { RequireAdmin, RequireAuth } from './components/Guard.jsx';
import Showroom from './pages/Showroom.jsx';
import CarDetail from './pages/CarDetail.jsx';
import Purchase, { PurchaseSuccess } from './pages/Purchase.jsx';
import { Login, Register } from './pages/AuthPages.jsx';
import Profile from './pages/Profile.jsx';
import { AdminInventory, CarForm, SoldCars } from './pages/Admin.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Showroom />} />
        <Route path="cars/:id" element={<RequireAuth><CarDetail /></RequireAuth>} />
        <Route path="cars/:id/buy" element={<RequireAuth><Purchase /></RequireAuth>} />
        <Route path="purchase/success" element={<RequireAuth><PurchaseSuccess /></RequireAuth>} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="admin" element={<RequireAdmin><AdminInventory /></RequireAdmin>} />
        <Route path="admin/cars/new" element={<RequireAdmin><CarForm /></RequireAdmin>} />
        <Route path="admin/cars/:id/edit" element={<RequireAdmin><CarForm /></RequireAdmin>} />
        <Route path="admin/sold" element={<RequireAdmin><SoldCars /></RequireAdmin>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
