import { describe, expect, it } from 'vitest'
import { adminDb, newFirm, newUser, type TestUser } from './helpers'

type DbErr = { code?: string; message?: string; details?: string } | null

const text = (e: DbErr) => `${e?.message} ${e?.details}`

function create(user: TestUser, firmId: string, over: Record<string, unknown> = {}) {
  return user.db.rpc('support_request_create', {
    p_firm: firmId,
    p_subject: 'Invoice PDF looks wrong',
    p_message: 'The logo is cut off on the PDF.',
    p_from_path: `/f/${firmId}/invoices`,
    p_user_agent: 'Mozilla/5.0 (test)',
    ...over,
  })
}

async function createOk(user: TestUser, firmId: string, over: Record<string, unknown> = {}): Promise<string> {
  const { data, error } = await create(user, firmId, over)
  if (error || typeof data !== 'string') throw new Error(`support_request_create failed: ${error?.message}`)
  return data
}

async function row(id: string) {
  const { data, error } = await adminDb().from('support_requests').select('*').eq('id', id).single()
  if (error) throw new Error(error.message)
  return data as Record<string, unknown>
}

/** Pretends earlier requests were made, so limits can be reached without waiting. */
async function seedRequests(firmId: string, userId: string, n: number, minutesAgo = 10) {
  const created = new Date(Date.now() - minutesAgo * 60_000).toISOString()
  const rows = Array.from({ length: n }, (_, i) => ({
    firm_id: firmId,
    user_id: userId,
    subject: `Earlier ${i}`,
    message: 'Earlier request',
    created_at: created,
  }))
  const { error } = await adminDb().from('support_requests').insert(rows)
  if (error) throw new Error(error.message)
}

describe('support_request_create', () => {
  it('stores a request from an admin, a manager and a consultant, with the details', async () => {
    const f = await newFirm('Demo Consulting')
    for (const u of [f.admin, f.manager, f.consultant]) {
      const id = await createOk(u, f.firmId)
      const r = await row(id)
      expect(r).toMatchObject({
        firm_id: f.firmId,
        user_id: u.id,
        subject: 'Invoice PDF looks wrong',
        message: 'The logo is cut off on the PDF.',
        from_path: `/f/${f.firmId}/invoices`,
        user_agent: 'Mozilla/5.0 (test)',
        email_status: null,
      })
    }
  })

  it('trims the subject and keeps the message as written', async () => {
    const f = await newFirm()
    const id = await createOk(f.consultant, f.firmId, { p_subject: '  Help  ', p_message: 'Line 1\nLine 2' })
    expect(await row(id)).toMatchObject({ subject: 'Help', message: 'Line 1\nLine 2' })
  })

  it('refuses a user who is not a member of the firm', async () => {
    const f = await newFirm()
    const other = await newFirm()
    const outsider = await newUser('outsider')
    for (const u of [outsider, other.admin, other.consultant]) {
      const { error } = await create(u, f.firmId)
      expect(error?.code).toBe('42501')
    }
  })

  it('checks the subject and message lengths', async () => {
    const f = await newFirm()
    const cases: [Record<string, unknown>, string][] = [
      [{ p_subject: '   ' }, 'SUPPORT_SUBJECT_INVALID'],
      [{ p_subject: ' \t ' }, 'SUPPORT_SUBJECT_INVALID'],
      [{ p_subject: null }, 'SUPPORT_SUBJECT_INVALID'],
      [{ p_subject: 'a'.repeat(151) }, 'SUPPORT_SUBJECT_INVALID'],
      [{ p_subject: 'two\nlines' }, 'SUPPORT_SUBJECT_INVALID'],
      [{ p_message: '  \n ' }, 'SUPPORT_MESSAGE_INVALID'],
      [{ p_message: null }, 'SUPPORT_MESSAGE_INVALID'],
      [{ p_message: 'm'.repeat(5001) }, 'SUPPORT_MESSAGE_INVALID'],
    ]
    for (const [over, code] of cases) {
      const { error } = await create(f.manager, f.firmId, over)
      expect(text(error)).toContain(code)
    }
    await createOk(f.manager, f.firmId, { p_subject: 's'.repeat(150), p_message: 'm'.repeat(5000) })
  })

  it('drops a from path that is not a same-app /f/ path, and cuts a long user agent', async () => {
    const f = await newFirm()
    for (const bad of ['https://evil.example/f/x', '//evil.example/f/', '/login', '/f/x\\..', `/f/${'a'.repeat(600)}`]) {
      const id = await createOk(f.admin, f.firmId, { p_from_path: bad })
      expect((await row(id)).from_path).toBeNull()
    }
    const id = await createOk(f.manager, f.firmId, { p_from_path: null, p_user_agent: 'u'.repeat(900) })
    const r = await row(id)
    expect(r.from_path).toBeNull()
    expect((r.user_agent as string).length).toBe(500)
  })

  it('allows 5 requests per user per hour', async () => {
    const f = await newFirm()
    await seedRequests(f.firmId, f.consultant.id, 4)
    await createOk(f.consultant, f.firmId)
    const { error } = await create(f.consultant, f.firmId)
    expect(text(error)).toContain('SUPPORT_LIMIT_USER')
    // Another user in the same firm is not affected.
    await createOk(f.manager, f.firmId)
  })

  it('counts the user limit across firms, and only the last hour', async () => {
    const a = await newFirm()
    const b = await newFirm()
    const { error: mErr } = await adminDb().from('firm_members').insert({ firm_id: b.firmId, user_id: a.manager.id, role: 'consultant' })
    if (mErr) throw new Error(mErr.message)
    await seedRequests(a.firmId, a.manager.id, 5)
    const { error } = await create(a.manager, b.firmId)
    expect(text(error)).toContain('SUPPORT_LIMIT_USER')

    const c = await newFirm()
    await seedRequests(c.firmId, c.admin.id, 5, 120)
    await createOk(c.admin, c.firmId)
  })

  it('allows 20 requests per firm per day', async () => {
    const f = await newFirm()
    const helper = await newUser('helper')
    const { error: mErr } = await adminDb().from('firm_members').insert({ firm_id: f.firmId, user_id: helper.id, role: 'consultant' })
    if (mErr) throw new Error(mErr.message)
    // 20 made over the day by someone else (2 hours ago, so outside the per-user hour).
    await seedRequests(f.firmId, helper.id, 20, 120)
    const { error } = await create(f.admin, f.firmId)
    expect(text(error)).toContain('SUPPORT_LIMIT_FIRM')
    // Another firm is not affected.
    const other = await newFirm()
    await createOk(other.admin, other.firmId)
  })
})

