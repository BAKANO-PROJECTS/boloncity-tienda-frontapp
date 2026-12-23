<script setup lang="ts">
import AdminMetricLineChart from './AdminMetricLineChart.vue'
defineProps<{ buckets: number[] }>()
</script>

<template><AdminMetricLineChart :buckets="buckets" metric="revenue" /></template>
