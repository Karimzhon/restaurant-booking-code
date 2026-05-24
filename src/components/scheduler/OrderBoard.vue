<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref} from 'vue'
import {type Order, type Reservation, useBookingStore} from '../../stores/bookingStore'
import OrderCard from './OrderCard.vue'

const {currentDay, restaurant, filteredTables, selectedDates} = useBookingStore()

const SLOT_STEP_MINUTES = 30
const HEADER_HEIGHT = 40
const SLOT_HEIGHT = 40
const TIME_COLUMN_WIDTH = 32
const TABLE_WIDTH = 80
const CARD_GAP = 4
const currentDate = ref(new Date())
let currentTimeTimer: number | undefined

type BoardEvent = Order | Reservation

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)

  return hours * 60 + minutes
}

const formatTime = (minutes: number) => {
  const hours = Math.floor(minutes / 60).toString().padStart(2, '0')
  const restMinutes = (minutes % 60).toString().padStart(2, '0')

  return `${hours}:${restMinutes}`
}

const timeSlots = computed(() => {
  if (!restaurant.value) {
    return []
  }

  const openingMinutes = toMinutes(restaurant.value.opening_time)
  const closingMinutes = toMinutes(restaurant.value.closing_time)
  const slots: string[] = []

  for (let minutes = openingMinutes; minutes <= closingMinutes; minutes += SLOT_STEP_MINUTES) {
    slots.push(formatTime(minutes))
  }

  return slots
})

const openingMinutes = computed(() => {
  return restaurant.value ? toMinutes(restaurant.value.opening_time) : 0
})

const closingMinutes = computed(() => {
  return restaurant.value ? toMinutes(restaurant.value.closing_time) : 0
})

const boardGridStyle = computed(() => ({
  gridTemplateColumns: `${TIME_COLUMN_WIDTH}px repeat(${filteredTables.value.length}, ${TABLE_WIDTH}px)`,
}))

const getEventStartTime = (event: BoardEvent) => {
  return 'start_time' in event ? event.start_time : event.seating_time
}

const getEventStartMinutes = (event: BoardEvent) => {
  return toMinutes(getEventStartTime(event).slice(11, 16))
}

const getEventEndMinutes = (event: BoardEvent) => {
  return toMinutes(event.end_time.slice(11, 16))
}

const isEventTimeOverlapped = (event: BoardEvent, targetEvent: BoardEvent) => {
  const start = getEventStartMinutes(event)
  const end = getEventEndMinutes(event)
  const targetStart = getEventStartMinutes(targetEvent)
  const targetEnd = getEventEndMinutes(targetEvent)

  return start < targetEnd && end > targetStart
}

const isEventStartedNearby = (event: BoardEvent, targetEvent: BoardEvent) => {
  return Math.abs(getEventStartMinutes(event) - getEventStartMinutes(targetEvent)) <= SLOT_STEP_MINUTES
}

const getStartGroups = (events: BoardEvent[]) => {
  return events.reduce<BoardEvent[][]>((groups, event) => {
    const targetGroup = groups.find((group) => {
      return isEventStartedNearby(event, group[0])
    })

    if (targetGroup) {
      targetGroup.push(event)
    } else {
      groups.push([event])
    }

    return groups
  }, [])
}

