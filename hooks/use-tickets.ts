"use client"

import { useState, useEffect, useMemo } from "react"
import { getTickets, type Ticket, type TicketEstado } from "@/lib/tickets"

export function useTickets(filterEstados?: TicketEstado[]) {
  const [allTickets, setAllTickets] = useState<Ticket[]>([])

  useEffect(() => {
    // Initial load
    setAllTickets(getTickets())

    // Listen for changes from same tab (custom event)
    const handleUpdate = () => setAllTickets(getTickets())
    window.addEventListener("tickets-updated", handleUpdate)

    // Listen for changes from other tabs (storage event)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "proceso_tickets") setAllTickets(getTickets())
    }
    window.addEventListener("storage", handleStorage)

    // Poll every 3 seconds
    const interval = setInterval(() => {
      setAllTickets(getTickets())
    }, 3000)

    return () => {
      window.removeEventListener("tickets-updated", handleUpdate)
      window.removeEventListener("storage", handleStorage)
      clearInterval(interval)
    }
  }, [])

  // Memoize the filtered list based on the serialized filter key
  const filterKey = filterEstados ? filterEstados.slice().sort().join(",") : ""

  const tickets = useMemo(() => {
    if (!filterKey) return allTickets
    const estados = filterKey.split(",") as TicketEstado[]
    return allTickets.filter((t) => estados.includes(t.estado))
  }, [allTickets, filterKey])

  const refresh = () => setAllTickets(getTickets())

  return { tickets, refresh }
}

export function useElapsedTime(startTime?: string) {
  const [elapsed, setElapsed] = useState("")

  useEffect(() => {
    if (!startTime) {
      setElapsed("--:--")
      return
    }

    const update = () => {
      const start = new Date(startTime).getTime()
      const now = Date.now()
      const diffMs = now - start
      const totalMinutes = Math.floor(diffMs / 60000)
      const hours = Math.floor(totalMinutes / 60)
      const minutes = totalMinutes % 60
      const seconds = Math.floor((diffMs % 60000) / 1000)

      if (hours > 0) {
        setElapsed(
          `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`
        )
      } else {
        setElapsed(
          `${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`
        )
      }
    }

    update()
    const interval = setInterval(update, 1000)
    return () => clearInterval(interval)
  }, [startTime])

  return elapsed
}

export function isOverdue(startTime: string | undefined, estimatedMinutes: number): boolean {
  if (!startTime) return false
  const start = new Date(startTime).getTime()
  const now = Date.now()
  const diffMinutes = (now - start) / 60000
  return diffMinutes > estimatedMinutes
}
