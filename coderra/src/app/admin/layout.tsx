import { requireRole } from '@/lib/auth/guards'

/** Tutors reach the admin area too, but see a reduced view — see the page itself. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole(['ADMIN', 'TUTOR'])
  return <>{children}</>
}
