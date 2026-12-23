import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  ListTodo,
  X,
  Calendar,
} from 'lucide-react';
import { PriorityBadge } from '../components/Badge';
import { Pagination } from '../components/Pagination';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { taskService } from '../services/taskService';
import {
  editTaskPath,
  PAGINATION_DEFAULTS,
  ROUTES,
  SORT_BY_OPTIONS,
  SORT_DIR_OPTIONS,
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from '../utils/constants';
import { extractApiError, formatDate, isOverdue } from '../utils/formatters';

export function TasksPage() {
  const [tasksPage, setTasksPage] = useState({
    content: [],
    page: PAGINATION_DEFAULTS.PAGE,
    size: PAGINATION_DEFAULTS.SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState(PAGINATION_DEFAULTS.SORT_BY);
  const [sortDir, setSortDir] = useState(PAGINATION_DEFAULTS.SORT_DIR);
  const [page, setPage] = useState(PAGINATION_DEFAULTS.PAGE);
  const [size, setSize] = useState(PAGINATION_DEFAULTS.SIZE);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(searchInput, 300);
  const { toast } = useToast();

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getTasks({
        search: debouncedSearch.trim(),
        status: statusFilter,
        priority: priorityFilter,
        sortBy,
        sortDir,
        page,
        size,
      });
      setTasksPage(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, sortBy, sortDir, page, size]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  function handleFilterChange(setter) {
    return (event) => {
      setter(event.target.value);
      setPage(0);
    };
  }

  function clearFilters() {
    setSearchInput('');
    setStatusFilter('');
    setPriorityFilter('');
    setSortBy(PAGINATION_DEFAULTS.SORT_BY);
    setSortDir(PAGINATION_DEFAULTS.SORT_DIR);
    setPage(0);
  }

  async function handleStatusChange(task, newStatus) {
    if (task.status === newStatus) return;
    setUpdatingTaskId(task.id);
    try {
      const updated = await taskService.updateTaskStatus(task.id, newStatus);
      setTasksPage((prev) => ({
        ...prev,
        content: prev.content.map((item) => (item.id === updated.id ? updated : item)),
      }));
      toast.success('Task status updated.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update task status.'));
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(taskToDelete.id);
      toast.success(`Deleted "${taskToDelete.title}".`);
      setTaskToDelete(null);

      // If deleting the last item on a non-first page, move back one page.
      if (tasksPage.content.length === 1 && page > 0) {
        setPage((prev) => prev - 1);
      } else {
        await loadTasks();
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete task.'));
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilters = Boolean(searchInput.trim() || statusFilter || priorityFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, update status, and organize every task in your workspace.
          </p>
        </div>
        <Link
          to={ROUTES.CREATE_TASK}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Create Task
        </Link>
      </div>

      {/* Filters toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <label htmlFor="tasks-search" className="sr-only">
              Search tasks by title
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="tasks-search"
              type="search"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(0);
              }}
              placeholder="Search by title..."
              className="block w-full rounded-xl border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={handleFilterChange(setStatusFilter)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {TASK_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-priority" className="sr-only">
              Filter by priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={handleFilterChange(setPriorityFilter)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              <option value="">All Priorities</option>
              {TASK_PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="sort-by" className="sr-only">
              Sort by
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={handleFilterChange(setSortBy)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              {SORT_BY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="sort-dir" className="sr-only">
              Sort direction
            </label>
            <select
              id="sort-dir"
              value={sortDir}
              onChange={handleFilterChange(setSortDir)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              {SORT_DIR_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      <ErrorAlert message={error} onRetry={loadTasks} />

      {loading ? (
        <LoadingState label="Loading tasks..." />
      ) : tasksPage.content.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title={hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or filters to find what you are looking for.'
              : 'Get started by creating your first task.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to={ROUTES.CREATE_TASK}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Create Task
              </Link>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Task
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Priority
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Due Date
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {tasksPage.content.map((task) => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  return (
                    <tr key={task.id} className="transition hover:bg-slate-50/80">
                      <td className="max-w-sm px-5 py-4">
                        <p className="font-semibold text-slate-900">{task.title}</p>
                        {task.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {task.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <select
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          disabled={updatingTaskId === task.id}
                          onChange={(event) => handleStatusChange(task, event.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60"
                        >
                          {TASK_STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            overdue ? 'text-rose-600' : 'text-slate-600'
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                          {overdue && <span className="font-semibold">(Overdue)</span>}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={editTaskPath(task.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                            aria-label={`Edit ${task.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setTaskToDelete(task)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                            aria-label={`Delete ${task.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={tasksPage.page}
            size={tasksPage.size}
            totalElements={tasksPage.totalElements}
            totalPages={tasksPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(newSize) => {
              setSize(newSize);
              setPage(0);
            }}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete task?"
        message={`Are you sure you want to permanently delete "${taskToDelete?.title ?? ''}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setTaskToDelete(null)}
      />
    </div>
  );
}
