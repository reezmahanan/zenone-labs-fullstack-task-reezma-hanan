import { TASK_PRIORITY_OPTIONS, TASK_STATUS, TASK_STATUS_OPTIONS } from './constants';

export function getStatusLabel(status) {
  return TASK_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status;
}

export function getPriorityLabel(priority) {
  return TASK_PRIORITY_OPTIONS.find((item) => item.value === priority)?.label ?? priority;
}

export function formatDate(value) {
  if (!value) return 'No due date';
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);
}

export function isOverdue(dueDate, status) {
  if (!dueDate || status === TASK_STATUS.COMPLETED) return false;
  const due = new Date(`${dueDate}T23:59:59`);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < Date.now();
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) {
    if (error?.message === 'Network Error') {
      return 'Unable to reach the server. Please verify the backend is running.';
    }
    return fallback;
  }

  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }

  return fallback;
}

export function extractFieldErrors(error) {
  const messages = error?.response?.data?.messages;
  if (messages && typeof messages === 'object' && !Array.isArray(messages)) {
    return messages;
  }
  return {};
}
