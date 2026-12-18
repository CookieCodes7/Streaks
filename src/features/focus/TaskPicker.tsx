import { useAppStore } from '@/store/useAppStore'
import { Select } from '@/components/common/Field'
import { FieldLabel } from '@/components/common/Field'

interface Props {
  value?: string
  onChange: (id: string | undefined) => void
  disabled?: boolean
}

/** Choose the activity a focus session counts toward. */
export function TaskPicker({ value, onChange, disabled }: Props) {
  const activities = useAppStore((s) => s.activities).filter((a) => !a.archivedAt)
  return (
    <div>
      <FieldLabel htmlFor="task">Task</FieldLabel>
      <Select id="task" disabled={disabled} value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Unassigned focus</option>
        {activities.map((a) => (
          <option key={a.id} value={a.id}>
            {a.icon} {a.name}{a.type === 'timed' && a.targetSeconds ? ` (${Math.round(a.targetSeconds / 60)} min/day)` : ''}
          </option>
        ))}
      </Select>
    </div>
  )
}
