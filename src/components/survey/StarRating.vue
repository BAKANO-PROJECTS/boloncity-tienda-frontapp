<script setup lang="ts">
import { computed, ref } from 'vue'
import type { OpcionEscala } from '@/types/survey'

/**
 * Calificación de 1 a N estrellas, con la etiqueta de la escala al lado. Es un grupo de radios:
 * cada estrella lleva su etiqueta como nombre accesible y se elige también con las flechas.
 */
const props = defineProps<{
  modelValue: number | null
  escala: OpcionEscala[]
  /** Nombre del grupo para lectores de pantalla, por ejemplo "Atención". */
  nombre: string
  invalido: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const resaltada = ref<number | null>(null)
const botones = ref<HTMLButtonElement[]>([])

const opciones = computed(() => [...props.escala].sort((a, b) => a.valor - b.valor))
const mostrada = computed(() => resaltada.value ?? props.modelValue)
const etiqueta = computed(() => opciones.value.find((o) => o.valor === mostrada.value)?.etiqueta || '')

function elegir(valor: number) {
  emit('update:modelValue', valor)
}

/** Solo una estrella entra al orden de tabulación: la elegida, o la primera si no hay ninguna. */
function tabIndex(valor: number) {
  const activa = props.modelValue ?? opciones.value[0]?.valor
  return valor === activa ? 0 : -1
}

function mover(evento: KeyboardEvent, indice: number) {
  const ultima = opciones.value.length - 1
  let destino = indice
  if (evento.key === 'ArrowRight' || evento.key === 'ArrowUp') destino = Math.min(ultima, indice + 1)
  else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowDown') destino = Math.max(0, indice - 1)
  else if (evento.key === 'Home') destino = 0
  else if (evento.key === 'End') destino = ultima
  else return
  evento.preventDefault()
  const opcion = opciones.value[destino]
  if (!opcion) return
  elegir(opcion.valor)
  botones.value[destino]?.focus()
}
</script>

<template>
  <div class="stars" :class="{ 'stars--invalid': invalido }">
    <div role="radiogroup" :aria-label="nombre" class="stars__group" @mouseleave="resaltada = null">
      <button
        v-for="(opcion, indice) in opciones"
        :key="opcion.valor"
        ref="botones"
        type="button"
        role="radio"
        class="stars__star"
        :class="{ 'is-on': mostrada !== null && opcion.valor <= mostrada }"
        :aria-checked="modelValue === opcion.valor"
        :aria-label="`${opcion.valor} de ${opciones.length}: ${opcion.etiqueta}`"
        :title="opcion.etiqueta"
        :tabindex="tabIndex(opcion.valor)"
        @click="elegir(opcion.valor)"
        @mouseenter="resaltada = opcion.valor"
        @focus="resaltada = null"
        @keydown="mover($event, indice)"
      >
        <i class="fa-solid fa-star" aria-hidden="true" />
      </button>
    </div>
    <span class="stars__label" aria-hidden="true">{{ etiqueta }}</span>
  </div>
</template>

<style scoped lang="scss">
// Ancho fijo y etiqueta debajo: si la etiqueta cambiara el ancho del componente, las estrellas se
// correrían bajo el cursor al pasar por encima y la fila quedaría saltando.
.stars { align-items: flex-start; display: flex; flex-direction: column; gap: 0.1rem; max-width: 100%; width: 15rem; }

.stars__group { display: flex; gap: 0.15rem; }

.stars__star {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 10px;
  color: #d6d3c4;
  cursor: pointer;
  display: inline-flex;
  font-size: 1.7rem;
  height: 44px;
  justify-content: center;
  transition: color 0.15s ease, transform 0.15s ease;
  width: 44px;

  &.is-on { color: $yellow-metropolitan; }
  &:hover { transform: scale(1.08); }
  &:focus-visible { outline: 2px solid $green-urban; outline-offset: 2px; }
}

.stars__label { color: $green-urban; font-size: 0.84rem; font-weight: 700; line-height: 1.25; min-height: 2.5em; padding-left: 0.4rem; }

.stars--invalid .stars__star:not(.is-on) { color: #e8b4ae; }

@media (prefers-reduced-motion: reduce) {
  .stars__star { transition: none; &:hover { transform: none; } }
}
</style>
