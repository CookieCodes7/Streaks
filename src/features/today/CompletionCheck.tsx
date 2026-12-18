import { motion, useReducedMotion, AnimatePresence } from 'motion/react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

interface Props {
  done: boolean
  onToggle: () => void
  label: string
}

/** Completion control: a spring-animated check with a one-shot success ring on completion. */
export function CompletionCheck({ done, onToggle, label }: Props) {
  const reduce = useReducedMotion()
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={onToggle}
      whileTap={reduce ? undefined : { scale: 0.86 }}
      className={cn(
        'relative grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors duration-300',
        done
          ? 'bg-gradient-to-br from-[#6ff0b6] to-[#3fc98a] text-[#06120c] shadow-[0_0_22px_-4px_rgba(82,230,163,0.75),inset_0_1px_0_rgba(255,255,255,0.6)]'
          : 'bg-white/[0.04] ring-1 ring-inset ring-white/[0.12] hover:ring-white/25',
      )}
    >
      <AnimatePresence>
        {done && !reduce && (
          <motion.span
            key="pulse"
            aria-hidden
            className="absolute inset-0 rounded-full ring-2 ring-[#52e6a3]"
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{ scale: 1.9, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      <motion.span
        initial={false}
        animate={{ scale: done ? 1 : 0.4, opacity: done ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 22 }}
        className="grid place-items-center"
      >
        <Check size={18} strokeWidth={3} />
      </motion.span>
    </motion.button>
  )
}
