import { LayoutDashboard, FileBarChart, BookOpenText, ListTree, Percent, BedDouble, ShieldCheck, LayoutGrid, UserCheck, Users, Receipt, Wrench, Megaphone } from 'lucide-react'
import { useStore } from '../../store'
import { PanelShell } from '../../layouts/PanelShell'
import { BranchFilter } from '../../lib/scope'

export { BranchFilter }

export default function OwnerLayout() {
  const s = useStore()
  const ob = s.session.ownerBranch
  const inScope = (x: { branchId: string }) => ob === 'all' || x.branchId === ob
  const pending = s.bookings.filter(b => inScope(b) && b.status === 'dp_lunas' && b.registration).length
  const open = s.tickets.filter(t => inScope(t) && t.status !== 'selesai').length
  return <PanelShell subtitle="Owner · akses penuh" user={{ name: 'Hendra Wijaya', role: 'Owner' }} topRight={<BranchFilter />}
    nav={[
      { to: '/owner', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { section: 'Operasional', to: '/owner/denah', label: 'Denah Kamar', short: 'Denah', icon: LayoutGrid, more: true },
      { to: '/owner/pendaftaran', label: 'Pendaftaran', icon: UserCheck, badge: pending, more: true },
      { to: '/owner/penghuni', label: 'Penghuni', icon: Users, more: true },
      { to: '/owner/tagihan', label: 'Tagihan', icon: Receipt, more: true },
      { to: '/owner/tiket', label: 'Tiket', short: 'Tiket', icon: Wrench, badge: open },
      { to: '/owner/pengumuman', label: 'Pengumuman', icon: Megaphone, more: true },
      { section: 'Keuangan', to: '/owner/laporan', label: 'Laporan Keuangan', short: 'Laporan', icon: FileBarChart },
      { to: '/owner/jurnal', label: 'Jurnal', icon: BookOpenText, more: true },
      { to: '/owner/coa', label: 'Daftar Akun (COA)', icon: ListTree, more: true },
      { to: '/owner/pajak', label: 'Master Pajak', icon: Percent, more: true },
      { section: 'Pengaturan', to: '/owner/kamar', label: 'Tipe Kamar & Harga', icon: BedDouble, more: true },
      { to: '/owner/penjaga', label: 'Penjaga Kost', icon: ShieldCheck, more: true },
    ]} />
}
