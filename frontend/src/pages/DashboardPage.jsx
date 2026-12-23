import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  Loader,
  CalendarClock,
  ArrowRight,
  PlusCircle,
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { StatusBadge, PriorityBadge } from '../components/Badge';
import { LoadingState } from '../components/LoadingState';
import { ErrorAlert } from '../components/ErrorAlert';
import { EmptyState } from '../components/EmptyState';
import { taskService } from '../services/taskService';
import { editTaskPath, ROUTES } from '../utils/constants';
import { extractApiError, formatDate, isOverdue } from '../utils/formatters';

export function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getSummary();
      setSummary(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard summary.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) {
    return <LoadingState label="Loading your dashboard..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track progress, priorities, and upcoming deadlines at a glance.
          </p>
        </div>
        <Link
          to={ROUTES.TASKS}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View all tasks
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <ErrorAlert message={error} onRetry={loadSummary} />

      {summary && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Task metrics">
            <StatCard
              label="Total Tasks"
              value={summary.totalTasks}
              icon={ListTodo}
              accent="indigo"
              hint={summary.overdueTasks > 0 ? `${summary.overdueTasks} overdue` : 'All on track'}
            />
            <StatCard
              label="Completed"
              value={summary.completedTasks}
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="Pending (To Do)"
              value={summary.todoTasks}
              icon={Clock}
              accent="slate"
            />
            <StatCard
              label="In Progress"
              value={summary.inProgressTasks}
              icon={Loader}
              accent="amber"
            />
            <StatCard
              label="High Priority"
              value={summary.highPriorityTasks}
              icon={Flame}
              accent="rose"
            />
          </section>

          {summary.totalTasks === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No tasks yet"
              description="Create your first task to start tracking deadlines and progress."
              action={
                <Link
                  to={ROUTES.CREATE_TASK}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Create your first task
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-slate-900">Upcoming Deadlines</h2>
                  </div>
                </div>
                {summary.upcomingDeadlines.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-slate-500">
                    No upcoming deadlines scheduled.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {summary.upcomingDeadlines.map((task) => (
                      <li key={task.id} className="transition hover:bg-slate-50">
                        <Link
                          to={editTaskPath(task.id)}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {task.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Due {formatDate(task.dueDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <PriorityBadge priority={task.priority} />
                            <StatusBadge status={task.status} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <h2 className="text-base font-semibold text-slate-900">Recent Tasks</h2>
                  <Link
                    to={ROUTES.TASKS}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    See all
                  </Link>
                </div>
                {summary.recentTasks.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-slate-500">
                    No recent tasks found.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {summary.recentTasks.map((task) => {
                      const overdue = isOverdue(task.dueDate, task.status);
                      return (
                        <li key={task.id} className="transition hover:bg-slate-50">
                          <Link
                            to={editTaskPath(task.id)}
                            className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {task.title}
                              </p>
                              <p
                                className={`mt-0.5 text-xs ${
                                  overdue ? 'font-medium text-rose-600' : 'text-slate-500'
                                }`}
                              >
                                {task.dueDate
                                  ? `${overdue ? 'Overdue · ' : 'Due '}${formatDate(task.dueDate)}`
                                  : 'No due date'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <PriorityBadge priority={task.priority} />
                              <StatusBadge status={task.status} />
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
