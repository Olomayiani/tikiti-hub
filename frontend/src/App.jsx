import { Routes, Route } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import BackgroundBlobs from '@/components/layout/BackgroundBlobs';
import EventsPage from '@/pages/EventsPage';
import OrganizersPage from '@/pages/OrganizersPage';
import AdminDashboard from '@/pages/AdminDashboard';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import BuyTicketsPage from '@/pages/BuyTicketsPage';
import PaymentReturnPage from '@/pages/PaymentReturnPage';

export default function App() {
  return (
    <div className="relative min-h-screen">
      <BackgroundBlobs />
      <Navbar />
      <Routes>
        <Route path="/" element={<EventsPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/buy-tickets/:eventId" element={<BuyTicketsPage />} />
        <Route path="/payment-return" element={<PaymentReturnPage />} />
        <Route path="/organizers" element={<OrganizersPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
      </Routes>
      <Footer />
    </div>
  );
}
