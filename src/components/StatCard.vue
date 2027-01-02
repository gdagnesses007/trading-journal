<script setup lang="ts">
defineProps<{
  label: string
  value: string
  valueClass?: string
  hint?: string
}>()
</script>

<template>
  <div class="rounded-xl bg-slate-800 p-4">
    <p class="text-xs text-slate-400">{{ label }}</p>
    <p class="mt-1 text-2xl font-bold" :class="valueClass">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
  </div>
</template>
