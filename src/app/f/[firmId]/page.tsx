import Link from 'next/link'
import { requireFirmRole } from '@/lib/auth/context'
import { formatMoney } from '@/lib/domain/money'
import { getFirm } from '@/modules/firms/data'
import { getDashboardSummary } from '@/modules/firms/dashboard'
import { getStorageStatus } from '@/modules/storage/data'
import { formatBytes, usagePercent } from '@/lib/domain/storage'

type SetupStep = { label: string; done: boolean; href: string | null }

/** The setup checklist; not shown at all once every step is done. */
function FinishSetup({ steps }: { steps: SetupStep[] }) {
  if (steps.every((s) => s.done)) return null
  return (
    <>
      <h2 className="mt-8 text-lg font-medium">Finish setup</h2>
      <ul className="mt-2 space-y-2 text-sm">
        {steps.map((item) => (
          <li key={item.label}>
            {item.href ? (
              <Link href={item.href} className="underline underline-offset-4">
                {item.label}
              </Link>
            ) : (
              <span>{item.label}</span>
            )}
            <span className="ml-2 text-muted-foreground">{item.done ? '(Done)' : '(Not done)'}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

export default async function FirmDashboard({ params }: { params: Promise<{ firmId: string }> }) {
  const { firmId } = await params
  const { firmName, role, db } = await requireFirmRole(firmId, ['admin', 'manager', 'consultant'])

  if (role === 'consultant') {
    return (
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold">{firmName} dashboard</h1>
        <p className="mt-4 text-sm">
          <Link href={`/f/${firmId}/my-projects`} className="underline underline-offset-4">
            My projects
          </Link>
        </p>
        <p className="mt-2 text-sm">
          <Link href={`/f/${firmId}/timesheet`} className="underline underline-offset-4">
            My timesheet
          </Link>
        </p>
      </div>
    )
  }

  const [summary, firm, storage] = await Promise.all([
    getDashboardSummary(db, firmId, role),
    getFirm(db, firmId),
    getStorageStatus(db, firmId),
  ])
  const storageNotice = storage.ok && storage.data.level !== 'ok' ? storage.data : null
  const currency = firm.ok ? firm.data.currency : 'USD'
  const canEditSettings = role === 'admin' || role === 'manager'

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">{firmName} dashboard</h1>
      {storageNotice && (
        <p className="mt-3 text-sm">
          You&apos;ve used {formatBytes(storageNotice.used)} of {formatBytes(storageNotice.allowance)} of storage (
          {usagePercent(storageNotice.used, storageNotice.allowance)}%).{' '}
          <Link href={`/f/${firmId}/settings/storage`} className="underline underline-offset-4">
            Manage storage
          </Link>
        </p>
      )}

      {!summary.ok ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {summary.error}
        </p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="rounded border p-3">
              <dt className="text-muted-foreground">Active consultants</dt>
              <dd className="text-2xl font-semibold">{summary.data.consultants}</dd>
            </div>
            <div className="rounded border p-3">
              <dt className="text-muted-foreground">Active clients</dt>
              <dd className="text-2xl font-semibold">{summary.data.clients}</dd>
            </div>
            <div className="rounded border p-3">
              <dt className="text-muted-foreground">Active projects</dt>
              <dd className="text-2xl font-semibold">{summary.data.projects}</dd>
            </div>
            <div className="rounded border p-3" data-testid="awaiting-approval">
              <dt className="text-muted-foreground">
                <Link href={`/f/${firmId}/timesheets`} className="underline underline-offset-4">
                  Awaiting approval
                </Link>
              </dt>
              <dd className="text-2xl font-semibold" data-testid="awaiting-approval-count">
                {summary.data.awaitingApproval}
              </dd>
            </div>
          </dl>
          {summary.data.awaitingApproval === 0 && (
            <p className="mt-3 text-sm" data-testid="no-approvals">
              Nothing awaiting approval. Submitted weeks appear here once consultants submit them.{' '}
              <Link href={`/f/${firmId}/timesheets`} className="underline underline-offset-4">
                Timesheet approvals
              </Link>
            </p>
          )}
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div className="rounded border p-3" data-testid="outstanding">
              <dt className="text-muted-foreground">
                <Link href={`/f/${firmId}/invoices/unpaid`} className="underline underline-offset-4">
                  Outstanding
                </Link>
              </dt>
              <dd className="text-2xl font-semibold">{formatMoney(summary.data.outstanding, currency)}</dd>
            </div>
            <div className="rounded border p-3" data-testid="overdue">
              <dt className="text-muted-foreground">Overdue</dt>
              <dd className="text-2xl font-semibold">{formatMoney(summary.data.overdue, currency)}</dd>
              <dd className="text-muted-foreground">
                {summary.data.overdueCount} {summary.data.overdueCount === 1 ? 'invoice' : 'invoices'}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-sm">
            <Link href={`/f/${firmId}/timesheet`} className="underline underline-offset-4">
              My timesheet
            </Link>
          </p>
          <p className="mt-2 text-sm">
            <Link href={`/f/${firmId}/reports/pnl`} className="underline underline-offset-4">
              Profit &amp; loss
            </Link>
          </p>

          <FinishSetup
            steps={[
              { label: 'Add your firm logo', done: summary.data.hasLogo, href: canEditSettings ? `/f/${firmId}/settings` : null },
              { label: 'Add a client', done: summary.data.clients > 0, href: `/f/${firmId}/clients` },
              { label: 'Add a project', done: summary.data.projects > 0, href: `/f/${firmId}/projects` },
              { label: 'Assign a consultant to a project', done: summary.data.assignments > 0, href: `/f/${firmId}/projects` },
            ]}
          />
        </>
      )}
    </div>
  )
}
