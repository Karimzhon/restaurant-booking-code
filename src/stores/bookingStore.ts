import { computed, reactive, readonly } from 'vue'

const BOOKING_API_URL = 'https://hh.frontend.ark.software/api/booking'

export type OrderStatus = 'New' | 'Bill' | 'Closed' | 'Banquet' | 'Новая' | 'Заявка' | 'Открыт' | 'Закрыт' | 'Живая очередь' | 'Отменен'
export type ReservationStatus = 'Живая очередь' | 'Новая' | 'Заявка' | 'Открыт' | 'Закрыт'
export type RestaurantZone = '1 этаж' | '2 этаж' | 'Банкетный зал' | string

export interface Restaurant {
  id: number
  timezone: string
  restaurant_name: string
  opening_time: string
  closing_time: string
}

export interface Order {
  id: string
  status: OrderStatus
  start_time: string
  end_time: string
}

export interface Reservation {
  id: number
  name_for_reservation: string
  phone_number: string
  num_people: number
  status: ReservationStatus
  seating_time: string
  end_time: string
}

export interface Table {
  id: string
  number: string
  zone: RestaurantZone
  capacity: number
  orders: Order[]
  reservations: Reservation[]
}

export interface BookingResponse {
  current_day: string
  available_days: string[]
  restaurant: Restaurant
  tables: Table[]
}

export interface OrderByZone extends Order {
  tableId: string
  tableNumber: string
  tableCapacity: number
}

interface BookingState {
  currentDay: string
  availableDays: string[]
  restaurant: Restaurant | null
  tables: Table[]
  selectedDates: string[]
  selectedZones: RestaurantZone[]
  isLoading: boolean
  error: string | null
}

const state = reactive<BookingState>({
  currentDay: '',
  availableDays: [],
  restaurant: null,
  tables: [],
  selectedDates: [],
  selectedZones: [],
  isLoading: false,
  error: null,
})

const zones = computed(() => {
  return [...new Set(state.tables.map((table) => table.zone))]
})

const ordersByZones = computed<Record<string, OrderByZone[]>>(() => {
  return state.tables.reduce<Record<string, OrderByZone[]>>((acc, table) => {
    acc[table.zone] ??= []
    acc[table.zone].push(
      ...table.orders.map((order) => ({
        ...order,
        tableId: table.id,
        tableNumber: table.number,
        tableCapacity: table.capacity,
      })),
    )

    return acc
  }, {})
})

const isEventInSelectedDates = (startTime: string) => {
  return state.selectedDates.includes(startTime.slice(0, 10))
}

const filteredTables = computed<Table[]>(() => {
  return state.tables
    .filter((table) => state.selectedZones.includes(table.zone))
    .map((table) => ({
      ...table,
      orders: table.orders.filter((order) => isEventInSelectedDates(order.start_time)),
      reservations: table.reservations.filter((reservation) => isEventInSelectedDates(reservation.seating_time)),
    }))
})

const selectedOrdersByZones = computed<Record<string, OrderByZone[]>>(() => {
  return filteredTables.value.reduce<Record<string, OrderByZone[]>>((acc, table) => {
    acc[table.zone] ??= []
    acc[table.zone].push(
      ...table.orders.map((order) => ({
        ...order,
        tableId: table.id,
        tableNumber: table.number,
        tableCapacity: table.capacity,
      })),
    )

    return acc
  }, {})
})

const currentDay = computed(() => state.currentDay)
const availableDays = computed(() => state.availableDays)
const restaurant = computed(() => state.restaurant)
const tables = computed(() => state.tables)
const selectedDates = computed(() => state.selectedDates)
const selectedZones = computed(() => state.selectedZones)
const isLoading = computed(() => state.isLoading)
const error = computed(() => state.error)

const setBookingData = (booking: BookingResponse) => {
  state.currentDay = booking.current_day
  state.availableDays = booking.available_days
  state.restaurant = booking.restaurant
  state.tables = booking.tables

  if (!state.selectedDates.length) {
    state.selectedDates = [booking.current_day]
  }

  const availableZones = zones.value
  if (!state.selectedZones.length && availableZones.length) {
    state.selectedZones = [availableZones[0]]
  }
}

const toggleSelectedDate = (date: string) => {
  state.selectedDates = state.selectedDates.includes(date)
    ? state.selectedDates.filter((selectedDate) => selectedDate !== date)
    : [...state.selectedDates, date]
}

const toggleSelectedZone = (zone: RestaurantZone) => {
  state.selectedZones = state.selectedZones.includes(zone)
    ? state.selectedZones.filter((selectedZone) => selectedZone !== zone)
    : [...state.selectedZones, zone]
}

const fetchBooking = async () => {
  state.isLoading = true
  state.error = null

  try {
    const response = await fetch(BOOKING_API_URL)

    if (!response.ok) {
      throw new Error(`Booking request failed: ${response.status}`)
    }

    const booking = await response.json() as BookingResponse
    setBookingData(booking)
  } catch (error) {
    state.error = error instanceof Error ? error.message : 'Booking request failed'
  } finally {
    state.isLoading = false
  }
}

export const useBookingStore = () => {
  return {
    state: readonly(state),
    current_day: currentDay,
    currentDay,
    available_days: availableDays,
    availableDays,
    restaurant,
    tables,
    zones,
    ordersByZones,
    selectedDates,
    selectedZones,
    filteredTables,
    selectedOrdersByZones,
    isLoading,
    error,
    fetchBooking,
    toggleSelectedDate,
    toggleSelectedZone,
  }
}
