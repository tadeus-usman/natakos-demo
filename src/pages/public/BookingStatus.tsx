import { useNavigate, useParams } from 'react-router-dom'
import { Check, Clock, ShieldCheck, X } from 'lucide-react'
import { useStore } from '../../store'
import { MobileShell, TopBar } from '../../layouts/MobileShell'
import { RoomArt } from '../../components/art'
import { Badge, Button, Card, cn } from '../../components/ui'
import { rupiah, tglJam, tglPanjang } from '../../lib/format'

export default function BookingStatus() {
  const { bookingId } = useParams()
  const nav = useNavigate()
  const s = useStore()
  const b = s.bookings.find(x => x.id === bookingId)
  if (!b) return null
  const t = s.roomTypes.find(x => x.id === b.typeId)!, br = s.branches.find(x => x.id === b.branchId)!, room = s.rooms.find(r => r.id === b.roomId)!
  const steps: { label: string; desc: string; state: 'done' | 'now' | 'todo' | 'fail' }[] = [
    { label: 'Booking dibuat', desc: tglJam(b.createdAt), state: 'done' },
    { label: 'DP dibayar', desc: b.paidAt ? `${rupiah(b.dpAmount)} via ${b.payMethod}` : 'Menunggu pembayaran', state: b.paidAt ? 'done' : 'now' },
    { label: 'Data pendaftaran dikirim', desc: b.registration ? tglJam(b.registration.submittedAt) : 'Isi data diri dan unggah KTP', state: b.registration ? 'done' : b.paidAt ? 'now' : 'todo' },
    { label: 'Verifikasi Penjaga Kost', desc: b.status === 'disetujui' ? 'Disetujui, akun penghuni dibuat' : b.status === 'ditolak' ? `Ditolak: ${b.rejectReason}` : 'Biasanya kurang dari 1 hari kerja', state: b.status === 'disetujui' ? 'done' : b.status === 'ditolak' ? 'fail' : b.registration ? 'now' : 'todo' },
    { label: 'Setujui kontrak & pelunasan', desc: b.status === 'disetujui' ? 'Masuk ke aplikasi penghuni dengan OTP' : 'Akun penghuni dibuat otomatis setelah disetujui', state: b.status === 'disetujui' ? 'now' : 'todo' },
  ]
  return <MobileShell>
    <TopBar title="Status pesanan" back="/cari" />
    <div className="px-5 pb-8 flex flex-col gap-5">
      <Card className="p-3 flex gap-3 items-center">
        <RoomArt type={t.name} className="w-24 h-auto rounded-2xl" />
        <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><span className="font-bold">Kamar {t.name} · {room.number}</span></div>
          <div className="text-[12.5px] text-ink-2">{br.name} · masuk {tglPanjang(b.moveIn)}</div>
          <div className="mt-1"><Badge tone={b.status === 'disetujui' ? 'sage' : b.status === 'ditolak' ? 'rose' : 'lav'}>{b.code}</Badge></div></div>
      </Card>
      <Card className="p-5">
        <ol className="m-0 p-0 list-none flex flex-col">
          {steps.map((st, i) => <li key={st.label} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={cn('size-8 rounded-full grid place-items-center shrink-0', st.state === 'done' ? 'bg-primary text-white' : st.state === 'now' ? 'bg-butter text-butter-ink' : st.state === 'fail' ? 'bg-rose text-rose-ink' : 'bg-mist text-ink-3 border border-line')}>
                {st.state === 'done' ? <Check size={16} strokeWidth={3} /> : st.state === 'fail' ? <X size={16} /> : st.state === 'now' ? <Clock size={15} /> : <span className="text-[12px] font-bold">{i + 1}</span>}</span>
              {i < steps.length - 1 && <span className={cn('w-0.5 flex-1 my-1 min-h-6', st.state === 'done' ? 'bg-primary' : 'bg-line')} />}
            </div>
            <div className="pb-5"><div className="font-semibold text-[14px]">{st.label}</div><div className="text-[12.5px] text-ink-2">{st.desc}</div></div>
          </li>)}
        </ol>
      </Card>
      {b.status === 'menunggu_bayar' && <Button size="lg" block onClick={() => nav(`/cari/bayar/${b.id}`)}>Bayar DP {rupiah(b.dpAmount)}</Button>}
      {b.status === 'dp_lunas' && !b.registration && <Button size="lg" block onClick={() => nav(`/cari/daftar/${b.id}`)}>Lengkapi data diri</Button>}
      {b.status === 'dp_lunas' && b.registration && <Card className="p-4 flex flex-col gap-3 bg-sky/50 border-transparent">
        <div className="flex gap-2 text-[13px]"><ShieldCheck size={18} className="text-sky-ink shrink-0" /><span><b>Langkah demo:</b> pindah ke peran Penjaga Kost {br.name} untuk menyetujui pendaftaran ini.</span></div>
        <Button variant="dark" onClick={() => { s.setRole('penjaga'); s.setGuardBranch(b.branchId); nav('/penjaga/pendaftaran') }}>Buka sebagai Penjaga Kost</Button>
      </Card>}
      {b.status === 'disetujui' && b.tenantId && <Button size="lg" block onClick={() => { s.setRole('penghuni'); s.setTenant(b.tenantId!); nav('/penghuni') }}>Masuk ke aplikasi penghuni</Button>}
    </div>
  </MobileShell>
}
