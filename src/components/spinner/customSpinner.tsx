import { twMerge } from 'tailwind-merge'

interface CustomSpinnerProps {
  className?: string
}

function CustomSpinner({ className }: CustomSpinnerProps) {
  return (
    <div
      className={twMerge(
        'animate-spin rounded-full border-2 border-muted border-t-foreground',
        className,
      )}
    />
  )
}

export default CustomSpinner
