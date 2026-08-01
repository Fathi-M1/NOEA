interface PageShellProps {
  children:   React.ReactNode
  className?: string
  /** Use 'narrow' for form-heavy pages (workspace, settings) */
  width?: 'default' | 'narrow'
}

export function PageShell({ children, className, width = 'default' }: PageShellProps) {
  const maxW = width === 'narrow' ? 'max-w-3xl' : 'max-w-7xl'
  return (
    <div
      className={`mx-auto w-full ${maxW} page-enter ${className ?? ''}`}
      style={{
        padding:   'clamp(24px, 4vw, 48px)',
        minHeight: '100vh',
      }}
    >
      {children}
    </div>
  )
}