describe('support_request_finish', () => {
  it('records sent or failed once, by the user who made the request', async () => {
    const f = await newFirm()
    const id = await createOk(f.consultant, f.firmId)

    const byOther = await f.admin.db.rpc('support_request_finish', { p_id: id, p_sent: true })
    expect(byOther.error?.code).toBe('42501')

    const done = await f.consultant.db.rpc('support_request_finish', { p_id: id, p_sent: true })
    expect(done.error).toBeNull()
    expect((await row(id)).email_status).toBe('sent')

    const again = await f.consultant.db.rpc('support_request_finish', { p_id: id, p_sent: false })
    expect(text(again.error)).toContain('SUPPORT_STATE')
    expect((await row(id)).email_status).toBe('sent')

    const id2 = await createOk(f.consultant, f.firmId)
    await f.consultant.db.rpc('support_request_finish', { p_id: id2, p_sent: false })
    expect((await row(id2)).email_status).toBe('failed')
  })

  it('does not reveal whether another firm’s request exists', async () => {
    const f = await newFirm()
    const other = await newFirm()
    const id = await createOk(other.admin, other.firmId)
    const r = await f.admin.db.rpc('support_request_finish', { p_id: id, p_sent: true })
    expect(r.error?.code).toBe('42501')
    const missing = await f.admin.db.rpc('support_request_finish', { p_id: crypto.randomUUID(), p_sent: true })
    expect(missing.error?.code).toBe('42501')
  })
})

describe('support_requests table', () => {
  it('cannot be read, written, changed or deleted directly by any firm member', async () => {
    const f = await newFirm()
    const id = await createOk(f.admin, f.firmId)
    for (const u of [f.admin, f.manager, f.consultant]) {
      const read = await u.db.from('support_requests').select('id').eq('id', id)
      expect(read.error?.code).toBe('42501')
      const ins = await u.db
        .from('support_requests')
        .insert({ firm_id: f.firmId, user_id: u.id, subject: 'x', message: 'y' })
      expect(ins.error?.code).toBe('42501')
      const upd = await u.db.from('support_requests').update({ email_status: 'sent' }).eq('id', id)
      expect(upd.error?.code).toBe('42501')
      const del = await u.db.from('support_requests').delete().eq('id', id)
      expect(del.error?.code).toBe('42501')
    }
    expect((await row(id)).email_status).toBeNull()
  })
})
