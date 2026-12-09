<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

/**
 * Botón de "mantener presionado" para acciones irreversibles (cancelar una orden): se confirma
 * manteniendo presionado `duration` ms, no con un tap accidental. Emite `confirm` al completarse.
 * El texto va en el slot, que recibe `holding` para cambiarlo mientras se presiona.
 */
const props = withDefaults(defineProps<{ disabled?: boolean; duration?: number }>(), { disabled: false, duration: 2000 })
const emit = defineEmits<{ (e: 'confirm'): void }>()

const progress = ref(0)
const holding = ref(false)
let frame = 0
let startedAt = 0

function tick(now: number) {
  progress.value = Math.min(1, (now - startedAt) / props.duration)
  if (progress.value >= 1) {
    cancelAnimationFrame(frame)
    holding.value = false
    if ('vibrate' in navigator) navigator.vibrate?.(80)
    emit('confirm')
    progress.value = 0
    return
  }
  frame = requestAnimationFrame(tick)
}

function startHold(event: PointerEvent) {
  if (holding.value || props.disabled) return
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  holding.value = true
  startedAt = performance.now()
  frame = requestAnimationFrame(tick)
}

function stopHold() {
  if (!holding.value && progress.value === 0) return
  holding.value = false
  cancelAnimationFrame(frame)
  progress.value = 0
}

onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <button
    type="button"
    class="hold"
    :class="{ holding, disabled }"
    :disabled="disabled"
    @pointerdown.prevent="startHold"
    @pointerup="stopHold"
    @pointerleave="stopHold"
    @pointercancel="stopHold"
    @contextmenu.prevent
    @dragstart.prevent
  >
    <span class="hold__fill" :style="{ transform: `scaleX(${progress})` }" />
    <span class="hold__label"><slot :holding="holding" /></span>
  </button>
</template>

<style scoped lang="scss">
.hold {
  background: var(--admin-danger);
  border: 0;
  border-radius: 14px;
  color: var(--admin-surface);
  cursor: pointer;
  min-height: 56px;
  overflow: hidden;
  padding: 0;
  position: relative;
  // Sin esto, en móvil el hold dispara scroll/zoom y suelta el botón.
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  width: 100%;

  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.hold.holding { filter: brightness(0.85); }
.hold.disabled { background: var(--admin-line-strong); color: var(--admin-muted); cursor: not-allowed; }

// Sombra que oscurece el botón a medida que se llena (sobre rojo, en claro y en oscuro).
.hold__fill {
  background: rgba(0, 0, 0, 0.35);
  inset: 0;
  position: absolute;
  transform: scaleX(0);
  transform-origin: left center;
}

.hold__label {
  align-items: center;
  display: flex;
  font-size: 0.88rem;
  font-weight: 800;
  gap: 0.5rem;
  justify-content: center;
  min-height: 56px;
  padding: 0 1rem;
  position: relative;
}
</style>
