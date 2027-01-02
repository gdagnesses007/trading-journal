<script setup lang="ts">
import type { GroupRow } from '@/utils/stats'
import { fmt, fmtPF, toneClass } from '@/utils/format'

defineProps<{
  title: string
  rows: GroupRow[]
  note?: string
}>()
</script>

<template>
  <section class="rounded-xl bg-slate-800 p-5">
    <h2 class="font-semibold">{{ title }}</h2>
    <p v-if="note" class="text-xs text-slate-400 mt-1">{{ note }}</p>

    <p v-if="rows.length === 0" class="text-sm text-slate-400 mt-3">Sin datos en este periodo.</p>

    <div v-else class="mt-3 overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="text-left text-slate-400 border-b border-slate-700">
          <tr>
            <th class="py-2 pr-3">Grupo</th>
            <th class="py-2 px-3 text-right">Trades</th>
            <th class="py-2 px-3 text-right">Win rate</th>
            <th class="py-2 px-3 text-right">PnL</th>
            <th class="py-2 px-3 text-right">R prom.</th>
            <th class="py-2 pl-3 text-right">PF</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.label" class="border-b border-slate-700/50 last:border-0">
            <td class="py-2 pr-3 font-semibold">{{ r.label }}</td>
            <td class="py-2 px-3 text-right">{{ r.count }}</td>
            <td class="py-2 px-3 text-right">
              {{ r.winRate === null ? '—' : fmt(r.winRate, 0) + '%' }}
            </td>
            <td class="py-2 px-3 text-right font-semibold" :class="toneClass(r.netPnl)">
              {{ fmt(r.netPnl) }}
            </td>
            <td class="py-2 px-3 text-right" :class="toneClass(r.avgR)">
              {{ r.avgR === null ? '—' : fmt(r.avgR) + 'R' }}
            </td>
            <td class="py-2 pl-3 text-right">{{ fmtPF(r.profitFactor) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
