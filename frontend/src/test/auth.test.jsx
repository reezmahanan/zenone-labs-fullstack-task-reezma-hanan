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

function renderApp(initialEntries = ['/login']) {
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

describe('Authentication and protected routes', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
  });

  it('redirects unauthenticated users from protected dashboard to login', async () => {
    renderApp(['/dashboard']);

    expect(await screen.findByRole('heading', { name: /sign in to taskflow/i })).toBeInTheDocument();
  });

  it('validates registration fields and displays server conflict error', async () => {
    const user = userEvent.setup();
    authService.register.mockRejectedValueOnce({
      response: { data: { message: 'Email is already registered' } },
    });

    renderApp(['/register']);

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
  });

  it('registers a user successfully and navigates to login', async () => {
    const user = userEvent.setup();
    authService.register.mockResolvedValueOnce({
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });

    renderApp(['/register']);

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: /sign in to taskflow/i })).toBeInTheDocument();
    expect(authService.register).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
  });

  it('handles invalid login credentials with error alert', async () => {
    const user = userEvent.setup();
    authService.login.mockRejectedValueOnce({
      response: { data: { message: 'Invalid email or password' } },
    });

    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('logs in, persists token, navigates to dashboard, and signs out cleanly', async () => {
    const user = userEvent.setup();
    authService.login.mockResolvedValueOnce({
      token: 'jwt-abc-123',
      tokenType: 'Bearer',
      expiresIn: 86400000,
      user: { id: 1, name: 'Alice Smith', email: 'alice@example.com', role: 'USER' },
    });
    authService.logout.mockResolvedValueOnce({ message: 'Logged out successfully' });
    taskService.getSummary.mockResolvedValueOnce({
      totalTasks: 3,
      todoTasks: 1,
      inProgressTasks: 1,
      completedTasks: 1,
      highPriorityTasks: 1,
      overdueTasks: 0,
      upcomingDeadlines: [],
      recentTasks: [],
    });

    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /dashboard/i })).toBeInTheDocument();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-abc-123');

    const signOutButtons = screen.getAllByRole('button', { name: /sign out/i });
    await user.click(signOutButtons[0]);

    await waitFor(() => {
      expect(authService.logout).toHaveBeenCalledTimes(1);
      expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    });
    expect(await screen.findByRole('heading', { name: /sign in to taskflow/i })).toBeInTheDocument();
  });
});
