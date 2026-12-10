<script lang="ts">
  import {
    Bell,
    BriefcaseBusiness,
    ChevronDown,
    ChevronsLeft,
    ChevronsRight,
    CircleHelp,
    Eye,
    FolderKanban,
    Gauge,
    LayoutDashboard,
    ListTodo,
    LogOut,
    Plus,
    Search,
    Settings,
    Sparkles,
    Trash2,
    UsersRound,
    X,
  } from '@lucide/svelte';
  import { clsx } from 'clsx';
  import customersData from '../../data/customers.json';
  import issuesData from '../../data/issues.json';
  import projectsData from '../../data/projects.json';
  import type { Customer, Issue, Project } from '../../lib/types';
  import QueryProvider from './QueryProvider.svelte';
  import IssueTable from '../issues/IssueTable.svelte';

  type View = 'Dashboard' | 'Customers' | 'Projects' | 'Issues' | 'Reports';

  let activeView = $state<View>('Dashboard');
  let sidebarCollapsed = $state(false);
  let globalSearch = $state('');
  let issueSearch = $state('');
  let searchOpen = $state(false);
  let userMenuOpen = $state(false);
  let hiddenCustomerIds = $state<string[]>([]);
  let hiddenProjectIds = $state<string[]>([]);
  let selectedCustomer = $state<Customer | null>(null);
  let selectedProject = $state<Project | null>(null);

  const nav = [
    { label: 'Dashboard' },
    { label: 'Customers' },
    { label: 'Projects' },
    { label: 'Issues' },
    { label: 'Reports' },
  ] satisfies { label: View }[];

  const customers = customersData as Customer[];
  const projects = projectsData as Project[];
  const issues = issuesData as Issue[];
  const visibleCustomers = $derived(customers.filter((customer) => !hiddenCustomerIds.includes(customer.id)));
  const visibleProjects = $derived(projects.filter((project) => !hiddenProjectIds.includes(project.id)));
  const globalSearchResults = $derived(getGlobalSearchResults(globalSearch));

  const stats = [
    { label: 'Open issues', value: '42', delta: '+12%', tone: 'blue' },
    { label: 'Active projects', value: '18', delta: '+4%', tone: 'green' },
    { label: 'Blocked work', value: '5', delta: '-2', tone: 'red' },
  ];

  const activities = [
    ['Client Portal', 'Approval status moved to review', '8 min ago'],
    ['Ops Dashboard', 'Health indicator fix assigned', '22 min ago'],
    ['Checkout Refresh', 'Campaign filter request blocked', '1 h ago'],
  ];

  const topLinks = [
    { label: 'Dashboard', view: 'Dashboard' },
    { label: 'Pages', view: 'Customers' },
    { label: 'Apps', view: 'Issues' },
    { label: 'Layouts', view: 'Projects' },
    { label: 'Help', view: 'Reports' },
  ] satisfies { label: string; view: View }[];

  const pageDescription = $derived(
    {
      Dashboard: 'Overview, activity and open work',
      Customers: 'Seed customers exposed through the template API',
      Projects: 'Project health and delivery status',
      Issues: 'Interactive TanStack Table with local cache additions',
      Reports: 'Template-ready reporting placeholders',
    }[activeView],
  );

  function statusClass(status: Customer['status'] | Project['status'] | Project['health']) {
    return {
      active: 'bg-emerald-100 text-emerald-700',
      paused: 'bg-slate-100 text-slate-700',
      archived: 'bg-slate-200 text-slate-700',
      planning: 'bg-sky-100 text-sky-700',
      review: 'bg-amber-100 text-amber-700',
      done: 'bg-emerald-100 text-emerald-700',
      good: 'bg-emerald-100 text-emerald-700',
      warning: 'bg-amber-100 text-amber-700',
      critical: 'bg-rose-100 text-rose-700',
    }[status];
  }

  function submitGlobalSearch() {
    const firstResult = globalSearchResults[0];
    if (firstResult) {
      openSearchResult(firstResult);
      return;
    }

    if (globalSearch.trim()) {
      issueSearch = globalSearch.trim();
      activeView = 'Issues';
    }
  }

  type SearchResult =
    | { kind: 'customer'; title: string; subtitle: string; customer: Customer }
    | { kind: 'project'; title: string; subtitle: string; project: Project }
    | { kind: 'issue'; title: string; subtitle: string; issue: Issue };

  function getGlobalSearchResults(query: string): SearchResult[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];

    const customerResults = visibleCustomers
      .filter((customer) => [customer.name, customer.industry, customer.status].join(' ').toLowerCase().includes(normalized))
      .slice(0, 3)
      .map((customer) => ({
        kind: 'customer' as const,
        title: customer.name,
        subtitle: `${customer.industry} · ${customer.status}`,
        customer,
      }));

    const projectResults = visibleProjects
      .filter((project) => [project.name, project.status, project.health, project.customerId].join(' ').toLowerCase().includes(normalized))
      .slice(0, 3)
      .map((project) => ({
        kind: 'project' as const,
        title: project.name,
        subtitle: `${project.status} · ${project.health}`,
        project,
      }));

    const issueResults = issues
      .filter((issue) =>
        [issue.title, issue.description, issue.assignee, issue.status, issue.priority, issue.type, issue.labels.join(' ')]
          .join(' ')
          .toLowerCase()
          .includes(normalized),
      )
      .slice(0, 5)
      .map((issue) => ({
        kind: 'issue' as const,
        title: issue.title,
        subtitle: `${issue.status.replace('_', ' ')} · ${issue.assignee}`,
        issue,
      }));

    return [...customerResults, ...projectResults, ...issueResults];
  }

  function openSearchResult(result: SearchResult) {
    searchOpen = false;

    if (result.kind === 'customer') {
      selectedCustomer = result.customer;
      activeView = 'Customers';
      return;
    }

    if (result.kind === 'project') {
      selectedProject = result.project;
      activeView = 'Projects';
      return;
    }

    issueSearch = result.title;
    activeView = 'Issues';
  }

  function hideCustomer(customer: Customer) {
    hiddenCustomerIds = [...hiddenCustomerIds, customer.id];
    if (selectedCustomer?.id === customer.id) selectedCustomer = null;
  }

  function hideProject(project: Project) {
    hiddenProjectIds = [...hiddenProjectIds, project.id];
    if (selectedProject?.id === project.id) selectedProject = null;
  }
