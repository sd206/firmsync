'use server'

import { headers } from 'next/headers'
import { requireFirmRole } from '@/lib/auth/context'
import { type FormResult, str } from '@/lib/form'
import { cleanUserAgent, safeFromPath } from './context'
import { createSupportRequest, finishSupportRequest } from './data'
import { submitSupportRequest } from './submit'

/** Contact support: every role may send. */
export async function submitSupportRequestAction(firmId: string, formData: FormData): Promise<FormResult<{ emailed: boolean }>> {
  const { db, email, role, firmName } = await requireFirmRole(firmId, ['admin', 'manager', 'consultant'])
  const h = await headers()
  return submitSupportRequest(
    {
      env: process.env,
      create: (input) => createSupportRequest(db, firmId, input),
      finish: (id, sent) => finishSupportRequest(db, id, sent),
    },
    {
      ctx: {
        firmId,
        firmName,
        email,
        role,
        fromPath: safeFromPath(str(formData, 'from')),
        // From the request, as on the page, never from the form.
        userAgent: cleanUserAgent(h.get('user-agent')),
      },
      subject: str(formData, 'subject'),
      message: str(formData, 'message'),
    },
  )
}