const positionedOrders = computed(() => {
  return filteredTables.value.flatMap((table, tableIndex) => {
    const sortedEvents = [...table.orders, ...table.reservations]
      .sort((firstEvent, secondEvent) => getEventStartMinutes(firstEvent) - getEventStartMinutes(secondEvent))
    const startGroups = getStartGroups(sortedEvents)
    const placedEvents: { event: BoardEvent; overlapLevel: number }[] = []

    return sortedEvents.map((event) => {
        const startGroup = startGroups.find((group) => group.includes(event)) ?? [event]
        const columnIndex = startGroup.indexOf(event)
        const columnsCount = startGroup.length
        const overlappedEvents = placedEvents.filter((placedEvent) => {
          return isEventTimeOverlapped(event, placedEvent.event)
        })
        const overlapLevel = overlappedEvents.length
            ? Math.max(...overlappedEvents.map((placedEvent) => placedEvent.overlapLevel)) + 1
            : 0
        const overlapOffset = (columnIndex == 0 ? overlapLevel * CARD_GAP : (overlapLevel-columnIndex) * CARD_GAP )
        const columnWidth = TABLE_WIDTH / columnsCount - overlapOffset / columnsCount
        const startMinutes = Math.max(getEventStartMinutes(event), openingMinutes.value)
        const endMinutes = Math.min(getEventEndMinutes(event), closingMinutes.value)
        const top = HEADER_HEIGHT + ((startMinutes - openingMinutes.value) / SLOT_STEP_MINUTES) * SLOT_HEIGHT
        const height = Math.max(((endMinutes - startMinutes) / SLOT_STEP_MINUTES) * SLOT_HEIGHT - overlapOffset, 36)
        const left = TIME_COLUMN_WIDTH + tableIndex * TABLE_WIDTH + columnIndex * columnWidth + overlapOffset
        const width = columnWidth

        placedEvents.push({ event, overlapLevel })

        return {
          id: `${table.id}-${event.id}`,
          event,
          style: {
            top: `${top}px`,
            left: `${left}px`,
            width: `${width}px`,
            height: `${height}px`,
            minWidth: `${columnsCount}px`,
            minHeight: `${columnIndex}px`,
            zIndex: 6 + overlapLevel,
          },
        }
      })
  })
})

