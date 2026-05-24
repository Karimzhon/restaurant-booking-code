<script setup lang="ts">
import {onMounted} from 'vue'

import PageTitle from "./scheduler/PageTitle.vue";
import FilterPage from "./scheduler/FilterPage.vue";
import OrderBoard from "./scheduler/OrderBoard.vue";
import {useBookingStore} from '../stores/bookingStore'

const { fetchBooking } = useBookingStore()

onMounted(() => {
  fetchBooking()
})
</script>

<template>
  <div>
    <div class="container">
      <page-title title="Бронирование"></page-title>
      <filter-page></filter-page>
      <order-board></order-board>
    </div>
  </div>
</template>

<style scoped>

</style>
