import { useEffect, useState } from 'react';
import {
  TASK_PRIORITY,
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS,
  TASK_STATUS_OPTIONS,
} from '../utils/constants';
import { ErrorAlert } from './ErrorAlert';

const DEFAULT_VALUES = {
  title: '',
  description: '',
  status: TASK_STATUS.TODO,
  priority: TASK_PRIORITY.MEDIUM,
  dueDate: '',
};

export function TaskForm({
  initialValues,
  submitLabel = 'Save Task',
  submitting = false,
  serverError = '',
  serverFieldErrors = {},
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setValues({ ...DEFAULT_VALUES, ...initialValues });
  }, [initialValues]);

  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function validate() {
    const nextErrors = {};
    const trimmedTitle = values.title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Title is required';
    } else if (trimmedTitle.length > 150) {
      nextErrors.title = 'Title must not exceed 150 characters';
    }
    if (values.description && values.description.length > 2000) {
      nextErrors.description = 'Description must not exceed 2000 characters';
    }
    return nextErrors;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      title: values.title.trim(),
      description: values.description.trim() || null,
      status: values.status,
      priority: values.priority,
      dueDate: values.dueDate || null,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <ErrorAlert message={serverError} />

      <div>
        <label htmlFor="task-title" className="block text-sm font-medium text-slate-700">
          Title <span className="text-rose-500">*</span>
        </label>
        <input
          id="task-title"
          name="title"
          type="text"
          maxLength={150}
          required
          value={values.title}
          onChange={handleChange}
          placeholder="e.g., Finalize quarterly roadmap"
          aria-invalid={Boolean(errors.title)}
          className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
            errors.title ? 'border-rose-400' : 'border-slate-300'
          }`}
        />
        {errors.title && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.title}</p>
        )}
      </div>

      <div>
        <label htmlFor="task-description" className="block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          id="task-description"
          name="description"
          rows={4}
          maxLength={2000}
          value={values.description}
          onChange={handleChange}
          placeholder="Add context, links, or acceptance criteria..."
          aria-invalid={Boolean(errors.description)}
          className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
            errors.description ? 'border-rose-400' : 'border-slate-300'
          }`}
        />
        <div className="mt-1 flex justify-between">
          {errors.description ? (
            <p className="text-xs font-medium text-rose-600">{errors.description}</p>
          ) : (
            <span />
          )}
          <span className="text-xs text-slate-400">{values.description.length}/2000</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="task-status" className="block text-sm font-medium text-slate-700">
            Status
          </label>
          <select
            id="task-status"
            name="status"
            value={values.status}
            onChange={handleChange}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            {TASK_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="task-priority" className="block text-sm font-medium text-slate-700">
            Priority
          </label>
          <select
            id="task-priority"
            name="priority"
            value={values.priority}
            onChange={handleChange}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            {TASK_PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="task-due-date" className="block text-sm font-medium text-slate-700">
            Due Date
          </label>
          <input
            id="task-due-date"
            name="dueDate"
            type="date"
            value={values.dueDate}
            onChange={handleChange}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
