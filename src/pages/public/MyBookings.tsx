import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ClipboardList, Info, Search } from 'lucide-react'
import { useStore } from '../../store'
import { MobileShell } from '../../layouts/MobileShell'
import { RoomArt } from '../../components/art'
import { Badge, Button, Card, Empty, Input } from '../../components/ui'
import { rupiah, tglPanjang } from '../../lib/format'
import { PUBLIC_NAV, myBookings, rememberBooking } from './shared'

const STATUS = {
  menunggu_bayar: { label: 'Menunggu pembayaran DP', tone: 'butter' },
  dp_lunas: { label: 'DP lunas · menunggu verifikasi', tone: 'sky' },
  disetujui: { label: 'Disetujui', tone: 'sage' },
  ditolak: { label: 'Ditolak', tone: 'rose' },
} as const

export default function MyBookings() {
  const s = useStore()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [, bump] = useState(0)
  const list = myBookings().map(id => s.bookings.find(b => b.id === id)).filter((b): b is NonNullable<typeof b> => !!b)

  const find = () => {
    const b = s.bookings.find(x => x.code.toLowerCase() === code.trim().toLowerCase())
    if (!b) { setErr('Kode booking tidak ditemukan. Contoh: BK-0001'); return }
    rememberBooking(b.id); setCode(''); setErr(''); bump(n => n + 1)
  }

  return <MobileShell nav={PUBLIC_NAV}>
    <div className="px-5 pt-6 pb-4 flex flex-col gap-4">
      <div><h1 className="text-[22px] font-extrabold m-0">Info booking</h1><div className="text-[12.5px] text-ink-2">Pantau status pesanan kamar Anda</div></div>

      <Card className="p-4 flex flex-col gap-2.5">
        <label htmlFor="bk-code" className="text-[13px] font-semibold">Punya kode booking?</label>
        <div className="flex gap-2">
          <Input id="bk-code" value={code} onChange={e => { setCode(e.target.value); setErr('') }} onKeyDown={e => e.key === 'Enter' && find()} placeholder="BK-0001" className="flex-1" />
          <Button onClick={find} disabled={!code.trim()} aria-label="Cari booking"><Search size={16} />Cari</Button>
        </div>
        {err && <div className="text-[12.5px] text-rose-ink">{err}</div>}
      </Card>

      {list.length === 0
        ? <Card><Empty icon={<ClipboardList size={22} />} title="Belum ada booking" body="Pilih kamar yang cocok, bayar DP, dan statusnya akan muncul di sini." action={<Link to="/cari"><Button variant="soft">Cari kamar</Button></Link>} /></Card>
        : list.map(b => { const t = s.roomTypes.find(x => x.id === b.typeId)!, br = s.branches.find(x => x.id === b.branchId)!, room = s.rooms.find(r => r.id === b.roomId)!, st = STATUS[b.status]
          return <Link key={b.id} to={`/cari/status/${b.id}`} className="block"><Card className="p-3 flex gap-3 items-center">
            <RoomArt type={t.name} className="w-20 h-auto rounded-2xl shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="flex items-center gap-2"><span className="font-bold text-[14.5px] truncate">Kamar {t.name} · {room.number}</span></div>
              <div className="text-[12px] text-ink-2 truncate">{br.name} · masuk {tglPanjang(b.moveIn)}</div>
              <div className="flex items-center gap-2 flex-wrap"><Badge tone={st.tone}>{st.label}</Badge></div>
              <div className="text-[11.5px] text-ink-3 tnum">{b.code} · DP {rupiah(b.dpAmount)}</div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-ink-3" />
          </Card></Link> })}
      <Card className="p-4 flex gap-3 bg-sky/50 border-transparent">
        <Info size={18} className="text-sky-ink shrink-0 mt-0.5" />
        <div className="text-[12.5px] text-ink leading-relaxed"><b>Setelah pendaftaran disetujui</b>, akun penghuni Anda dibuat otomatis dari data yang sudah diisi. Tidak perlu mendaftar lagi: masuk dengan kode OTP ke nomor HP Anda, setujui kontrak, lalu bayar pelunasan dan deposit.</div>
      </Card>
    </div>
  </MobileShell>
}
