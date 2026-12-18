import { afterEach } from 'vitest'

/**
 * In-memory Storage installed at setup-file import time, BEFORE any test module
 * imports the Zustand store. zustand's persist middleware captures the storage
 * object when the store is created, so installing it later (e.g. in beforeEach)
 * is too late.
 */
class MemoryStorage implements Storage {
  private store = new Map<string, string>()
  get length() { return this.store.size }
  clear() { this.store.clear() }
  getItem(key: string) { return this.store.has(key) ? this.store.get(key)! : null }
  key(i: number) { return Array.from(this.store.keys())[i] ?? null }
  removeItem(key: string) { this.store.delete(key) }
  setItem(key: string, value: string) { this.store.set(key, String(value)) }
}

const memory = new MemoryStorage()
Object.defineProperty(globalThis, 'localStorage', { value: memory, configurable: true, writable: true })

afterEach(() => {
  memory.clear()
})
