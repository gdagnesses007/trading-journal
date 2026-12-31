<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTradesStore } from '@/stores/trades'
import { useStrategiesStore } from '@/stores/strategies'

const auth = useAuthStore()
const router = useRouter()
const trades = useTradesStore()
const strategies = useStrategiesStore()

async function handleSignOut() {
  await auth.signOut()
  trades.clear()
  strategies.clear()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-white p-6">
    <header class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold">Dashboard</h1>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{{ auth.user?.email }}</span>
        <button
          class="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-sm"
          @click="handleSignOut"
        >
          Salir
        </button>
      </div>
    </header>

    <div class="flex gap-3">
      <RouterLink
        :to="{ name: 'trades' }"
        class="inline-block rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 font-semibold"
      >
        Ver mis trades
      </RouterLink>
      <RouterLink
        :to="{ name: 'strategies' }"
        class="inline-block rounded-lg bg-slate-700 hover:bg-slate-600 px-4 py-2 font-semibold"
      >
        Mis estrategias
      </RouterLink>
    </div>
  </div>
</template>
