<script setup lang="ts">
import { useBookingStore } from "../../stores/bookingStore"

const {
  availableDays,
  currentDay,
  zones,
  selectedDates,
  selectedZones,
  toggleSelectedDate,
  toggleSelectedZone,
} = useBookingStore()

const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(new Date(date))
}

const getDayLabel = (date: string) => {
  return date === currentDay.value ? 'сегодня' : new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
  }).format(new Date(date))
}
</script>

<template>
  <div class="filter-block">
    <p class="filter-label">
      Дата
    </p>
    <div class="filter-date">
      <button
        v-for="day in availableDays"
        :key="day"
        class="filter-item"
        :class="{ active: selectedDates.includes(day) }"
        type="button"
        @click="toggleSelectedDate(day)"
      >
        <p class="filter-item__date">
          {{ formatDate(day) }}
        </p>
        <span class="filter-item__day">
          {{ getDayLabel(day) }}
        </span>
      </button>
    </div>
  </div>
  <div class="filter-block">
    <p class="filter-label">
      Отображаемые зоны
    </p>
    <div class="filter-date">
      <button
        v-for="zone in zones"
        :key="zone"
        class="filter-item"
        :class="{ active: selectedZones.includes(zone) }"
        type="button"
        @click="toggleSelectedZone(zone)"
      >
        <p class="filter-item__date">
          {{ zone }}
        </p>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.filter {
  &-block {
    margin-bottom: 32px;
  }

  &-label {
    font-weight: 400;
    font-size: 11px;
    line-height: 14px;
    color: var(--filter-text);
    margin-bottom: 4px;
  }

  &-date {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
  }

  &-item {
    border: 0;
    padding: 4px 8px;
    color: var(--text);
    border-radius: 8px;
    background-color: var(--filter-button);
    cursor: pointer;
    font-family: inherit;
    font-weight: 600;
    font-size: 11px;
    line-height: 14px;
    text-align: left;

    &.active {
      background-color: var(--filter-button-active);
      color: #ffffff;
    }

    &__day {
      font-weight: 400;
    }
  }
}
</style>
