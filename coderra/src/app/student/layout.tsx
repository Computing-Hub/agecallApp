import { requireRole } from '@/lib/auth/guards'

/**
 * Server-side gate for every /student route.
 *
 * This runs on the server on every request. It is not the only check — each Server
 * Action re-checks too — because a layout guard protects pages, not mutations.
 */
export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole(['STUDENT'])
  return <>{children}</>
}
