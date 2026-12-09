import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { buildSeed, type DemoData } from './data/seed'
import type { Account, Announcement, AnnouncementKind, Booking, Contract, Invoice, Journal, PayMethod, Registration, RoomStatus, RoomType, Tax, Ticket, TicketCategory, TicketStatus, Tenant } from './data/types'
import { addDays, bulanTahun, iso, period, uid } from './lib/format'
import { SERVICE_FEE, buildInvoiceLines, jDepositReturn, jDpPaid, jDpRefund, jInvoiceIssued, jInvoicePaid, jTicketCost, makeJournal } from './lib/ledger'

export type Role = 'calon' | 'penghuni' | 'penjaga' | 'owner'

export interface Toast { id: string; title: string; body?: string; tone?: 'ok' | 'info' | 'warn' }

interface Session { role: Role | null; tenantId: string; guardBranchId: string; ownerBranch: string }

interface Actions {
  setRole: (r: Role | null) => void
  setGuardBranch: (id: string) => void
  setOwnerBranch: (id: string) => void
  setTenant: (id: string) => void
  toast: (t: Omit<Toast, 'id'>) => void
  dismiss: (id: string) => void
  resetDemo: () => void

  createBooking: (x: { typeId: string; name: string; phone: string; email: string; moveIn: string; months: number }) => string | null
  payBooking: (id: string, method: PayMethod) => void
  submitRegistration: (id: string, reg: Omit<Registration, 'submittedAt'>) => void
  approveBooking: (id: string) => void
  rejectBooking: (id: string, reason: string) => void

  signContract: (contractId: string) => void
  payInvoice: (id: string, method: PayMethod) => void
  issueMonthlyInvoices: () => number

  createTicket: (x: { roomId: string; tenantId?: string; category: TicketCategory; title: string; desc: string; priority: Ticket['priority']; hasPhoto: boolean; by: string }) => string
  updateTicket: (id: string, status: TicketStatus, note: string, by: string, cost?: number) => void

  checkout: (contractId: string, deduction: number, note: string, toRepair: boolean) => void
  setRoomStatus: (roomId: string, status: RoomStatus) => void

  updateRoomType: (id: string, patch: Partial<RoomType>) => void
  upsertTax: (t: Tax) => void
  toggleAccount: (code: string) => void
  addAccount: (a: Account) => void
  addManualJournal: (j: Omit<Journal, 'id' | 'number'>) => void

  addAnnouncement: (x: { branchId: string; title: string; body: string; kind: AnnouncementKind; by: string }) => void
  deleteAnnouncement: (id: string) => void
  markAnnouncementsRead: (tenantId: string, ids: string[]) => void
}

type Extra = { announcements: Announcement[]; announcementRead: Record<string, string[]> }
export type State = DemoData & Extra & { session: Session; toasts: Toast[] } & Actions

const nowIso = () => new Date().toISOString()
const today = () => iso(new Date())

const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString()
const seedAnnouncements = (): Announcement[] => [
  { id: 'an1', branchId: 'all', kind: 'Info', title: 'Selamat datang di aplikasi Natakos', body: 'Mulai sekarang tagihan, laporan kerusakan, dan pengumuman kost bisa dilihat langsung dari aplikasi ini.', createdAt: ago(96), by: 'Hendra Wijaya (Owner)' },
  { id: 'an2', branchId: 'b1', kind: 'Pemeliharaan', title: 'Air mati sementara Kamis pagi', body: 'Ada pembersihan tandon air pada Kamis pukul 09.00 sampai 11.00. Mohon tampung air secukupnya sebelum jam tersebut.', createdAt: ago(20), by: 'Penjaga Kost Melati' },
  { id: 'an3', branchId: 'b1', kind: 'Acara', title: 'Kumpul penghuni Sabtu malam', body: 'Santai bareng di dapur bersama, Sabtu pukul 19.30. Snack dan minuman disediakan pengelola.', createdAt: ago(6), by: 'Penjaga Kost Melati' },
  { id: 'an4', branchId: 'all', kind: 'Penting', title: 'Jatuh tempo pembayaran setiap tanggal 10', body: 'Mohon bayar sebelum tanggal 10 setiap bulan lewat menu Tagihan. Pembayaran bisa dengan QRIS, Virtual Account, atau e-wallet.', createdAt: ago(48), by: 'Hendra Wijaya (Owner)' },
]

