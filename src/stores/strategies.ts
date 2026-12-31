import { ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import type { Strategy, StrategyInsert } from '@/types/strategy'

function sortByName(list: Strategy[]) {
  return list.sort((a, b) => a.name.localeCompare(b.name))
}

export const useStrategiesStore = defineStore('strategies', () => {
  const strategies = ref<Strategy[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchStrategies() {
    loading.value = true
    error.value = null
    const { data, error: err } = await supabase.from('strategies').select('*').order('name')
    if (err) error.value = err.message
    else strategies.value = data as Strategy[]
    loading.value = false
  }

  async function addStrategy(payload: StrategyInsert) {
    error.value = null
    const { data, error: err } = await supabase.from('strategies').insert(payload).select().single()
    if (err) {
      error.value = err.message
      return null
    }
    strategies.value = sortByName([...strategies.value, data as Strategy])
    return data as Strategy
  }

  async function updateStrategy(id: string, payload: Partial<StrategyInsert>) {
    error.value = null
    const { data, error: err } = await supabase
      .from('strategies')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (err) {
      error.value = err.message
      return null
    }
    strategies.value = sortByName(
      strategies.value.map((s) => (s.id === id ? (data as Strategy) : s)),
    )
    return data as Strategy
  }

  async function deleteStrategy(id: string) {
    error.value = null
    const { error: err } = await supabase.from('strategies').delete().eq('id', id)
    if (err) {
      error.value = err.message
      return false
    }
    strategies.value = strategies.value.filter((s) => s.id !== id)
    return true
  }

  function clear() {
    strategies.value = []
    error.value = null
  }

  return {
    strategies,
    loading,
    error,
    fetchStrategies,
    addStrategy,
    updateStrategy,
    deleteStrategy,
    clear,
  }
})
