import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Toaster } from './components/ui'
import RoleSwitcher from './components/RoleSwitcher'
import Landing from './pages/Landing'
import PublicHome from './pages/public/Home'
import MyBookings from './pages/public/MyBookings'
import RoomDetail from './pages/public/RoomDetail'
import BookingForm from './pages/public/BookingForm'
import BookingPay from './pages/public/BookingPay'
import Registration from './pages/public/Registration'
import BookingStatus from './pages/public/BookingStatus'
import TenantHome from './pages/tenant/Home'
import TenantBills from './pages/tenant/Bills'
import TenantPay from './pages/tenant/Pay'
import TenantContract from './pages/tenant/Contract'
import TenantReport from './pages/tenant/Report'
import TenantProfile from './pages/tenant/Profile'
import TenantAnnouncements from './pages/tenant/Announcements'
import GuardAnnouncements from './pages/guard/Announcements'
import GuardLayout from './pages/guard/Layout'
import GuardOverview from './pages/guard/Overview'
import GuardRooms from './pages/guard/Rooms'
import GuardRegistrations from './pages/guard/Registrations'
import GuardTenants from './pages/guard/Tenants'
import GuardBills from './pages/guard/Bills'
import GuardTickets from './pages/guard/Tickets'
import OwnerLayout from './pages/owner/Layout'
import OwnerDashboard from './pages/owner/Dashboard'
import OwnerReports from './pages/owner/Reports'
import OwnerJournals from './pages/owner/Journals'
import OwnerCoa from './pages/owner/Coa'
import OwnerTax from './pages/owner/Tax'
import OwnerRoomTypes from './pages/owner/RoomTypes'
import OwnerStaff from './pages/owner/Staff'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return <>
    <ScrollTop />
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/cari" element={<PublicHome />} />
      <Route path="/cari/info-booking" element={<MyBookings />} />
      <Route path="/cari/kamar/:typeId" element={<RoomDetail />} />
      <Route path="/cari/booking/:typeId" element={<BookingForm />} />
      <Route path="/cari/bayar/:bookingId" element={<BookingPay />} />
      <Route path="/cari/daftar/:bookingId" element={<Registration />} />
      <Route path="/cari/status/:bookingId" element={<BookingStatus />} />

      <Route path="/penghuni" element={<TenantHome />} />
      <Route path="/penghuni/tagihan" element={<TenantBills />} />
      <Route path="/penghuni/bayar/:invoiceId" element={<TenantPay />} />
      <Route path="/penghuni/kontrak" element={<TenantContract />} />
      <Route path="/penghuni/lapor" element={<TenantReport />} />
      <Route path="/penghuni/profil" element={<TenantProfile />} />
      <Route path="/penghuni/info" element={<TenantAnnouncements />} />

      <Route path="/penjaga" element={<GuardLayout />}>
        <Route index element={<GuardOverview />} />
        <Route path="kamar" element={<GuardRooms />} />
        <Route path="pendaftaran" element={<GuardRegistrations />} />
        <Route path="penghuni" element={<GuardTenants />} />
        <Route path="tagihan" element={<GuardBills />} />
        <Route path="tiket" element={<GuardTickets />} />
        <Route path="pengumuman" element={<GuardAnnouncements />} />
      </Route>

      <Route path="/owner" element={<OwnerLayout />}>
        <Route index element={<OwnerDashboard />} />
        <Route path="denah" element={<GuardRooms />} />
        <Route path="pendaftaran" element={<GuardRegistrations />} />
        <Route path="penghuni" element={<GuardTenants />} />
        <Route path="tagihan" element={<GuardBills />} />
        <Route path="tiket" element={<GuardTickets />} />
        <Route path="pengumuman" element={<GuardAnnouncements />} />
        <Route path="laporan" element={<OwnerReports />} />
        <Route path="jurnal" element={<OwnerJournals />} />
        <Route path="coa" element={<OwnerCoa />} />
        <Route path="pajak" element={<OwnerTax />} />
        <Route path="kamar" element={<OwnerRoomTypes />} />
        <Route path="penjaga" element={<OwnerStaff />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <RoleSwitcher />
    <Toaster />
  </>
}