const fresh = (): DemoData & Extra & { session: Session; toasts: Toast[] } => {
  const d = buildSeed(new Date())
  return { ...d, announcements: seedAnnouncements(), announcementRead: {}, session: { role: null, tenantId: d.demoTenantId, guardBranchId: 'b1', ownerBranch: 'all' }, toasts: [] }
}

export const useStore = create<State>()(persist((set, get) => {
  const nextJournal = (): number => { const n = get().seq.journal + 1; set(s => ({ seq: { ...s.seq, journal: n } })); return n }
  const post = (fn: (no: number) => Journal) => { const j = fn(nextJournal()); set(s => ({ journals: [...s.journals, j] })); return j }
  const nextNo = (k: 'invoice' | 'ticket' | 'booking' | 'contract') => { const n = get().seq[k] + 1; set(s => ({ seq: { ...s.seq, [k]: n } })); return n }
  const roomType = (roomId: string) => { const s = get(); const room = s.rooms.find(r => r.id === roomId)!; return s.roomTypes.find(t => t.id === room.typeId)! }
  const patchRoom = (roomId: string, status: RoomStatus) => set(s => ({ rooms: s.rooms.map(r => r.id === roomId ? { ...r, status } : r) }))

  return {
    ...fresh(),

    setRole: role => set(s => ({ session: { ...s.session, role } })),
    setGuardBranch: guardBranchId => set(s => ({ session: { ...s.session, guardBranchId } })),
    setOwnerBranch: ownerBranch => set(s => ({ session: { ...s.session, ownerBranch } })),
    setTenant: tenantId => set(s => ({ session: { ...s.session, tenantId } })),
    toast: t => { const id = uid(); set(s => ({ toasts: [...s.toasts, { ...t, id }] })); setTimeout(() => get().dismiss(id), 5200) },
    dismiss: id => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
    resetDemo: () => { const role = get().session.role; set({ ...fresh() }); set(s => ({ session: { ...s.session, role } })) },

    createBooking: ({ typeId, name, phone, email, moveIn, months }) => {
      const s = get()
      const type = s.roomTypes.find(t => t.id === typeId)!
      const room = s.rooms.filter(r => r.typeId === typeId && r.status === 'kosong').sort((a, b) => a.number.localeCompare(b.number))[0]
      if (!room) return null
      const now = new Date()
      const b: Booking = {
        id: uid(), code: `BK-${String(nextNo('booking')).padStart(4, '0')}`, branchId: type.branchId, typeId, roomId: room.id, name, phone, email, moveIn, months,
        dpAmount: Math.round(type.price * type.dpPercent / 100), status: 'menunggu_bayar', createdAt: now.toISOString(), holdUntil: new Date(now.getTime() + 864e5).toISOString(),
      }
      set(st => ({ bookings: [...st.bookings, b] }))
      patchRoom(room.id, 'hold')
      return b.id
    },
    payBooking: (id, method) => {
      const b = get().bookings.find(x => x.id === id)!
      const paid = { ...b, status: 'dp_lunas' as const, payMethod: method, paidAt: nowIso() }
      set(s => ({ bookings: s.bookings.map(x => x.id === id ? paid : x) }))
      patchRoom(b.roomId, 'dipesan')
      post(no => jDpPaid(no, paid, method, today()))
    },
    submitRegistration: (id, reg) => set(s => ({ bookings: s.bookings.map(x => x.id === id ? { ...x, registration: { ...reg, submittedAt: nowIso() } } : x) })),
    approveBooking: id => {
      const s = get()
      const b = s.bookings.find(x => x.id === id)!
      const reg = b.registration!
      const type = s.roomTypes.find(t => t.id === b.typeId)!
      const tenant: Tenant = { id: uid(), branchId: b.branchId, roomId: b.roomId, name: reg.name, phone: reg.phone, email: reg.email, nik: reg.nik, job: reg.job, emergencyName: reg.emergencyName, emergencyPhone: reg.emergencyPhone, status: 'aktif', joinedAt: b.moveIn }
      const cn = nextNo('contract')
      const c: Contract = {
        id: uid(), number: `KTR/${today().slice(2, 4)}${today().slice(5, 7)}/${String(cn).padStart(4, '0')}`, tenantId: tenant.id, roomId: b.roomId, branchId: b.branchId,
        start: b.moveIn, months: b.months, monthlyRent: type.price, serviceFee: SERVICE_FEE, deposit: type.deposit, status: 'menunggu_persetujuan', depositStatus: 'belum',
      }
      const issue = today()
      const inv: Invoice = {
        id: uid(), number: `INV/${issue.slice(2, 4)}${issue.slice(5, 7)}/${String(nextNo('invoice')).padStart(4, '0')}`, tenantId: tenant.id, contractId: c.id, branchId: b.branchId,
        kind: 'pelunasan', period: period(b.moveIn), issueDate: issue, dueDate: iso(addDays(b.moveIn, -1)) < issue ? issue : iso(addDays(b.moveIn, -1)),
        lines: buildInvoiceLines('pelunasan', c, type, s.taxes, issue, b.dpAmount, 'bulan pertama'), total: 0, status: 'belum_bayar',
      }
      inv.total = inv.lines.reduce((a, l) => a + l.amount, 0)
      set(st => ({
        tenants: [...st.tenants, tenant], contracts: [...st.contracts, c], invoices: [...st.invoices, inv],
        bookings: st.bookings.map(x => x.id === id ? { ...x, status: 'disetujui', tenantId: tenant.id } : x),
        session: { ...st.session, tenantId: tenant.id },
      }))
      post(no => jInvoiceIssued(no, inv, c, type, s.taxes, b.dpAmount))
    },
    rejectBooking: (id, reason) => {
      const b = get().bookings.find(x => x.id === id)!
      set(s => ({ bookings: s.bookings.map(x => x.id === id ? { ...x, status: 'ditolak', rejectReason: reason } : x) }))
      patchRoom(b.roomId, 'kosong')
      if (b.paidAt) post(no => jDpRefund(no, b, today()))
    },

    signContract: contractId => {
      const s = get(), c = s.contracts.find(x => x.id === contractId)!, t = s.tenants.find(x => x.id === c.tenantId)!
      const consent = { at: nowIso(), phone: t.phone, device: navigator.userAgent.includes('Mobile') ? 'Browser · Mobile' : 'Browser · Desktop', ip: '103.47.' + Math.floor(Math.random() * 200 + 20) + '.' + Math.floor(Math.random() * 200 + 20), docHash: (uid() + uid() + uid()).slice(0, 24) }
      set(st => ({ contracts: st.contracts.map(x => x.id === contractId ? { ...x, status: 'aktif', consent } : x) }))
    },
    payInvoice: (id, method) => {
      const inv = get().invoices.find(x => x.id === id)!
      const paid: Invoice = { ...inv, status: 'lunas', method, paidAt: nowIso() }
      set(s => ({ invoices: s.invoices.map(x => x.id === id ? paid : x) }))
      post(no => jInvoicePaid(no, paid, method, today()))
      if (inv.kind === 'pelunasan') {
        const c = get().contracts.find(x => x.id === inv.contractId)!
        set(s => ({ contracts: s.contracts.map(x => x.id === c.id ? { ...x, depositStatus: 'ditahan' } : x) }))
        patchRoom(c.roomId, 'terisi')
      }
    },
    issueMonthlyInvoices: () => {
      const s = get(), p = period(new Date()), issue = today()
      let count = 0
      for (const c of s.contracts.filter(x => x.status === 'aktif')) {
        if (period(c.start) >= p) continue
        if (get().invoices.some(i => i.contractId === c.id && i.period === p)) continue
        const type = roomType(c.roomId)
        const inv: Invoice = {
          id: uid(), number: `INV/${p.slice(2, 4)}${p.slice(5, 7)}/${String(nextNo('invoice')).padStart(4, '0')}`, tenantId: c.tenantId, contractId: c.id, branchId: c.branchId,
          kind: 'bulanan', period: p, issueDate: issue, dueDate: p + '-10', lines: buildInvoiceLines('bulanan', c, type, s.taxes, issue, 0, bulanTahun(p)), total: 0, status: 'belum_bayar',
        }
        inv.total = inv.lines.reduce((a, l) => a + l.amount, 0)
        set(st => ({ invoices: [...st.invoices, inv] }))
        post(no => jInvoiceIssued(no, inv, c, type, s.taxes, 0))
        count++
      }
      return count
    },

    createTicket: ({ roomId, tenantId, category, title, desc, priority, hasPhoto, by }) => {
      const room = get().rooms.find(r => r.id === roomId)!, p = period(new Date())
      const t: Ticket = {
        id: uid(), number: `TK-${p.slice(2, 4)}${p.slice(5, 7)}-${String(nextNo('ticket')).padStart(3, '0')}`, branchId: room.branchId, roomId, tenantId, category, title, desc, priority,
        status: 'menunggu', cost: 0, createdAt: nowIso(), updates: [{ at: nowIso(), status: 'menunggu', note: 'Laporan dibuat', by }], hasPhoto,
      }
      set(s => ({ tickets: [...s.tickets, t] }))
      return t.id
    },
    updateTicket: (id, status, note, by, cost) => {
      const t = get().tickets.find(x => x.id === id)!
      const done = status === 'selesai'
      const next: Ticket = { ...t, status, handledBy: t.handledBy ?? by, cost: done ? (cost ?? 0) : t.cost, doneAt: done ? nowIso() : t.doneAt, updates: [...t.updates, { at: nowIso(), status, note, by }] }
      set(s => ({ tickets: s.tickets.map(x => x.id === id ? next : x) }))
      if (done && next.cost > 0) {
        const room = get().rooms.find(r => r.id === t.roomId)!
        post(no => jTicketCost(no, next, room.number, today()))
        if (room.status === 'perbaikan' && !get().tickets.some(x => x.roomId === room.id && x.id !== id && x.status !== 'selesai' && x.priority === 'Tinggi')) patchRoom(room.id, 'kosong')
      }
    },

    checkout: (contractId, deduction, note, toRepair) => {
      const s = get(), c = s.contracts.find(x => x.id === contractId)!, t = s.tenants.find(x => x.id === c.tenantId)!
      set(st => ({
        contracts: st.contracts.map(x => x.id === contractId ? { ...x, status: 'selesai', depositStatus: 'dikembalikan', depositDeduction: deduction, depositNote: note, endedAt: nowIso() } : x),
        tenants: st.tenants.map(x => x.id === t.id ? { ...x, status: 'keluar' } : x),
      }))
      patchRoom(c.roomId, toRepair ? 'perbaikan' : 'kosong')
      if (c.depositStatus === 'ditahan') post(no => jDepositReturn(no, c, deduction, today(), t.name))
    },
    setRoomStatus: (roomId, status) => patchRoom(roomId, status),

    updateRoomType: (id, patch) => set(s => ({ roomTypes: s.roomTypes.map(t => t.id === id ? { ...t, ...patch } : t) })),
    upsertTax: t => set(s => ({ taxes: s.taxes.some(x => x.id === t.id) ? s.taxes.map(x => x.id === t.id ? t : x) : [...s.taxes, t] })),
    toggleAccount: code => set(s => ({ accounts: s.accounts.map(a => a.code === code ? { ...a, active: !a.active } : a) })),
    addAccount: a => set(s => ({ accounts: [...s.accounts, a].sort((x, y) => x.code.localeCompare(y.code)) })),
    addAnnouncement: x => set(s => ({ announcements: [{ ...x, id: uid(), createdAt: nowIso() }, ...s.announcements] })),
    deleteAnnouncement: id => set(s => ({ announcements: s.announcements.filter(a => a.id !== id) })),
    markAnnouncementsRead: (tenantId, ids) => set(s => {
      const cur = s.announcementRead[tenantId] ?? []
      const add = ids.filter(i => !cur.includes(i))
      return add.length ? { announcementRead: { ...s.announcementRead, [tenantId]: [...cur, ...add] } } : s
    }),
    addManualJournal: j => { post(no => makeJournal(no, j.date, j.branchId, j.desc, j.source, j.lines)) },
  }
}, {
  name: 'natakos-demo-v1',
  storage: createJSONStorage(() => localStorage),
  partialize: s => { const { toasts, ...rest } = s; return rest as unknown as State },
  version: 1,
  // data lama di browser belum punya pengumuman: lengkapi dari data awal
  merge: (saved, cur) => ({ ...cur, ...(saved as object), announcements: (saved as State).announcements ?? cur.announcements, announcementRead: (saved as State).announcementRead ?? {} }),
}))

// Selector bantu
export const useBranchName = () => { const branches = useStore(s => s.branches); return (id: string) => branches.find(b => b.id === id)?.name ?? '' }
