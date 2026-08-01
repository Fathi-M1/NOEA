'use client'

import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function NewProjectButton() {
  return (
    <Link
      href="/workspace"
      className={cn(buttonVariants({ size: 'sm' }), 'gap-2')}
    >
      + New Project
    </Link>
  )
}
