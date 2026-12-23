import { getPriorityLabel, getStatusLabel } from '../utils/formatters';

const STATUS_CLASSES = {
  TODO: 'bg-slate-100 text-slate-700 ring-slate-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-800 ring-amber-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const PRIORITY_CLASSES = {
  LOW: 'bg-sky-50 text-sky-700 ring-sky-200',
  MEDIUM: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  HIGH: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export function StatusBadge({ status }) {
  const styles = STATUS_CLASSES[status] || STATUS_CLASSES.TODO;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles}`}
    >
      {getStatusLabel(status)}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const styles = PRIORITY_CLASSES[priority] || PRIORITY_CLASSES.MEDIUM;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles}`}
    >
      {getPriorityLabel(priority)}
    </span>
  );
}
