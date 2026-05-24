<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'

type Theme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'restaurant-booking-theme'
const theme = ref<Theme>('dark')
const searchInput = ref<HTMLInputElement | null>(null);

const isDarkTheme = computed(() => theme.value === 'dark')

const applyTheme = (selectedTheme: Theme) => {
  theme.value = selectedTheme
  document.documentElement.classList.toggle('dark-theme', selectedTheme === 'dark')
  document.documentElement.classList.toggle('light-theme', selectedTheme === 'light')
  localStorage.setItem(THEME_STORAGE_KEY, selectedTheme)
}

const toggleTheme = () => {
  applyTheme(isDarkTheme.value ? 'light' : 'dark')
}

const handleSearch = (e: KeyboardEvent) => {
  if (e.metaKey && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchInput.value?.focus()
  }
}

onMounted(() => {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null
  const preferredTheme: Theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

  applyTheme(savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : preferredTheme)
  window.addEventListener('keydown', handleSearch)
})
</script>

<template>
  <header class="header">
    <div class="container">
      <div class="header__inner">
        <div class="logo">
          AIRESTO | Супра
        </div>
        <div class="header-panel">
            <input type="text" ref="searchInput" placeholder="⌘+Л поиск по имени">
          <button
              class="dark-white"
              type="button"
              :aria-label="isDarkTheme ? 'Включить светлую тему' : 'Включить темную тему'"
              :title="isDarkTheme ? 'Светлая тема' : 'Темная тема'"
              @click="toggleTheme"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                  d="M7.99998 10.4C9.32546 10.4 10.4 9.32552 10.4 8.00004C10.4 6.67455 9.32546 5.60004 7.99998 5.60004C6.67449 5.60004 5.59998 6.67455 5.59998 8.00004C5.59998 9.32552 6.67449 10.4 7.99998 10.4Z"
                  stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
              <path
                  d="M8 2V3.2M8 12.8V14M3.758 3.758L4.604 4.604M11.396 11.396L12.242 12.242M2 8H3.2M12.8 8H14M4.604 11.396L3.758 12.242M12.242 3.758L11.396 4.604"
                  stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div class="header-exit">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                  d="M3.125 14C2.825 14 2.5625 13.9 2.3375 13.7C2.1125 13.5 2 13.2667 2 13V3C2 2.73333 2.1125 2.5 2.3375 2.3C2.5625 2.1 2.825 2 3.125 2H8.58125V3H3.125V13H8.58125V14H3.125ZM10.7375 10.9167L9.93125 10.2L11.8438 8.5H5.28125V7.5H11.8063L9.89375 5.8L10.7 5.082L14 8.01533L10.7375 10.9167Z"
                  fill="currentColor"/>
            </svg>
            Выйти
          </div>
        </div>
      </div>
    </div>
  </header>

</template>

<style scoped lang="scss">
.logo {
  font-weight: 600;
  font-size: 11px;
  line-height: 14px;
  color: var(--text);
}

.header {
  background-color: var(--bg-header);
  margin-bottom: 32px;

  &-panel {
    display: flex;
    align-items: center;
    gap: 8px;

    input {
      border-radius: 8px;
      background-color: var(--bg);
      padding: 7px 20px;
      font-weight: 400;
      font-size: 11px;
      line-height: 14px;
      outline: none;
      border: 1px solid var(--border);
    }
  }

  &__inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 0;
  }

  &-search {
    background-color: #af2323;
  }

  &-exit {
    cursor: pointer;
    font-weight: 400;
    font-size: 11px;
    line-height: 14px;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 6px;
    border-radius: 4px;
    background-color: var(--bg-header);
  }
}

.dark-white {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--text);
  background: var(--bg-header);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;

  &:hover {
    background: var(--bg);
  }
}
</style>
