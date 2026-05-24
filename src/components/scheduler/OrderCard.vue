<script setup lang="ts">
import {computed} from 'vue'
import type {StyleValue} from 'vue'
import type {Order, Reservation} from '../../stores/bookingStore'

type BoardEvent = Order | Reservation

const props = defineProps<{
  event: BoardEvent
  cardStyle: StyleValue
}>()

const statusLabels: Record<Order['status'], string> = {
  New: 'Новый',
  Bill: 'Пречек',
  Closed: 'Закрытый',
  Banquet: 'Банкет',
  'Новая': 'Ожидает подтверждения',
  'Заявка': 'Ожидаем',
  'Открыт': 'В зале',
  'Закрыт': 'Отменен',
  'Живая очередь': 'Живая очередь',
  'Отменен': 'Отменен'
}

const formatTime = (date: string) => {
  return date.slice(11, 16)
}

const isReservationEvent = (event: BoardEvent): event is Reservation => {
  return 'seating_time' in event
}

const isReservation = computed(() => isReservationEvent(props.event))
const isLive = computed(() => isReservation.value && props.event.status === 'Живая очередь')
const isBanquet = computed(() => !isReservation.value && props.event.status === 'Banquet')

const title = computed(() => {
  if (isReservationEvent(props.event)) {
    return props.event.name_for_reservation
  }

  return isBanquet.value ? 'Банкет' : 'Заказ'
})

const status = computed(() => {
  return statusLabels[props.event.status] ||props.event.status
})

const startTime = computed(() => isReservationEvent(props.event) ? props.event.seating_time : props.event.start_time)
const reservetionId = computed(() => isReservationEvent(props.event) ? props.event.id : null)
const guestsCount = computed(() => isReservationEvent(props.event) ? props.event.num_people : null)
const phoneNumber = computed(() => isReservationEvent(props.event) ? props.event.phone_number?.slice(-4) : ''
)

const cardClass = () => ({
  'order-card': true,
  'order-card--banquet': isBanquet.value,
  'order-card--reservation': isReservation.value,
  'order-card--live': isLive.value,
})


const bgStatus = () => ({
  'order-card__status': true,
  'new-bg': props.event.status === 'Живая очередь' || props.event.status === 'Отменен' || props.event.status === 'Closed' || props.event.status === 'New',
  'bill-bg': props.event.status === 'Bill' || props.event.status === 'Открыт',
  'waiting-bg': props.event.status === 'Заявка',
  'live-bg': props.event.status === 'Новая',
})
</script>

<template>
  <div
      :class="cardClass()"
      :style="cardStyle"
  >
    <div class="order-card__number" v-if="reservetionId">
      <span>№</span>
      {{ reservetionId }}
    </div>
    <p class="order-card__title">
      {{ title }}<span v-if="guestsCount">; {{ guestsCount }}<span class="order-card__number">чел</span></span>
    </p>
    <p
        v-if="!isBanquet"
        :class="bgStatus()"
    >
      {{ status }}
    </p>
    <p
        v-if="phoneNumber"
        class="order-card__phone"
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M9.99975 7.98954V9.19386C10.0002 9.30566 9.97726 9.41633 9.93238 9.51876C9.8875 9.6212 9.82168 9.71316 9.73913 9.78874C9.65659 9.86432 9.55913 9.92187 9.45301 9.95768C9.34689 9.9935 9.23444 10.0068 9.12287 9.99674C7.88512 9.86252 6.69617 9.4404 5.65156 8.76432C4.67969 8.14797 3.85571 7.32562 3.23813 6.35567C2.55834 5.3084 2.1353 4.11603 2.00326 2.87518C1.99321 2.76417 2.00643 2.65228 2.04208 2.54665C2.07773 2.44102 2.13503 2.34395 2.21032 2.26163C2.28562 2.1793 2.37727 2.11353 2.47943 2.06849C2.58159 2.02346 2.69203 2.00014 2.80372 2.00004H4.01043C4.20564 1.99812 4.39489 2.06711 4.5429 2.19415C4.69091 2.32119 4.78759 2.4976 4.81491 2.69052C4.86584 3.07593 4.9603 3.45435 5.09647 3.81857C5.15059 3.96225 5.1623 4.11841 5.13022 4.26853C5.09814 4.41866 5.02361 4.55646 4.91547 4.66561L4.40462 5.17544C4.97723 6.18046 5.81103 7.01261 6.81805 7.58408L7.32889 7.07425C7.43826 6.96632 7.57633 6.89194 7.72675 6.85992C7.87718 6.8279 8.03364 6.83959 8.17761 6.8936C8.54255 7.02951 8.92173 7.12378 9.3079 7.17461C9.5033 7.20212 9.68174 7.30035 9.80931 7.4506C9.93687 7.60085 10.0046 7.79266 9.99975 7.98954Z" stroke="white" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      {{ phoneNumber }}
    </p>
    <p class="order-card__time">
      {{ formatTime(startTime) }}-{{ formatTime(event.end_time) }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.order-card {
  position: absolute;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 2px 3px 2px 8px;
  color: var(--text);
  background-color: var(--card-order-bg);
  border-left: 2px solid var(--card-order-border);
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  transition: .3s;

  &:hover {
    width: 80px !important;
    z-index: 50 !important;
    backdrop-filter: blur(8px);
    cursor: pointer;
  }

  &__number {
    font-size: 8px;
    line-height: 8px;
    color: var(--text);
    font-weight: 400;
  }

  &--banquet {
    background: var(--card-banket-bg);
    border-left-color: var(--card-banket-border);
  }

  &--reservation {
    background: var(--card-reservation-bg);
    border-left-color: var(--card-reservation-border);
  }

  &--live {
    background: var(--card-live-bg);
    border-left-color: var(--card-live-border);
  }

  &__title {
    font-weight: 600;
    font-size: 11px;
    line-height: 14px;

    span {
      font-weight: 400;
    }
  }

  &__status {
    width: fit-content;
    padding: 2px;
    color: var(--text);
    background: var(--card-order-bg);
    border-radius: 4px;
    font-weight: 600;
    font-size: 8px;
    line-height: 8px;
    text-overflow: ellipsis;
    white-space: nowrap;

    &.new-bg {
      background: var(--card-new-bg);
    }

    &.bill-bg {
      background: var(--card-bill-bg);
    }

    &.waiting-bg {
      background: var(--card-waiting-bg);
      color: var(--card-live-border);
    }

    &.live-bg {
      background: var(--card-live-border);
    }
  }

  &__time {
    font-weight: 400;
    font-size: 11px;
    line-height: 14px;
  }

  &__phone {
    display: flex;
    align-items: center;
    font-weight: 400;
    font-size: 11px;
    line-height: 14px;
  }
}
</style>