</script>

<QueryProvider>
  <div class="min-h-screen bg-app-bg text-app-text">
    <aside
      class={clsx(
        'fixed inset-y-0 start-0 z-20 hidden flex-col bg-app-sidebar text-white shadow-2xl shadow-slate-900/20 transition-[width] duration-200 lg:flex',
        sidebarCollapsed ? 'w-24' : 'w-72',
      )}
    >
      <div class={clsx('flex h-24 items-center border-b border-white/10 px-6', sidebarCollapsed ? 'justify-center' : 'justify-between')}>
        <div class="flex items-center gap-3">
          <div class="flex size-11 items-center justify-center rounded-lg bg-app-primary text-lg font-bold">P</div>
          <div class={clsx(sidebarCollapsed && 'sr-only')}>
            <p class="text-xl font-bold leading-none">ProjectDesk</p>
            <p class="mt-1 text-xs font-medium text-slate-300">Astro TanStack Demo</p>
          </div>
        </div>
        <button
          class={clsx('rounded-lg bg-white/10 p-2 text-slate-300 hover:bg-white/15 hover:text-white', sidebarCollapsed && 'absolute end-3 top-7')}
          onclick={() => (sidebarCollapsed = !sidebarCollapsed)}
          type="button"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {#if sidebarCollapsed}
            <ChevronsRight size={22} />
          {:else}
            <ChevronsLeft size={22} />
          {/if}
        </button>
      </div>

      <nav class={clsx('flex-1 space-y-8 overflow-y-auto px-4 py-6', sidebarCollapsed && 'px-3')}>
        <div>
          <p class={clsx('px-3 text-xs font-bold uppercase tracking-wider text-slate-400', sidebarCollapsed && 'sr-only')}>Workspace</p>
          <div class="mt-3 space-y-1">
            {#each nav as item}
              <button
                class={clsx(
                  'flex w-full items-center rounded-lg px-3 py-3 text-sm font-semibold transition',
                  sidebarCollapsed ? 'justify-center' : 'justify-between',
                  item.label === activeView
                    ? 'bg-app-primary text-white shadow-lg shadow-blue-950/25'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white',
                )}
                onclick={() => (activeView = item.label)}
                type="button"
              >
                <span class="flex items-center gap-3">
                  {#if item.label === 'Dashboard'}
                    <LayoutDashboard size={19} />
                  {:else if item.label === 'Customers'}
                    <UsersRound size={19} />
                  {:else if item.label === 'Projects'}
                    <FolderKanban size={19} />
                  {:else if item.label === 'Issues'}
                    <ListTodo size={19} />
                  {:else}
                    <Gauge size={19} />
                  {/if}
                  <span class={clsx(sidebarCollapsed && 'sr-only')}>{item.label}</span>
                </span>
                {#if item.label === activeView && !sidebarCollapsed}
                  <span class="size-1.5 rounded-full bg-white"></span>
                {/if}
              </button>
            {/each}
          </div>
        </div>

        <div>
          <p class={clsx('px-3 text-xs font-bold uppercase tracking-wider text-slate-400', sidebarCollapsed && 'sr-only')}>Demo</p>
          <div class={clsx('mt-3 rounded-lg bg-app-sidebar-soft p-4', sidebarCollapsed && 'flex justify-center p-3')}>
            <div class="flex items-center gap-2 text-sm font-semibold" title="Local cache enabled">
              <Sparkles size={18} class="text-sky-300" />
              <span class={clsx(sidebarCollapsed && 'sr-only')}>Local cache enabled</span>
            </div>
            <p class={clsx('mt-2 text-sm leading-6 text-slate-300', sidebarCollapsed && 'sr-only')}>
              New issues are stored in this browser only. Reset anytime.
            </p>
            <p class={clsx('mt-2 text-sm leading-6 text-slate-300', sidebarCollapsed && 'sr-only')}>
              Astro pages with Svelte islands, as CASOON uses them for
              <a href="https://www.casoon.de/astro-enterprise/" hreflang="de" class="text-sky-300 underline underline-offset-2 hover:text-white">Astro in the enterprise</a>.
            </p>
          </div>
        </div>
      </nav>

      <div class="p-4">
        <button class="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/15" type="button">
          <CircleHelp size={18} />
          <span class={clsx(sidebarCollapsed && 'sr-only')}>Docs & Components</span>
        </button>
      </div>
    </aside>

    <div class={clsx('transition-[padding] duration-200', sidebarCollapsed ? 'lg:ps-24' : 'lg:ps-72')}>
      <header class="sticky top-0 z-10 border-b border-app-border bg-app-panel/95 backdrop-blur">
        <div class="flex h-20 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div class="hidden items-center gap-2 md:flex">
            {#each topLinks as item}
              <button
                class={clsx(
                  'rounded-lg px-4 py-3 text-sm font-semibold transition',
                  item.view === activeView ? 'bg-app-primary-soft text-app-primary' : 'text-slate-600 hover:bg-slate-100',
                )}
                onclick={() => (activeView = item.view)}
                type="button"
              >
                {item.label}
              </button>
            {/each}
          </div>

          <div class="relative flex min-w-0 flex-1 items-center gap-3 md:max-w-md">
            <form
              class="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-100 px-3 text-slate-500"
              onsubmit={(event) => {
                event.preventDefault();
                submitGlobalSearch();
              }}
            >
              <button class="grid size-7 place-items-center rounded-md hover:bg-white hover:text-app-primary" type="submit" aria-label="Search issues">
                <Search size={19} />
              </button>
              <input
                class="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400"
                bind:value={globalSearch}
                onfocus={() => (searchOpen = true)}
                placeholder="Search customers, projects, issues"
                type="search"
              />
            </form>

            {#if searchOpen && globalSearch.trim()}
              <div class="absolute start-0 top-14 z-30 max-h-[420px] w-full overflow-y-auto rounded-lg border border-app-border bg-app-panel p-2 text-sm shadow-2xl shadow-slate-900/15">
                {#if globalSearchResults.length > 0}
                  {#each globalSearchResults as result}
                    <button
                      class="flex w-full items-start justify-between gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-100"
                      onclick={() => openSearchResult(result)}
                      type="button"
                    >
                      <span class="min-w-0">
                        <span class="block truncate font-bold text-slate-900">{result.title}</span>
                        <span class="mt-1 block truncate text-xs font-semibold text-app-muted">{result.subtitle}</span>
                      </span>
                      <span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-bold capitalize text-slate-600">{result.kind}</span>
                    </button>
                  {/each}
                {:else}
                  <button
                    class="w-full rounded-lg px-3 py-3 text-left font-semibold text-slate-700 hover:bg-slate-100"
                    onclick={submitGlobalSearch}
                    type="button"
                  >
                    Search issues for "{globalSearch.trim()}"
                  </button>
                {/if}
              </div>
            {/if}
          </div>

          <div class="relative flex items-center gap-2">
            <button class="icon-button" type="button" aria-label="Notifications"><Bell size={20} /></button>
            <button class="hidden icon-button sm:inline-flex" onclick={() => (activeView = 'Reports')} type="button" aria-label="Settings"><Settings size={20} /></button>
            <button
              class="flex items-center gap-3 rounded-lg bg-slate-100 py-1.5 pe-3 ps-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              onclick={() => (userMenuOpen = !userMenuOpen)}
              type="button"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
            >
              <span class="flex size-9 items-center justify-center rounded-md bg-emerald-100 text-emerald-700">JS</span>
              <span class="hidden sm:inline">Demo User</span>
              <ChevronDown size={16} />
            </button>

            {#if userMenuOpen}
              <div class="absolute end-0 top-14 z-30 w-72 rounded-lg border border-app-border bg-app-panel p-2 text-sm shadow-2xl shadow-slate-900/15" role="menu">
                <div class="border-b border-app-border px-3 py-3">
                  <p class="font-bold text-slate-950">Demo User</p>
                  <p class="mt-1 text-xs font-semibold text-app-muted">demo@example.com</p>
                </div>
                <button
                  class="mt-2 flex w-full items-center justify-between rounded-lg px-3 py-2.5 font-semibold text-slate-700 hover:bg-slate-100"
                  onclick={() => {
                    activeView = 'Customers';
                    userMenuOpen = false;
                  }}
                  type="button"
                  role="menuitem"
                >
                  Profile data
                  <UsersRound size={17} />
                </button>
                <button
                  class="flex w-full items-center justify-between rounded-lg px-3 py-2.5 font-semibold text-slate-700 hover:bg-slate-100"
                  onclick={() => {
                    activeView = 'Reports';
                    userMenuOpen = false;
                  }}
                  type="button"
                  role="menuitem"
                >
                  Demo settings
                  <Settings size={17} />
                </button>
                <button
                  class="flex w-full items-center justify-between rounded-lg px-3 py-2.5 font-semibold text-rose-700 hover:bg-rose-50"
                  onclick={() => {
                    userMenuOpen = false;
                    activeView = 'Dashboard';
                  }}
                  type="button"
                  role="menuitem"
                >
                  Logout demo
                  <LogOut size={17} />
                </button>
              </div>
            {/if}
          </div>
        </div>
      </header>

      <main class="px-4 py-8 sm:px-6 lg:px-8">
        <div class="mb-8 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p class="text-sm font-semibold text-app-muted">Home / {activeView}</p>
            <h1 class="mt-2 text-2xl font-bold tracking-normal text-slate-950">{activeView}</h1>
            <p class="mt-1 text-sm font-medium text-app-muted">{pageDescription}</p>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button class="flex h-12 items-center gap-3 rounded-lg bg-app-panel px-4 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-app-border" type="button">
              <BriefcaseBusiness size={18} />
              Select Project
              <ChevronDown size={17} />
            </button>
            <button
              class="flex size-12 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-lg shadow-emerald-900/15"
              onclick={() => (activeView = 'Issues')}
              type="button"
              aria-label="Create issue"
            >
              <Plus size={24} />
            </button>
          </div>
        </div>

        {#if activeView === 'Dashboard'}
          <section class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div class="grid gap-6 md:grid-cols-3">
              {#each stats as stat}
                <article class="admin-card p-6">
                  <div class="flex items-start justify-between">
                    <div>
                      <p class="text-sm font-semibold text-app-muted">{stat.label}</p>
                      <p class="mt-3 text-4xl font-bold tracking-normal text-slate-950">{stat.value}</p>
                    </div>
                    <span
                      class={clsx(
                        'rounded-md px-2 py-1 text-xs font-bold',
                        stat.tone === 'green' && 'bg-emerald-100 text-emerald-700',
                        stat.tone === 'red' && 'bg-rose-100 text-rose-700',
                        stat.tone === 'blue' && 'bg-blue-100 text-blue-700',
                      )}
                    >
                      {stat.delta}
                    </span>
                  </div>
                </article>
              {/each}
            </div>

            <article class="admin-card row-span-2 p-6">
              <div class="flex items-start justify-between">
                <div>
                  <h2 class="text-lg font-bold text-slate-950">Recent activity</h2>
                  <p class="mt-1 text-sm font-medium text-app-muted">Live-looking demo feed</p>
                </div>
                <span class="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">Online</span>
              </div>
              <div class="mt-6 space-y-5">
                {#each activities as activity}
                  <div class="border-b border-dashed border-app-border pb-5 last:border-0 last:pb-0">
                    <p class="text-sm font-bold text-slate-900">{activity[0]}</p>
                    <p class="mt-1 text-sm text-slate-600">{activity[1]}</p>
                    <p class="mt-2 text-xs font-semibold uppercase tracking-wide text-app-muted">{activity[2]}</p>
                  </div>
                {/each}
              </div>
            </article>

            <IssueTable initialSearch={issueSearch} />
          </section>
        {:else if activeView === 'Issues'}
          <section class="grid gap-6">
            <IssueTable initialSearch={issueSearch} />
          </section>
        {:else if activeView === 'Customers'}
          <section class="admin-card overflow-hidden">
            <div class="border-b border-app-border p-6">
              <h2 class="text-xl font-bold text-slate-950">Customers</h2>
              <p class="mt-1 text-sm font-medium text-app-muted">Template seed data from `/api/customers.json`.</p>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full min-w-[680px] text-left">
                <thead>
                  <tr class="border-b border-app-border text-xs font-bold uppercase tracking-wide text-app-muted">
                    <th class="px-6 py-4">Customer</th>
                    <th class="px-6 py-4">Industry</th>
                    <th class="px-6 py-4">Status</th>
                    <th class="px-6 py-4">API</th>
                    <th class="px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {#each visibleCustomers as customer}
                    <tr class="border-b border-dashed border-app-border last:border-b-0 hover:bg-slate-50">
                      <td class="px-6 py-5 text-sm font-bold text-slate-950">{customer.name}</td>
                      <td class="px-6 py-5 text-sm font-semibold text-slate-600">{customer.industry}</td>
                      <td class="px-6 py-5">
                        <span class={clsx('rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(customer.status))}>
                          {customer.status}
                        </span>
                      </td>
                      <td class="px-6 py-5 text-sm font-semibold text-app-primary">/api/customers.json</td>
                      <td class="px-6 py-5">
                        <div class="flex items-center gap-2">
                          <button class="grid size-9 place-items-center rounded-lg bg-app-primary-soft text-app-primary hover:bg-blue-100" onclick={() => (selectedCustomer = customer)} type="button" aria-label={`View ${customer.name}`}>
                            <Eye size={17} />
                          </button>
                          <button class="grid size-9 place-items-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100" onclick={() => hideCustomer(customer)} type="button" aria-label={`Delete ${customer.name}`}>
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </section>
        {:else if activeView === 'Projects'}
          <section class="grid gap-6 lg:grid-cols-3">
            {#each visibleProjects as project}
              <article class="admin-card p-6">
                <div class="flex items-start justify-between gap-4">
                  <div>
                    <h2 class="text-lg font-bold text-slate-950">{project.name}</h2>
                    <p class="mt-2 text-sm font-medium text-app-muted">{project.customerId}</p>
                  </div>
                  <span class={clsx('rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(project.health))}>
                    {project.health}
                  </span>
                </div>
                <div class="mt-8 flex items-center justify-between border-t border-dashed border-app-border pt-5">
                  <span class={clsx('rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(project.status))}>
                    {project.status}
                  </span>
                  <div class="flex items-center gap-2">
                    <button class="grid size-9 place-items-center rounded-lg bg-app-primary-soft text-app-primary hover:bg-blue-100" onclick={() => (selectedProject = project)} type="button" aria-label={`View ${project.name}`}>
                      <Eye size={17} />
                    </button>
                    <button class="grid size-9 place-items-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100" onclick={() => hideProject(project)} type="button" aria-label={`Delete ${project.name}`}>
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </article>
            {/each}
          </section>
        {:else}
          <section class="grid gap-6 lg:grid-cols-3">
            <article class="admin-card p-6">
              <h2 class="text-lg font-bold text-slate-950">Template health</h2>
              <p class="mt-3 text-4xl font-bold text-slate-950">A</p>
              <p class="mt-2 text-sm font-medium text-app-muted">Reusable shell, API and table patterns are active.</p>
            </article>
            <article class="admin-card p-6">
              <h2 class="text-lg font-bold text-slate-950">Seed endpoints</h2>
              <p class="mt-3 text-4xl font-bold text-slate-950">3</p>
              <p class="mt-2 text-sm font-medium text-app-muted">Customers, projects and issues are exposed as JSON APIs.</p>
            </article>
            <article class="admin-card p-6">
              <h2 class="text-lg font-bold text-slate-950">Local cache</h2>
              <p class="mt-3 text-4xl font-bold text-slate-950">On</p>
              <p class="mt-2 text-sm font-medium text-app-muted">Issue additions stay in the current browser.</p>
            </article>
          </section>
        {/if}
      </main>
    </div>

    {#if selectedCustomer || selectedProject}
      <div class="fixed inset-0 z-40 bg-slate-950/30 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
        <div class="ms-auto flex h-full max-w-lg flex-col rounded-lg border border-app-border bg-app-panel shadow-2xl shadow-slate-950/20">
          <div class="flex items-start justify-between gap-4 border-b border-app-border p-6">
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">{selectedCustomer ? 'Customer details' : 'Project details'}</p>
              <h3 class="mt-2 text-xl font-bold text-slate-950">{selectedCustomer?.name ?? selectedProject?.name}</h3>
            </div>
            <button class="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200" onclick={() => { selectedCustomer = null; selectedProject = null; }} type="button" aria-label="Close details">
              <X size={20} />
            </button>
          </div>
          <div class="flex-1 space-y-5 overflow-y-auto p-6">
            {#if selectedCustomer}
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Industry</p>
                <p class="mt-2 text-sm font-semibold text-slate-800">{selectedCustomer.industry}</p>
              </div>
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Status</p>
                <span class={clsx('mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(selectedCustomer.status))}>{selectedCustomer.status}</span>
              </div>
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-app-muted">API endpoint</p>
                <p class="mt-2 text-sm font-semibold text-app-primary">/api/customers.json</p>
              </div>
            {:else if selectedProject}
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Customer</p>
                <p class="mt-2 text-sm font-semibold text-slate-800">{selectedProject.customerId}</p>
              </div>
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Status</p>
                <span class={clsx('mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(selectedProject.status))}>{selectedProject.status}</span>
              </div>
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Health</p>
                <span class={clsx('mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(selectedProject.health))}>{selectedProject.health}</span>
              </div>
            {/if}
          </div>
          <div class="flex items-center justify-between gap-3 border-t border-app-border p-6">
            <button class="rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200" onclick={() => { selectedCustomer = null; selectedProject = null; }} type="button">Close</button>
            {#if selectedCustomer}
              <button class="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700" onclick={() => hideCustomer(selectedCustomer)} type="button">
                <Trash2 size={17} />
                Delete customer
              </button>
            {:else if selectedProject}
              <button class="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700" onclick={() => hideProject(selectedProject)} type="button">
                <Trash2 size={17} />
                Delete project
              </button>
            {/if}
          </div>
        </div>
      </div>
    {/if}
  </div>
</QueryProvider>
