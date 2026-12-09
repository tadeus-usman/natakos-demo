import { Home, ClipboardList } from 'lucide-react'
import type { NavItem } from '../../layouts/MobileShell'

const KEY = 'natakos-my-bookings'
export const myBookings = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export const rememberBooking = (id: string) => { try { localStorage.setItem(KEY, JSON.stringify([id, ...myBookings().filter(x => x !== id)])) } catch { /* abaikan */ } }

export const PUBLIC_NAV: NavItem[] = [
  { to: '/cari', label: 'Beranda', icon: Home, end: true },
  { to: '/cari/info-booking', label: 'Info', icon: ClipboardList },
]
