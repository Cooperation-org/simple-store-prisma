import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPrismaSimpleStore } from '../../src/prisma-simple-store'
import type { PrismaJsonKvDelegate } from '../../src/prisma-simple-store'

function createMockDelegate(): PrismaJsonKvDelegate & {
  findUnique: ReturnType<typeof vi.fn>
  upsert: ReturnType<typeof vi.fn>
  deleteMany: ReturnType<typeof vi.fn>
} {
  return {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    deleteMany: vi.fn(),
  }
}

interface TestSession {
  accessToken: string
  refreshToken: string
}

describe('createPrismaSimpleStore', () => {
  let delegate: ReturnType<typeof createMockDelegate>
  let store: ReturnType<typeof createPrismaSimpleStore<TestSession>>

  beforeEach(() => {
    delegate = createMockDelegate()
    store = createPrismaSimpleStore<TestSession>(delegate)
  })

  describe('get', () => {
    it('returns the value when the key exists', async () => {
      const session: TestSession = {
        accessToken: 'abc',
        refreshToken: 'xyz',
      }
      delegate.findUnique.mockResolvedValue({ key: 'did:plc:123', value: session })

      const result = await store.get('did:plc:123')

      expect(delegate.findUnique).toHaveBeenCalledWith({
        where: { key: 'did:plc:123' },
      })
      expect(result).toEqual(session)
    })

    it('returns undefined when the key does not exist', async () => {
      delegate.findUnique.mockResolvedValue(null)

      const result = await store.get('did:plc:missing')

      expect(result).toBeUndefined()
    })
  })

  describe('set', () => {
    it('upserts the value with the correct key', async () => {
      const session: TestSession = {
        accessToken: 'abc',
        refreshToken: 'xyz',
      }
      delegate.upsert.mockResolvedValue({})

      await store.set('did:plc:123', session)

      expect(delegate.upsert).toHaveBeenCalledWith({
        where: { key: 'did:plc:123' },
        create: { key: 'did:plc:123', value: session },
        update: { value: session },
      })
    })
  })

  describe('del', () => {
    it('deletes by key using deleteMany', async () => {
      delegate.deleteMany.mockResolvedValue({ count: 1 })

      await store.del('did:plc:123')

      expect(delegate.deleteMany).toHaveBeenCalledWith({
        where: { key: 'did:plc:123' },
      })
    })

    it('does not throw when the key does not exist', async () => {
      delegate.deleteMany.mockResolvedValue({ count: 0 })

      await expect(store.del('did:plc:missing')).resolves.toBeUndefined()
    })
  })

  describe('clear', () => {
    it('deletes all rows with no filter', async () => {
      delegate.deleteMany.mockResolvedValue({ count: 5 })

      await store.clear!()

      expect(delegate.deleteMany).toHaveBeenCalledWith()
    })
  })
})
