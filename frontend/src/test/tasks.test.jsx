import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRoutes } from '../App';
import { authService } from '../services/authService';
import { taskService } from '../services/taskService';
import { TOKEN_STORAGE_KEY } from '../utils/constants';

vi.mock('../services/authService', () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
    getCurrentUser: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../services/taskService', () => ({
  taskService: {
    getSummary: vi.fn(),
    getTasks: vi.fn(),
    getTaskById: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    updateTaskStatus: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

const MOCK_USER = {
  id: 1,
  name: 'Alice',
  email: 'alice@example.com',
  role: 'USER',
  createdAt: '2026-12-01T10:00:00',
};

const SAMPLE_TASK = {
  id: 42,
  title: 'Prepare release notes',
  description: 'Summarize sprint changes',
  status: 'TODO',
  priority: 'HIGH',
  dueDate: '2026-12-31',
  createdAt: '2026-12-20T10:00:00',
  updatedAt: '2026-12-20T10:00:00',
};

function renderAuthenticatedApp(initialEntries) {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-test-token');
  authService.getCurrentUser.mockResolvedValueOnce(MOCK_USER);

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Task management workflows', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
  });

  it('validates and creates a task then navigates to task list', async () => {
    const user = userEvent.setup();
    taskService.createTask.mockResolvedValueOnce({ ...SAMPLE_TASK, id: 100 });
    taskService.getTasks.mockResolvedValue({
      content: [{ ...SAMPLE_TASK, id: 100 }],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });

    renderAuthenticatedApp(['/tasks/new']);

    expect(await screen.findByRole('heading', { name: /create task/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create task/i }));
    expect(screen.getByText(/title is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/title/i), '  Launch checklist  ');
    await user.selectOptions(screen.getByLabelText(/priority/i), 'HIGH');
    await user.click(screen.getByRole('button', { name: /create task/i }));

    await waitFor(() => {
      expect(taskService.createTask).toHaveBeenCalledWith({
        title: 'Launch checklist',
        description: null,
        status: 'TODO',
        priority: 'HIGH',
        dueDate: null,
      });
    });

    expect(await screen.findByRole('heading', { name: /all tasks/i })).toBeInTheDocument();
  });

  it('loads and edits an existing task', async () => {
    const user = userEvent.setup();
    taskService.getTaskById.mockResolvedValueOnce(SAMPLE_TASK);
    taskService.updateTask.mockResolvedValueOnce({
      ...SAMPLE_TASK,
      title: 'Updated release notes',
      status: 'IN_PROGRESS',
    });
    taskService.getTasks.mockResolvedValueOnce({
      content: [{ ...SAMPLE_TASK, title: 'Updated release notes' }],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });

    renderAuthenticatedApp(['/tasks/42/edit']);

    const titleInput = await screen.findByLabelText(/title/i);
    expect(titleInput).toHaveValue('Prepare release notes');

    await user.clear(titleInput);
    await user.type(titleInput, 'Updated release notes');
    await user.selectOptions(screen.getByLabelText(/status/i), 'IN_PROGRESS');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(taskService.updateTask).toHaveBeenCalledWith('42', {
        title: 'Updated release notes',
        description: 'Summarize sprint changes',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: '2026-12-31',
      });
    });
  });

  it('updates task status inline and deletes a task after confirmation', async () => {
    const user = userEvent.setup();
    taskService.getTasks
      .mockResolvedValueOnce({
        content: [SAMPLE_TASK],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      })
      .mockResolvedValueOnce({
        content: [],
        page: 0,
        size: 10,
        totalElements: 0,
        totalPages: 0,
      });
    taskService.updateTaskStatus.mockResolvedValueOnce({
      ...SAMPLE_TASK,
      status: 'COMPLETED',
    });
    taskService.deleteTask.mockResolvedValueOnce();

    renderAuthenticatedApp(['/tasks']);

    expect(await screen.findByText('Prepare release notes')).toBeInTheDocument();

    const statusSelect = screen.getByLabelText(/change status for prepare release notes/i);
    await user.selectOptions(statusSelect, 'COMPLETED');

    await waitFor(() => {
      expect(taskService.updateTaskStatus).toHaveBeenCalledWith(42, 'COMPLETED');
    });

    await user.click(screen.getByRole('button', { name: /delete prepare release notes/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(taskService.deleteTask).toHaveBeenCalledWith(42);
    });
    expect(await screen.findByText(/no tasks yet/i)).toBeInTheDocument();
  });

  it('displays API error alert with retry when loading tasks fails', async () => {
    const user = userEvent.setup();
    taskService.getTasks
      .mockRejectedValueOnce({
        response: { data: { message: 'Temporary server error' } },
      })
      .mockResolvedValueOnce({
        content: [SAMPLE_TASK],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      });

    renderAuthenticatedApp(['/tasks']);

    expect(await screen.findByRole('alert')).toHaveTextContent('Temporary server error');

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Prepare release notes')).toBeInTheDocument();
  });
});
