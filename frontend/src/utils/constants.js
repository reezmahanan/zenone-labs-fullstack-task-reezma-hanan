export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export const TOKEN_STORAGE_KEY = 'taskflow_access_token';

export const ROUTES = Object.freeze({
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  TASKS: '/tasks',
  CREATE_TASK: '/tasks/new',
  EDIT_TASK: '/tasks/:id/edit',
  PROFILE: '/profile',
});

export const editTaskPath = (id) => `/tasks/${id}/edit`;

export const TASK_STATUS = Object.freeze({
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
});

export const TASK_STATUS_OPTIONS = Object.freeze([
  { value: TASK_STATUS.TODO, label: 'To Do' },
  { value: TASK_STATUS.IN_PROGRESS, label: 'In Progress' },
  { value: TASK_STATUS.COMPLETED, label: 'Completed' },
]);

export const TASK_PRIORITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
});

export const TASK_PRIORITY_OPTIONS = Object.freeze([
  { value: TASK_PRIORITY.LOW, label: 'Low' },
  { value: TASK_PRIORITY.MEDIUM, label: 'Medium' },
  { value: TASK_PRIORITY.HIGH, label: 'High' },
]);

export const SORT_BY_OPTIONS = Object.freeze([
  { value: 'createdAt', label: 'Created Date' },
  { value: 'updatedAt', label: 'Last Updated' },
  { value: 'dueDate', label: 'Due Date' },
  { value: 'title', label: 'Title' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
]);

export const SORT_DIR_OPTIONS = Object.freeze([
  { value: 'desc', label: 'Descending' },
  { value: 'asc', label: 'Ascending' },
]);

export const PAGINATION_DEFAULTS = Object.freeze({
  PAGE: 0,
  SIZE: 10,
  SORT_BY: 'createdAt',
  SORT_DIR: 'desc',
});

export const PAGE_SIZE_OPTIONS = Object.freeze([5, 10, 20, 50]);
