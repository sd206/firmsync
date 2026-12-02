'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

/** Top-right Help menu, for every role: Help centre (when configured) and Contact support. */
export function HelpMenu({ firmId, helpUrl }: { firmId: string; helpUrl: string | null }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const supportPath = `/f/${firmId}/support`
  // The page the user is on goes with the request; the support page itself tells support nothing.
  const supportHref =
    pathname && pathname !== supportPath ? `${supportPath}?from=${encodeURIComponent(pathname)}` : supportPath

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = 'block rounded-md px-3 py-2 hover:bg-selected'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-md px-2 py-1 text-sm text-white/85 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      >
        Help<span aria-hidden className="ml-1">▾</span>
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-56 rounded-lg border bg-card p-1 text-sm text-foreground shadow-lg">
          {helpUrl && (
            <a href={helpUrl} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
              Help centre<span className="sr-only"> (opens in a new tab)</span>
              <span aria-hidden className="ml-1 text-muted-foreground">↗</span>
            </a>
          )}
          <Link href={supportHref} className={item} onClick={() => setOpen(false)}>
            Contact support
          </Link>
        </div>
      )}
    </div>
  )
}
