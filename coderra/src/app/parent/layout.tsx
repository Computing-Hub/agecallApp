import { requireRole } from '@/lib/auth/guards'

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  await requireRole(['PARENT'])
  return <>{children}</>
}
