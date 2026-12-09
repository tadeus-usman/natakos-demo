const KEY = 'kostata-my-bookings'
export const myBookings = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export const rememberBooking = (id: string) => { try { localStorage.setItem(KEY, JSON.stringify([id, ...myBookings().filter(x => x !== id)])) } catch { /* abaikan */ } }
