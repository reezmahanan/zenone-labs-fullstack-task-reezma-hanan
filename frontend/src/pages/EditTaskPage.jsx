import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { TaskForm } from '../components/TaskForm';
import { LoadingState } from '../components/LoadingState';
import { ErrorAlert } from '../components/ErrorAlert';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../hooks/useToast';
import { taskService } from '../services/taskService';
import { ROUTES } from '../utils/constants';
import { extractApiError, extractFieldErrors } from '../utils/formatters';

export function EditTaskPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await taskService.getTaskById(id);
      setTask(data);
    } catch (err) {
      setLoadError(extractApiError(err, 'Task not found or you do not have access to it.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setSubmitError('');
    setFieldErrors({});
    try {
      await taskService.updateTask(id, payload);
      toast.success('Task updated successfully.');
      navigate(ROUTES.TASKS);
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setSubmitError(extractApiError(err, 'Failed to update task.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await taskService.deleteTask(id);
      toast.success('Task deleted.');
      navigate(ROUTES.TASKS, { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete task.'));
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading task..." />;
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          to={ROUTES.TASKS}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to tasks
        </Link>
        <ErrorAlert message={loadError} onRetry={loadTask} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            to={ROUTES.TASKS}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to tasks
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Edit Task</h1>
          <p className="mt-1 text-sm text-slate-500">
            Update task details, status, priority, or due date.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete Task
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <TaskForm
          initialValues={{
            title: task.title || '',
            description: task.description || '',
            status: task.status,
            priority: task.priority,
            dueDate: task.dueDate || '',
          }}
          submitLabel="Save Changes"
          submitting={submitting}
          serverError={submitError}
          serverFieldErrors={fieldErrors}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.TASKS)}
        />
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete task?"
        message={`Are you sure you want to permanently delete "${task.title}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setConfirmOpen(false)}
      />
    </div>
  );
}
