# @linked-claims/simple-store-prisma

Prisma-backed [`SimpleStore`](https://github.com/bluesky-social/atproto/tree/main/packages/simple-store) for ATProto OAuth — drop-in persistent storage for `NodeOAuthClient` state and sessions.

## Install

```bash
npm install @linked-claims/simple-store-prisma
```

## Prisma schema

Add two models (or rename to taste) with the shape `{ key: String @id, value: Json }`:

```prisma
model OauthState {
  key   String @id
  value Json
}

model OauthSession {
  key   String @id
  value Json
}
```

Then run:

```bash
npx prisma migrate dev --name add-oauth-stores
```

## Usage

```ts
import { createPrismaSimpleStore } from '@linked-claims/simple-store-prisma'
import { NodeOAuthClient } from '@atproto/oauth-client-node'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const client = new NodeOAuthClient({
  stateStore: createPrismaSimpleStore(prisma.oauthState),
  sessionStore: createPrismaSimpleStore(prisma.oauthSession),
  // ...other options
})
```

## API

### `createPrismaSimpleStore<V>(delegate)`

Creates a `SimpleStore<string, V>` backed by a Prisma model delegate.

- **`get(key)`** — `findUnique` by key; returns `undefined` if missing
- **`set(key, value)`** — `upsert` (atomic insert-or-update)
- **`del(key)`** — `deleteMany` by key (no-op if missing)
- **`clear()`** — `deleteMany()` with no filter

### `PrismaJsonKvDelegate`

Minimal interface matching any Prisma delegate for a `{ key, value }` model. No dependency on `@prisma/client` — works with any Prisma version.

## License

MIT
