import { createHash } from 'node:crypto'

const requiredItemFields = ['title', 'details', 'time', 'day', 'kind', 'area']
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8'
  }
})

function isValidRows(rows) {
  return Array.isArray(rows) && rows.every(row =>
    row &&
    Number.isSafeInteger(row.id) &&
    Number.isSafeInteger(row.rev) &&
    (row.item === null ||
      (row.item &&
        typeof row.item === 'object' &&
        !Array.isArray(row.item) &&
        row.item.id === row.id &&
        requiredItemFields.every(field => typeof row.item[field] === 'string') &&
        typeof row.item.done === 'boolean'))
  )
}

function normalizeRows(rows) {
  if (!Array.isArray(rows)) throw new Error('Supabase returned an invalid row set')

  return rows.map(row => {
    const id = Number(row.id)
    const rev = Number(row.rev)
    if (!Number.isSafeInteger(id) || !Number.isSafeInteger(rev)) {
      throw new Error('Supabase returned an invalid planner record')
    }

    const item = row.item === null ? null : {
      id: Number(row.item.id),
      title: row.item.title,
      details: row.item.details,
      area: row.item.area,
      kind: row.item.kind,
      day: row.item.day,
      time: row.item.time,
      done: row.item.done
    }
    if (item && (!Number.isSafeInteger(item.id) || item.id !== id ||
      !requiredItemFields.every(field => typeof item[field] === 'string') ||
      typeof item.done !== 'boolean')) {
      throw new Error('Supabase returned an invalid planner item')
    }

    return { id, rev, item }
  })
}

function tagFor(rows) {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex')
}

async function supabaseFetch(url, key, path, options = {}) {
  try {
    return { response: await fetch(`${url}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        ...options.headers
      }
    }) }
  } catch (error) {
    console.error('Supabase request failed:', error)
    return { error }
  }
}

async function loadRows(url, key) {
  const result = await supabaseFetch(
    url,
    key,
    'planner_records?select=id,rev,item&order=rev.desc,id.desc'
  )
  if (result.error) return result
  if (!result.response.ok) {
    console.error('Supabase planner read failed:', result.response.status)
    return { error: new Error('Supabase planner read failed') }
  }

  let rawRows
  try {
    rawRows = await result.response.json()
  } catch (error) {
    console.error('Supabase planner response was not JSON:', error)
    return { error }
  }

  try {
    return { rows: normalizeRows(rawRows) }
  } catch (error) {
    console.error('Supabase planner data is invalid:', error)
    return { error }
  }
}

async function handle(request) {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '')
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return reply({ error: 'Planner storage is not configured' }, 503)

  if (request.method === 'GET') {
    const result = await loadRows(url, key)
    return result.error
      ? reply({ error: 'Planner storage is unavailable' }, 502)
      : reply({ rows: result.rows, tag: tagFor(result.rows) })
  }

  if (request.method !== 'PUT') {
    return reply({ error: 'Method not allowed' }, 405)
  }

  const requestUrl = new URL(request.url)
  if (request.headers.get('Origin') !== requestUrl.origin ||
    request.headers.get('Content-Type') !== 'application/json') {
    return reply({ error: 'Request origin or content type is not allowed' }, 403)
  }

  let payload
  try {
    payload = await request.json()
  } catch {
    return reply({ error: 'Request body must be valid JSON' }, 400)
  }
  if (!payload || !isValidRows(payload.rows) ||
    !(payload.tag === null || typeof payload.tag === 'string')) {
    return reply({ error: 'Invalid planner data' }, 400)
  }

  const current = await loadRows(url, key)
  if (current.error) return reply({ error: 'Planner storage is unavailable' }, 502)
  if (payload.tag !== tagFor(current.rows)) return reply({ error: 'Planner data changed' }, 409)

  const result = await supabaseFetch(url, key, 'rpc/merge_planner_records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_records: payload.rows })
  })
  if (result.error) return reply({ error: 'Planner storage is unavailable' }, 502)
  if (!result.response.ok) {
    console.error('Supabase planner write failed:', result.response.status)
    return reply({ error: 'Planner storage is unavailable' }, 502)
  }

  return reply({})
}

export async function GET(request) {
  return handle(request)
}

export async function PUT(request) {
  return handle(request)
}
