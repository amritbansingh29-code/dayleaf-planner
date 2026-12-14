import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import handler from '../api/planner.mjs'

const originalFetch = globalThis.fetch
const originalUrl = process.env.SUPABASE_URL
const originalKey = process.env.SUPABASE_PUBLISHABLE_KEY
let databaseRows
let rpcCalls

function item(id) {
  return {
    id,
    title: 'Shared task',
    details: '',
    area: 'Personal',
    kind: 'Task',
    day: '2026-12-14',
    time: '',
    done: false
  }
}

function request(method, body, origin = 'https://app.test') {
  return new Request('https://app.test/api/planner', {
    method,
    headers: {
      Origin: origin,
      'Content-Type': 'application/json'
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
}

beforeEach(() => {
  process.env.SUPABASE_URL = 'https://project.supabase.co'
  process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable'
  databaseRows = []
  rpcCalls = 0
  globalThis.fetch = async (input, options = {}) => {
    const url = new URL(input)
    if (url.pathname === '/rest/v1/planner_records') {
      return new Response(JSON.stringify(databaseRows), { status: 200 })
    }
    if (url.pathname === '/rest/v1/rpc/merge_planner_records') {
      rpcCalls += 1
      return new Response(null, { status: 204 })
    }
    return new Response('', { status: 404 })
  }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalUrl === undefined) delete process.env.SUPABASE_URL
  else process.env.SUPABASE_URL = originalUrl
  if (originalKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY
  else process.env.SUPABASE_PUBLISHABLE_KEY = originalKey
})

test('GET returns normalized rows and a concurrency tag', async () => {
  databaseRows = [{ id: '7', rev: '2', item: item(7) }]

  const response = await handler(request('GET'))
  const body = await response.json()

  assert.equal(response.status, 200)
  assert.deepEqual(body.rows, [{ id: 7, rev: 2, item: item(7) }])
  assert.match(body.tag, /^[a-f0-9]{64}$/)
})

test('PUT rejects a stale tag instead of overwriting newer shared data', async () => {
  const initial = await handler(request('GET'))
  const { tag } = await initial.json()
  databaseRows = [{ id: '8', rev: '3', item: item(8) }]

  const response = await handler(request('PUT', {
    tag,
    rows: [{ id: 7, rev: 2, item: item(7) }]
  }))

  assert.equal(response.status, 409)
  assert.equal(rpcCalls, 0)
})

test('PUT merges valid records through the Supabase RPC', async () => {
  const initial = await handler(request('GET'))
  const { tag } = await initial.json()

  const response = await handler(request('PUT', {
    tag,
    rows: [{ id: 7, rev: 2, item: item(7) }]
  }))

  assert.equal(response.status, 200)
  assert.equal(rpcCalls, 1)
})
