import { ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import type { Trade, TradeInsert } from '@/types/trade'

function sortByDate(list: Trade[]) {
  return list.sort((a, b) => b.opened_at.localeCompare(a.opened_at))
}

export const useTradesStore = defineStore('trades', () => {
  const trades = ref<Trade[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchTrades() {
    loading.value = true
    error.value = null
    const { data, error: err } = await supabase
      .from('trades')
      .select('*')
      .order('opened_at', { ascending: false })

    if (err) error.value = err.message
    else trades.value = data as Trade[]
    loading.value = false
  }

  async function addTrade(payload: TradeInsert) {
    error.value = null
    const { data, error: err } = await supabase.from('trades').insert(payload).select().single()
    if (err) {
      error.value = err.message
      return null
    }
    trades.value = sortByDate([...trades.value, data as Trade])
    return data as Trade
  }

  async function updateTrade(id: string, payload: Partial<TradeInsert>) {
    error.value = null
    const { data, error: err } = await supabase
      .from('trades')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (err) {
      error.value = err.message
      return null
    }
    trades.value = sortByDate(trades.value.map((t) => (t.id === id ? (data as Trade) : t)))
    return data as Trade
  }

  async function deleteTrade(id: string) {
    error.value = null
    const { error: err } = await supabase.from('trades').delete().eq('id', id)
    if (err) {
      error.value = err.message
      return false
    }
    trades.value = trades.value.filter((t) => t.id !== id)
    return true
  }

  // Se llama al cerrar sesión para no dejar datos de otro usuario en memoria
  function clear() {
    trades.value = []
    error.value = null
  }

  return { trades, loading, error, fetchTrades, addTrade, updateTrade, deleteTrade, clear }
})
