import { CheckSquare, ListChecks, SlidersHorizontal, CalendarClock } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: ListChecks,
    title: 'Manage every task effortlessly',
    description: 'Create, edit, prioritize, and track tasks from To Do through Completed in one place.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Find what you need fast',
    description: 'Filter by status or priority, search by title, sort by due date, and update statuses inline.',
  },
  {
    icon: CalendarClock,
    title: 'Stay ahead of deadlines',
    description: 'See live task counts, overdue alerts, upcoming deadlines, and recent activity on your dashboard.',
  },
];

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-12">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:col-span-5 lg:flex">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-500/15 blur-3xl" />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-900/50">
            <CheckSquare className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <span className="text-xl font-bold tracking-tight">TaskFlow</span>
        </div>

        <div className="relative space-y-8">
          <div>
            <h2 className="text-3xl leading-tight font-bold tracking-tight">
              Organize work clearly. Ship what matters.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Your personal workspace to plan tasks, track progress, and hit every deadline without the clutter.
            </p>
          </div>

          <ul className="space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, description }) => (
              <li key={itemTitle} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-indigo-300">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{itemTitle}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} TaskFlow
        </p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
              <CheckSquare className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">TaskFlow</span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}

            <div className="mt-6">{children}</div>
          </div>

          {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
