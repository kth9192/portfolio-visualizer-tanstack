import { twMerge } from 'tailwind-merge'

interface CustomSpinnerProps {
  className?: string
}

function CustomSpinner({ className }: CustomSpinnerProps) {
  return (
    <div
      className={twMerge(
        'animate-spin rounded-full border-2 border-gray-300 border-t-gray-900',
        className,
      )}
    />
  )
}

export default CustomSpinner
