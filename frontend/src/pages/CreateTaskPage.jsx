import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { TaskForm } from '../components/TaskForm';
import { useToast } from '../hooks/useToast';
import { taskService } from '../services/taskService';
import { ROUTES } from '../utils/constants';
import { extractApiError, extractFieldErrors } from '../utils/formatters';

export function CreateTaskPage() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const { toast } = useToast();
  const navigate = useNavigate();

  async function handleSubmit(payload) {
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      await taskService.createTask(payload);
      toast.success('Task created successfully.');
      navigate(ROUTES.TASKS);
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setError(extractApiError(err, 'Failed to create task.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={ROUTES.TASKS}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to tasks
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Create Task</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add a new task with priority, status, and optional deadline.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <TaskForm
          submitLabel="Create Task"
          submitting={submitting}
          serverError={error}
          serverFieldErrors={fieldErrors}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.TASKS)}
        />
      </div>
    </div>
  );
}
