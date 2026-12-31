<script setup lang="ts">
import { onMounted } from 'vue'
import { useTradesStore } from '@/stores/trades'
import { fmt, fmtDate } from '@/utils/format'
import { checklistProgress } from '@/utils/checklist'
import type { TradeChecklistItem } from '@/types/trade'

const store = useTradesStore()

onMounted(() => store.fetchTrades())

async function remove(id: string, symbol: string) {
  if (!window.confirm(`¿Borrar el trade de ${symbol}? No se puede deshacer.`)) return
  await store.deleteTrade(id)
}

function tone(n: number | null) {
  if (n === null) return 'text-slate-400'
  if (n > 0) return 'text-emerald-400'
  if (n < 0) return 'text-red-400'
  return 'text-slate-300'
}

function rules(items: TradeChecklistItem[] | null) {
  const { done, total } = checklistProgress(items)
  if (total === 0) return { label: '—', cls: 'text-slate-400' }
  return { label: `${done}/${total}`, cls: done === total ? 'text-emerald-400' : 'text-amber-300' }
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-white p-6">
    <header class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-4">
        <RouterLink :to="{ name: 'dashboard' }" class="text-slate-400 hover:text-white text-sm">
          ← Dashboard
        </RouterLink>
        <h1 class="text-2xl font-bold">Trades</h1>
      </div>
      <RouterLink
        :to="{ name: 'trade-new' }"
        class="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold"
      >
        + Nuevo trade
      </RouterLink>
    </header>

    <p v-if="store.error" class="mb-4 text-sm text-red-400">{{ store.error }}</p>
    <p v-if="store.loading" class="text-slate-400">Cargando...</p>

    <p v-else-if="store.trades.length === 0" class="text-slate-400">
      Aún no tienes trades. Crea el primero con el botón de arriba.
    </p>

    <div v-else class="overflow-x-auto rounded-xl bg-slate-800">
      <table class="w-full text-sm">
        <thead class="text-left text-slate-400 border-b border-slate-700">
          <tr>
            <th class="px-4 py-3">Apertura</th>
            <th class="px-4 py-3">Símbolo</th>
            <th class="px-4 py-3">Estrategia</th>
            <th class="px-4 py-3 text-right">Reglas</th>
            <th class="px-4 py-3">Dir.</th>
            <th class="px-4 py-3 text-right">Entrada</th>
            <th class="px-4 py-3 text-right">Salida</th>
            <th class="px-4 py-3 text-right">Tamaño</th>
            <th class="px-4 py-3 text-right">Riesgo</th>
            <th class="px-4 py-3 text-right">R</th>
            <th class="px-4 py-3 text-right">PnL</th>
            <th class="px-4 py-3">Estado</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="t in store.trades"
            :key="t.id"
            class="border-b border-slate-700/50 last:border-0"
          >
            <td class="px-4 py-3 whitespace-nowrap">{{ fmtDate(t.opened_at) }}</td>
            <td class="px-4 py-3 font-semibold">{{ t.symbol }}</td>
            <td class="px-4 py-3">{{ t.setup ?? '—' }}</td>
            <td class="px-4 py-3 text-right font-semibold" :class="rules(t.checklist).cls">
              {{ rules(t.checklist).label }}
            </td>
            <td
              class="px-4 py-3"
              :class="t.direction === 'long' ? 'text-emerald-400' : 'text-red-400'"
            >
              {{ t.direction === 'long' ? 'Long' : 'Short' }}
            </td>
            <td class="px-4 py-3 text-right">{{ fmt(t.entry_price, 8) }}</td>
            <td class="px-4 py-3 text-right">{{ fmt(t.exit_price, 8) }}</td>
            <td class="px-4 py-3 text-right">{{ fmt(t.size, 8) }}</td>
            <td class="px-4 py-3 text-right">{{ fmt(t.risk_amount) }}</td>
            <td class="px-4 py-3 text-right" :class="tone(t.r_multiple)">
              {{ t.r_multiple === null ? '—' : fmt(t.r_multiple) + 'R' }}
            </td>
            <td class="px-4 py-3 text-right font-semibold" :class="tone(t.pnl)">
              {{ fmt(t.pnl) }}
            </td>
            <td class="px-4 py-3">
              <span
                class="rounded-full px-2 py-0.5 text-xs"
                :class="
                  t.exit_price === null
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-slate-700 text-slate-300'
                "
              >
                {{ t.exit_price === null ? 'Abierto' : 'Cerrado' }}
              </span>
            </td>
            <td class="px-4 py-3 whitespace-nowrap text-right">
              <RouterLink
                :to="{ name: 'trade-edit', params: { id: t.id } }"
                class="text-slate-300 hover:text-white mr-3"
              >
                Editar
              </RouterLink>
              <button class="text-red-400 hover:text-red-300" @click="remove(t.id, t.symbol)">
                Borrar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
