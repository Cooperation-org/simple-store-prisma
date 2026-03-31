import type { SimpleStore, Value } from '@atproto-labs/simple-store'

/**
 * Minimal interface matching any Prisma delegate for a model with
 * `{ key: String @id, value: Json }` columns.
 *
 * Works with any Prisma version — no dependency on `@prisma/client`.
 */
export interface PrismaJsonKvDelegate {
  findUnique(args: {
    where: { key: string }
  }): Promise<{ key: string; value: unknown } | null>

  upsert(args: {
    where: { key: string }
    create: { key: string; value: unknown }
    update: { value: unknown }
  }): Promise<unknown>

  deleteMany(args?: {
    where?: { key: string }
  }): Promise<unknown>
}

/**
 * Creates a `SimpleStore<string, V>` backed by a Prisma model delegate.
 *
 * The delegate must point to a table with `{ key: String @id, value: Json }`.
 *
 * @example
 * ```ts
 * const stateStore = createPrismaSimpleStore<NodeSavedState>(prisma.oauthState)
 * const sessionStore = createPrismaSimpleStore<NodeSavedSession>(prisma.oauthSession)
 * ```
 */
export function createPrismaSimpleStore<V extends Value>(
  delegate: PrismaJsonKvDelegate,
): SimpleStore<string, V> {
  return {
    async get(key: string): Promise<V | undefined> {
      const row = await delegate.findUnique({ where: { key } })
      return row ? (row.value as V) : undefined
    },

    async set(key: string, value: V): Promise<void> {
      await delegate.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      })
    },

    async del(key: string): Promise<void> {
      await delegate.deleteMany({ where: { key } })
    },

    async clear(): Promise<void> {
      await delegate.deleteMany()
    },
  }
}