const getRestaurantDateParts = () => {
  if (!restaurant.value) {
    return null
  }

  const parts = new Intl.DateTimeFormat('ru-RU', {
    timeZone: restaurant.value.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(currentDate.value)
  const getPart = (type: string) => parts.find((part) => part.type === type)?.value ?? ''

  return {
    date: `${getPart('year')}-${getPart('month')}-${getPart('day')}`,
    minutes: Number(getPart('hour')) * 60 + Number(getPart('minute')),
  }
}

const currentTimeLineStyle = computed(() => {
  const restaurantDate = getRestaurantDateParts()

  if (!restaurantDate) {
    return {}
  }

  const top = HEADER_HEIGHT + ((restaurantDate.minutes - openingMinutes.value) / SLOT_STEP_MINUTES) * SLOT_HEIGHT

  return {
    top: `${top}px`,
    left: `${TIME_COLUMN_WIDTH}px`,
  }
})

const isCurrentTimeLineVisible = computed(() => {
  const restaurantDate = getRestaurantDateParts()

  if (!restaurantDate) {
    return false
  }

  const isSelectedCurrentDay = selectedDates.value.includes(restaurantDate.date)
    || selectedDates.value.includes(currentDay.value)

  return isSelectedCurrentDay
    && restaurantDate.minutes >= openingMinutes.value
    && restaurantDate.minutes <= closingMinutes.value
})
let widthContent = ref('')
onMounted(() => {
  currentTimeTimer = window.setInterval(() => {
    currentDate.value = new Date()
  }, 60_000)
  window.addEventListener('mouseup', finishSelection)
  window.addEventListener('blur', finishSelection)

  const container = document.querySelector('.container')

  if (container) {
    const containerLeft = (window.innerWidth - container.clientWidth) / 2 + 8

    widthContent.value = `calc(100% - ${containerLeft}px)`
  }
})
onUnmounted(() => {
  if (currentTimeTimer) {
    window.clearInterval(currentTimeTimer)
  }

  window.removeEventListener('mouseup', finishSelection)
  window.removeEventListener('blur', finishSelection)
})

const selection = ref<null | {
  startRow: number
  endRow: number
  startCol: number
  endCol: number
  guestsCount: number
}>(null)

const isSelecting = ref(false)

const startSelection = (rowIndex: number, colIndex: number) => {
  isSelecting.value = true
  selection.value = {
    startRow: rowIndex,
    endRow: rowIndex + 1,
    startCol: colIndex,
    endCol: colIndex,
    guestsCount: rowIndex,
  }
}

const moveSelection = (rowIndex: number, colIndex: number, event: MouseEvent) => {
  if (!isSelecting.value || !selection.value) return

  if (event.buttons !== 1) {
    finishSelection()
    return
  }

  selection.value.endRow = rowIndex + 1
  selection.value.endCol = colIndex
}

const finishSelection = () => {
  isSelecting.value = false
}

const submitSelection = () => {
  console.log(
      'ID выбранных столов: ' + selectedTables.value.map(table => `#${table.number}`).join(' + ') + '\n',
      'Время начала: ' + selectedStartTime.value + '\n',
      'Время окончания: ' + selectedEndTime.value
  )
  selection.value = null
}

const cancelSelection = () => {
  selection.value = null
}

const selectionStyle = computed(() => {
  if (!selection.value) return {}

  const minRow = Math.min(selection.value.startRow, selection.value.endRow - 1)
  const maxRow = Math.max(selection.value.startRow, selection.value.endRow - 1)

  const minCol = Math.min(selection.value.startCol, selection.value.endCol)
  const maxCol = Math.max(selection.value.startCol, selection.value.endCol)

  return {
    top: `${HEADER_HEIGHT + minRow * SLOT_HEIGHT}px`,
    left: `${TIME_COLUMN_WIDTH + minCol * TABLE_WIDTH}px`,
    width: `${(maxCol - minCol + 1) * TABLE_WIDTH}px`,
    height: `${(maxRow - minRow + 1) * SLOT_HEIGHT}px`,
  }
})

const selectedDay = computed(() => {
  if (!selection.value) return ''
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(new Date(selectedDates.value[0]))
})

const selectedStartTime = computed(() => {
  if (!selection.value) return ''

  const row = Math.min(selection.value.startRow, selection.value.endRow - 1)
  return timeSlots.value[row]
})

const selectedEndTime = computed(() => {
  if (!selection.value) return ''

  const row = Math.max(selection.value.startRow, selection.value.endRow - 1) + 1
  return timeSlots.value[row] ?? restaurant.value?.closing_time
})

const selectedFullTime = computed(() => {
  if (!selection.value) return ''

  const [startHours, startMinutes] = selectedStartTime.value.split(':').map(Number)
  const [endHours, endMinutes] = selectedEndTime.value.split(':').map(Number)

  const start = startHours * 60 + startMinutes
  const end = endHours * 60 + endMinutes

  const totalMinutes = end - start

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return minutes
      ? `${hours}ч ${minutes}мин`
      : `${hours}ч`
})

const selectedTables = computed(() => {
  if (!selection.value) return []

  const minCol = Math.min(selection.value.startCol, selection.value.endCol)
  const maxCol = Math.max(selection.value.startCol, selection.value.endCol)

  return filteredTables.value.slice(minCol, maxCol + 1)
})
</script>

<template>
  <div class="order-board" :style="{ maxWidth: widthContent }">
    <div class="board-viewport">
      <div
          class="board-grid"
          :style="boardGridStyle"
      >
        <div class="board-corner">
        </div>

        <div
            v-for="table in filteredTables"
            :key="table.id"
            class="table-header"
        >
          <span class="table-header__number">
            <span>#</span>{{ table.number }}
            <span>
              {{ table.capacity }} чел
            </span>
          </span>
          <span class="table-header__capacity">{{ table.zone }}</span>
        </div>

        <template
            v-for="time in timeSlots"
            :key="time"
        >
          <div class="time-cell">
            {{ time }}
          </div>
          <div
              class="table-slot"
              v-for="(table, tableIndex) in filteredTables"
              :key="`${table.id}-${time}`"
              @mousedown.left.prevent="startSelection(timeSlots.indexOf(time), tableIndex)"
              @mouseenter="moveSelection(timeSlots.indexOf(time), tableIndex, $event)"
              @mouseup="finishSelection"
          />
        </template>

        <div
          v-if="isCurrentTimeLineVisible"
          class="current-time-line"
          :style="currentTimeLineStyle"
        />
        <order-card
          v-for="positionedOrder in positionedOrders"
          :key="positionedOrder.id"
          :event="positionedOrder.event"
          :card-style="positionedOrder.style"
        />
        <div
            v-if="selection"
            class="selection-card"
            :style="selectionStyle"
        >
          <div class="selection-card__inner">
            <div class="selection-card__title">Новое бронирование</div>

            <div class="selection-card__date">{{ selectedDay }}</div>

            <div class="selection-card__time">
              {{ selectedStartTime }} – {{ selectedEndTime }}
            </div>

            <div class="selection-card__duration">{{ selectedFullTime }}</div>

            <div class="selection-card__tables">
              Столы
              <b>
                {{ selectedTables.map(table => `#${table.number}`).join(' + ') }}
              </b>
            </div>

            <div class="selection-card__persons">
              На <b>{{ selectedTables.reduce((sum, table) => sum + table.capacity, 0) }} чел</b>
            </div>

            <div v-if="!isSelecting" class="selection-card__buttons">
              <button
                  class="selection-card__create"
                  @click="submitSelection"
              >
                Создать
              </button>

              <button
                  class="selection-card__cancel"
                  @click="cancelSelection"
              >
                Отменить
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.order-board {
  width: max-content;
  position: absolute;
}

.board-viewport {
  min-height: 420px;
  overflow-x: auto;
  border-radius: 8px;
}

.board-grid {
  position: relative;
  display: grid;
  width: max-content;
  min-width: 100%;
}

.board-corner,
.table-header {
  position: sticky;
  top: 0;
  z-index: 3;
  height: 40px;
  width: 80px;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
}

.board-corner,
.time-cell {
  position: sticky;
  left: 0;
  z-index: 2;
  background: var(--bg);
}

.board-corner {
  z-index: 4;
  display: flex;
  align-items: center;
  padding: 8px;
  color: var(--filter-text);
  font-size: 11px;
  font-weight: 600;
  border-bottom: 0;
  width: 32px;
}

.table-header {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 2px;
  border-right: 1px solid var(--border);

  &__number {
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    line-height: 16px;

    span {
      font-size: 11px;
      line-height: 14px;
      font-weight: 400;
      color: var(--filter-text);
    }
  }

  &__capacity {
    color: var(--filter-text);
    font-size: 10px;
    line-height: 12px;
  }
}

.time-cell {
  padding: 0 2px;
  color: var(--time-color);
  font-size: 11px;
  font-weight: 600;
  line-height: 14px;
}

.table-slot {
  height: 40px;
  width: 80px;
  padding: 4px;
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.event-card {
  overflow: hidden;
  padding: 4px 6px;
  color: #fff;
  background: #007aff;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
  line-height: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;

  & + & {
    margin-top: 4px;
  }
}

.current-time-line {
  position: absolute;
  right: 0;
  z-index: 5;
  height: 1px;
  background: #ff7043;
  pointer-events: none;
}

.selection-card {
  position: absolute;
  z-index: 10;
  backdrop-filter: blur(8px);
  border: 1px solid #0a84ff;
  border-radius: 4px;
  color: var(--text);
  font-size: 11px;
  line-height: 14px;
  pointer-events: auto;

  &__inner {
    padding:  6px;
    position: absolute;
    bottom: 0;
    background: var(--card-live-bg);
    border-radius: 4px;
    width: 100%;
    height: 100%;
    min-height: 100px;
  }

  &__title {
    margin-bottom: 4px;
    font-weight: 600;
    font-size: 8px;
    line-height: 8px;
  }

  &__date {
    font-size: 8px;
    line-height: 8px;
    margin-bottom: 4px;
  }

  &__time {
    margin-bottom: 4px;
    font-size: 8px;
    line-height: 8px;
    font-weight: 700;
  }

  &__duration,
  &__tables,
  &__persons {
    margin-bottom: 8px;
    font-size: 8px;
    line-height: 8px;
  }

  &__create,
  &__cancel {
    width: 100%;
    height: 22px;
    border: 0;
    border-radius: 4px;
    cursor: pointer;
    font-size: 8px;
    line-height: 8px;
  }

  &__buttons {
    position: absolute;
    width: calc(100% - 12px);
    bottom: 6px;
  }

  &__create {
    color: #fff;
    background: var(--card-live-border);
  }

  &__cancel {
    margin-top: 8px;
    color: var(--text);
    background: var(--card-cancel-bg);
  }
}
</style>
