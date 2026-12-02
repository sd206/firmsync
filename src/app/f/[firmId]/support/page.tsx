import { headers } from 'next/headers'
import { requireFirmRole } from '@/lib/auth/context'
import { cleanUserAgent, includedDetails, safeFromPath, supportReady } from '@/modules/support/context'
import { SupportForm } from './support-form'

export default async function SupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ firmId: string }>
  searchParams: Promise<{ from?: string | string[] }>
}) {
  const { firmId } = await params
  const { from } = await searchParams
  const { email, role, firmName } = await requireFirmRole(firmId, ['admin', 'manager', 'consultant'])
  const h = await headers()
  const fromPath = safeFromPath(typeof from === 'string' ? from : null)
  const details = includedDetails({ firmId, firmName, email, role, fromPath, userAgent: cleanUserAgent(h.get('user-agent')) })

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Contact support</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tell us what you need or what went wrong. We usually reply within one business day, by email to {email}.
      </p>
      <SupportForm firmId={firmId} from={fromPath ?? ''} details={details} ready={supportReady(process.env)} />
    </div>
  )
}
