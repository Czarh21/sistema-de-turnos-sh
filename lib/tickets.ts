export type TicketEstado =
  | "en_impresion"
  | "listo_para_laminado"
  | "en_laminado"
  | "terminado"

export interface Ticket {
  id: string
  ticketPOS: string
  cliente: string
  tiempoImpresion: number // minutos
  tiempoLaminado: number // minutos
  estado: TicketEstado
  creadoEn: string
  inicioImpresion?: string
  finImpresion?: string
  inicioLaminado?: string
  finLaminado?: string
  realizadoPorImpresion?: string
  realizadoPorLaminado?: string
  notas?: string
}

const STORAGE_KEY = "proceso_tickets"

export function getTickets(): Ticket[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveTickets(tickets: Ticket[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets))
  // Dispatch a custom event so other components in the same tab can react
  window.dispatchEvent(new Event("tickets-updated"))
}

export function addTicket(
  data: Pick<
    Ticket,
    | "ticketPOS"
    | "cliente"
    | "tiempoImpresion"
    | "tiempoLaminado"
    | "realizadoPorImpresion"
    | "notas"
  >
): Ticket {
  const tickets = getTickets()
  const now = new Date().toISOString()
  const newTicket: Ticket = {
    id: crypto.randomUUID(),
    ticketPOS: data.ticketPOS,
    cliente: data.cliente,
    tiempoImpresion: data.tiempoImpresion,
    tiempoLaminado: data.tiempoLaminado,
    estado: "en_impresion",
    creadoEn: now,
    inicioImpresion: now,
    realizadoPorImpresion: data.realizadoPorImpresion || undefined,
    notas: data.notas || undefined,
  }
  tickets.unshift(newTicket)
  saveTickets(tickets)
  return newTicket
}

export function updateTicket(
  id: string,
  updates: Partial<Omit<Ticket, "id">>
): Ticket | null {
  const tickets = getTickets()
  const idx = tickets.findIndex((t) => t.id === id)
  if (idx === -1) return null
  tickets[idx] = { ...tickets[idx], ...updates }
  saveTickets(tickets)
  return tickets[idx]
}

export function marcarListoParaLaminado(id: string): Ticket | null {
  return updateTicket(id, {
    estado: "listo_para_laminado",
    finImpresion: new Date().toISOString(),
  })
}

export function iniciarLaminado(
  id: string,
  realizadoPor?: string
): Ticket | null {
  return updateTicket(id, {
    estado: "en_laminado",
    inicioLaminado: new Date().toISOString(),
    realizadoPorLaminado: realizadoPor || undefined,
  })
}

export function terminarLaminado(id: string): Ticket | null {
  return updateTicket(id, {
    estado: "terminado",
    finLaminado: new Date().toISOString(),
  })
}

export function deleteTicket(id: string): boolean {
  const tickets = getTickets()
  const filtered = tickets.filter((t) => t.id !== id)
  if (filtered.length === tickets.length) return false
  saveTickets(filtered)
  return true
}
