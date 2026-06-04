<script lang="ts">
  import {
    createTable,
    getCoreRowModel,
    getSortedRowModel,
    type ColumnDef,
    type SortingState,
  } from '@tanstack/table-core';
  import { useQueryClient } from '@tanstack/svelte-query';
  import { ArrowDownUp, ChevronLeft, ChevronRight, Eye, Plus, RotateCcw, Search, Trash2, X } from '@lucide/svelte';
  import { clsx } from 'clsx';
  import seedIssues from '../../data/issues.json';
  import type { Issue, IssuePriority, IssueStatus, IssueType, PaginatedResponse } from '../../lib/types';

  const cacheKey = 'projectdesk.localIssues';
  const deletedCacheKey = 'projectdesk.deletedIssueIds';
  let { initialSearch = '' }: { initialSearch?: string } = $props();

  let search = $state(initialSearch);
  let lastAppliedInitialSearch = $state(initialSearch);
  let status = $state<IssueStatus | 'all'>('all');
  let type = $state<IssueType | 'all'>('all');
  let priorityFilter = $state<IssuePriority | 'all'>('all');
  let groupBy = $state<'none' | 'status' | 'priority' | 'project'>('none');
  let page = $state(1);
  let pageSize = $state(10);
  let sort = $state('updatedAt:desc');
  let sorting = $state<SortingState>([]);
  let localIssues = $state<Issue[]>([]);
  let deletedIssueIds = $state<string[]>([]);
  let selectedIssue = $state<Issue | null>(null);
  let title = $state('');
  let priority = $state<Issue['priority']>('medium');
  let statusForNewIssue = $state<IssueStatus>('open');
  let remoteResponse = $state<PaginatedResponse<Issue>>({
    data: seedIssues as Issue[],
    meta: {
      page: 1,
      pageSize: 10,
      total: seedIssues.length,
      pageCount: Math.ceil(seedIssues.length / 10),
    },
  });
  let isPending = $state(false);
  let queryError = $state<Error | null>(null);

  const queryClient = useQueryClient();

  $effect(() => {
    if (initialSearch !== lastAppliedInitialSearch) {
      search = initialSearch;
      lastAppliedInitialSearch = initialSearch;
      page = 1;
    }
  });

  async function fetchIssues() {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      sort,
    });

    if (search) params.set('search', search);
    if (status !== 'all') params.set('status', status);
    if (type !== 'all') params.set('type', type);
    if (priorityFilter !== 'all') params.set('priority', priorityFilter);

    const response = await fetch(`/api/issues.json?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Issues could not be loaded');
    }

    const data = (await response.json()) as PaginatedResponse<Issue>;
    queryClient.setQueryData(['issues', { search, status, type, priorityFilter, page, pageSize, sort }], data);
    return data;
  }

  $effect(() => {
    search;
    status;
    type;
    priorityFilter;
    pageSize;
    sort;
    page = 1;
  });

  $effect(() => {
    let cancelled = false;

    isPending = true;
    queryError = null;

    fetchIssues()
      .then((data) => {
        if (!cancelled) {
          remoteResponse = data;
          isPending = false;
        }
      })
      .catch((error: Error) => {
        if (!cancelled) {
          queryError = error;
          isPending = false;
        }
      });

    return () => {
      cancelled = true;
    };
  });

  const columns: ColumnDef<Issue>[] = [
    {
      accessorKey: 'title',
      header: 'Issue',
      cell: ({ row }) => row.original.title,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => labelForStatus(row.original.status),
    },
    {
      accessorKey: 'priority',
      header: 'Priority',
      cell: ({ row }) => row.original.priority,
    },
    {
      accessorKey: 'assignee',
      header: 'Assignee',
      cell: ({ row }) => row.original.assignee,
    },
    {
      accessorKey: 'dueDate',
      header: 'Due date',
      cell: ({ row }) => row.original.dueDate ?? 'Open',
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => row.original.id,
      enableSorting: false,
    },
  ];

  let remoteIssues = $derived(remoteResponse.data.filter((issue) => !deletedIssueIds.includes(issue.id)));
  let matchingLocalIssues = $derived(localIssues.filter(issueMatchesCurrentFilters));
  let visibleIssues = $derived(page === 1 ? [...matchingLocalIssues, ...remoteIssues] : remoteIssues);
  let groupedRows = $derived(groupIssues(visibleIssues));
  let table = $derived(
    createTable({
      data: visibleIssues,
      columns,
      state: { sorting, columnPinning: { left: [], right: [] } },
      onSortingChange: updateSorting,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      renderFallbackValue: null,
    }),
  );

  $effect(() => {
    const cached = window.localStorage.getItem(cacheKey);
    if (cached) {
      localIssues = JSON.parse(cached);
    }

    const deleted = window.localStorage.getItem(deletedCacheKey);
    if (deleted) {
      deletedIssueIds = JSON.parse(deleted);
    }
  });

  function updateSorting(updater: SortingState | ((old: SortingState) => SortingState)) {
    sorting = typeof updater === 'function' ? updater(sorting) : updater;
  }

  function setSort(columnId: string) {
    const current = sorting[0];
    const nextDesc = current?.id === columnId ? !current.desc : false;
    sorting = [{ id: columnId, desc: nextDesc }];

    const sortColumn = columnId === 'dueDate' ? 'dueDate' : columnId === 'priority' ? 'priority' : columnId === 'title' ? 'title' : 'updatedAt';
    sort = `${sortColumn}:${nextDesc ? 'desc' : 'asc'}`;
  }

  function persist(nextIssues: Issue[]) {
    localIssues = nextIssues;
    window.localStorage.setItem(cacheKey, JSON.stringify(nextIssues));
    queryClient.invalidateQueries({ queryKey: ['issues'] });
  }

  function persistDeleted(nextIssueIds: string[]) {
    deletedIssueIds = nextIssueIds;
    window.localStorage.setItem(deletedCacheKey, JSON.stringify(nextIssueIds));
    queryClient.invalidateQueries({ queryKey: ['issues'] });
  }

  function addIssue() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const issue: Issue = {
      id: `local_${crypto.randomUUID()}`,
      projectId: 'project_local',
      customerId: 'customer_local',
      type: 'task',
      title: trimmedTitle,
      description: 'Added locally by the demo user. This does not touch the JSON seed data.',
      status: statusForNewIssue,
      priority,
      assignee: 'Demo User',
      labels: ['local-cache'],
      updatedAt: new Date().toISOString(),
      dueDate: null,
    };

    persist([issue, ...localIssues]);
    page = 1;
    title = '';
    priority = 'medium';
    statusForNewIssue = 'open';
  }

  function resetCache() {
    persist([]);
    persistDeleted([]);
    window.localStorage.removeItem(cacheKey);
    window.localStorage.removeItem(deletedCacheKey);
    selectedIssue = null;
  }

  function deleteIssue(issue: Issue) {
    if (issue.id.startsWith('local_')) {
      persist(localIssues.filter((localIssue) => localIssue.id !== issue.id));
    } else if (!deletedIssueIds.includes(issue.id)) {
      persistDeleted([...deletedIssueIds, issue.id]);
    }

    if (selectedIssue?.id === issue.id) {
      selectedIssue = null;
    }
  }

  function issueMatchesCurrentFilters(issue: Issue) {
    const normalizedSearch = search.trim().toLowerCase();
    const haystack = [issue.title, issue.description, issue.assignee, issue.labels.join(' ')].join(' ').toLowerCase();

    return (
      (!normalizedSearch || haystack.includes(normalizedSearch)) &&
      (status === 'all' || issue.status === status) &&
      (type === 'all' || issue.type === type) &&
      (priorityFilter === 'all' || issue.priority === priorityFilter)
    );
  }

  function groupIssues(rows: Issue[]) {
    if (groupBy === 'none') {
      return [{ label: 'All issues', rows }];
    }

    const groups = new Map<string, Issue[]>();
    for (const row of rows) {
      const key = groupBy === 'project' ? row.projectId : row[groupBy];
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }

    return Array.from(groups, ([label, groupRows]) => ({ label: labelForGroup(label), rows: groupRows }));
  }

  function labelForGroup(value: string) {
    return value.replace('_', ' ');
  }

  function goToPage(nextPage: number) {
    page = Math.min(Math.max(nextPage, 1), remoteResponse.meta.pageCount);
  }

  function labelForStatus(value: IssueStatus) {
    return value.replace('_', ' ');
  }

  function statusClass(value: IssueStatus) {
    return {
      open: 'bg-blue-100 text-blue-700',
      in_progress: 'bg-violet-100 text-violet-700',
      review: 'bg-amber-100 text-amber-700',
      done: 'bg-emerald-100 text-emerald-700',
      blocked: 'bg-rose-100 text-rose-700',
    }[value];
  }

  function priorityClass(value: Issue['priority']) {
    return {
      low: 'bg-slate-100 text-slate-700',
      medium: 'bg-sky-100 text-sky-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-rose-100 text-rose-700',
    }[value];
  }
</script>

<article class="admin-card overflow-hidden md:col-span-3">
  <div class="border-b border-app-border p-6">
    <div class="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
      <div>
        <h2 class="text-xl font-bold text-slate-950">Issues</h2>
        <p class="mt-1 text-sm font-medium text-app-muted">
          TanStack Query loads the API. TanStack Table renders the Svelte table.
        </p>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 xl:w-[980px] xl:grid-cols-[minmax(220px,1fr)_140px_140px_140px_150px_auto]">
        <label class="flex h-11 items-center gap-2 rounded-lg bg-slate-100 px-3 text-sm font-medium text-slate-500">
          <Search size={18} />
          <input
            class="min-w-0 flex-1 bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
            bind:value={search}
            placeholder="Search issues"
            type="search"
          />
        </label>

        <select bind:value={status} class="h-11 rounded-lg border border-app-border bg-app-panel px-3 text-sm font-semibold text-slate-700">
          <option value="all">All status</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="review">Review</option>
          <option value="done">Done</option>
          <option value="blocked">Blocked</option>
        </select>

        <select bind:value={type} class="h-11 rounded-lg border border-app-border bg-app-panel px-3 text-sm font-semibold text-slate-700">
          <option value="all">All types</option>
          <option value="bug">Bug</option>
          <option value="feature">Feature</option>
          <option value="task">Task</option>
          <option value="change-request">Change request</option>
        </select>

        <select bind:value={priorityFilter} class="h-11 rounded-lg border border-app-border bg-app-panel px-3 text-sm font-semibold text-slate-700">
          <option value="all">All priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <select bind:value={groupBy} class="h-11 rounded-lg border border-app-border bg-app-panel px-3 text-sm font-semibold text-slate-700">
          <option value="none">No groups</option>
          <option value="status">Group status</option>
          <option value="priority">Group priority</option>
          <option value="project">Group project</option>
        </select>

        <button class="flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 text-sm font-bold text-slate-700 hover:bg-slate-200" onclick={resetCache} type="button">
          <RotateCcw size={18} />
          Reset
        </button>
      </div>
    </div>

    <form class="mt-5 grid gap-3 rounded-lg border border-dashed border-sky-300 bg-sky-50 p-4 md:grid-cols-[minmax(240px,1fr)_140px_150px_auto]" onsubmit={(event) => { event.preventDefault(); addIssue(); }}>
      <input
        class="h-11 rounded-lg border border-sky-200 bg-white px-3 text-sm font-medium text-slate-900 placeholder:text-slate-400"
        bind:value={title}
        placeholder="Add local issue title"
        type="text"
      />
      <select bind:value={priority} class="h-11 rounded-lg border border-sky-200 bg-white px-3 text-sm font-semibold text-slate-700">
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="urgent">Urgent</option>
      </select>
      <select bind:value={statusForNewIssue} class="h-11 rounded-lg border border-sky-200 bg-white px-3 text-sm font-semibold text-slate-700">
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="review">Review</option>
        <option value="blocked">Blocked</option>
      </select>
      <button class="flex h-11 items-center justify-center gap-2 rounded-lg bg-app-primary px-4 text-sm font-bold text-white shadow-lg shadow-blue-900/15" type="submit">
        <Plus size={18} />
        Add issue
      </button>
    </form>
  </div>

  <div class="overflow-x-auto">
    {#if isPending}
      <div class="p-8 text-sm font-semibold text-app-muted">Loading issues...</div>
    {:else if queryError}
      <div class="p-8 text-sm font-semibold text-rose-700">Issues could not be loaded.</div>
    {:else}
      <table class="w-full min-w-[860px] border-collapse text-left">
        <thead>
          {#each table.getHeaderGroups() as headerGroup}
            <tr class="border-b border-app-border">
              {#each headerGroup.headers as header}
                <th class="px-6 py-4 text-xs font-bold uppercase tracking-wide text-app-muted">
                  <button
                    class="inline-flex items-center gap-2 rounded-md text-left hover:text-app-primary"
                    onclick={() => setSort(header.column.id)}
                    type="button"
                  >
                    {header.column.columnDef.header}
                    <ArrowDownUp size={14} />
                  </button>
                </th>
              {/each}
            </tr>
          {/each}
        </thead>
        <tbody>
          {#if table.getRowModel().rows.length === 0}
            <tr>
              <td class="px-6 py-10 text-center text-sm font-semibold text-app-muted" colspan={6}>No issues match the current filters.</td>
            </tr>
          {:else}
            {#each groupedRows as group}
              {#if groupBy !== 'none'}
                <tr class="bg-slate-50">
                  <td class="px-6 py-3 text-xs font-bold uppercase tracking-wide text-slate-500" colspan={6}>
                    {group.label} · {group.rows.length}
                  </td>
                </tr>
              {/if}

              {#each table.getRowModel().rows.filter((row) => group.rows.some((issue) => issue.id === row.original.id)) as row}
                <tr class="border-b border-dashed border-app-border last:border-b-0 hover:bg-slate-50">
                  {#each row.getVisibleCells() as cell}
                    <td class="px-6 py-5 align-middle text-sm">
                      {#if cell.column.id === 'status'}
                        <span class={clsx('rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(row.original.status))}>
                          {labelForStatus(row.original.status)}
                        </span>
                      {:else if cell.column.id === 'priority'}
                        <span class={clsx('rounded-md px-2.5 py-1 text-xs font-bold capitalize', priorityClass(row.original.priority))}>
                          {row.original.priority}
                        </span>
                      {:else if cell.column.id === 'actions'}
                        <div class="flex items-center gap-2">
                          <button
                            class="grid size-9 place-items-center rounded-lg bg-app-primary-soft text-app-primary hover:bg-blue-100"
                            onclick={() => (selectedIssue = row.original)}
                            type="button"
                            aria-label={`View ${row.original.title}`}
                            title="View details"
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            class="grid size-9 place-items-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                            onclick={() => deleteIssue(row.original)}
                            type="button"
                            aria-label={`Delete ${row.original.title}`}
                            title="Delete issue"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      {:else if cell.column.id === 'title'}
                        <div>
                          <p class="font-bold text-slate-950">
                            {row.original.title}
                          </p>
                          <div class="mt-2 flex flex-wrap gap-1.5">
                            {#each row.original.labels as label}
                              <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{label}</span>
                            {/each}
                          </div>
                        </div>
                      {:else}
                        <span class="font-semibold text-slate-600">
                          {cell.getValue()}
                        </span>
                      {/if}
                    </td>
                  {/each}
                </tr>
              {/each}
            {/each}
          {/if}
        </tbody>
      </table>
    {/if}
  </div>

  <div class="flex flex-col gap-4 border-t border-app-border px-6 py-4 text-sm font-semibold text-app-muted xl:flex-row xl:items-center xl:justify-between">
    <span>
      Page {remoteResponse.meta.page} of {remoteResponse.meta.pageCount} · {remoteResponse.meta.total} remote issues · {localIssues.length} local additions
      {#if deletedIssueIds.length > 0}
        · {deletedIssueIds.length} hidden
      {/if}
    </span>
    <div class="flex flex-wrap items-center gap-3">
      <select bind:value={pageSize} class="h-10 rounded-lg border border-app-border bg-app-panel px-3 text-sm font-semibold text-slate-700">
        <option value={5}>5 rows</option>
        <option value={10}>10 rows</option>
        <option value={20}>20 rows</option>
        <option value={50}>50 rows</option>
      </select>
      <button
        class="flex h-10 items-center gap-2 rounded-lg bg-slate-100 px-3 text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
        disabled={page <= 1}
        onclick={() => goToPage(page - 1)}
        type="button"
      >
        <ChevronLeft size={17} />
        Previous
      </button>
      <button
        class="flex h-10 items-center gap-2 rounded-lg bg-slate-100 px-3 text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
        disabled={page >= remoteResponse.meta.pageCount}
        onclick={() => goToPage(page + 1)}
        type="button"
      >
        Next
        <ChevronRight size={17} />
      </button>
    </div>
  </div>

  {#if selectedIssue}
    <div class="fixed inset-0 z-40 bg-slate-950/30 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Issue details">
      <div class="ms-auto flex h-full max-w-xl flex-col rounded-lg border border-app-border bg-app-panel shadow-2xl shadow-slate-950/20">
        <div class="flex items-start justify-between gap-4 border-b border-app-border p-6">
          <div>
            <p class="text-xs font-bold uppercase tracking-wide text-app-muted">{selectedIssue.id}</p>
            <h3 class="mt-2 text-xl font-bold text-slate-950">{selectedIssue.title}</h3>
          </div>
          <button
            class="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
            onclick={() => (selectedIssue = null)}
            type="button"
            aria-label="Close issue details"
          >
            <X size={20} />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-6">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Status</p>
              <span class={clsx('mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-bold capitalize', statusClass(selectedIssue.status))}>
                {labelForStatus(selectedIssue.status)}
              </span>
            </div>
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Priority</p>
              <span class={clsx('mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-bold capitalize', priorityClass(selectedIssue.priority))}>
                {selectedIssue.priority}
              </span>
            </div>
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Assignee</p>
              <p class="mt-2 text-sm font-semibold text-slate-800">{selectedIssue.assignee}</p>
            </div>
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Due date</p>
              <p class="mt-2 text-sm font-semibold text-slate-800">{selectedIssue.dueDate ?? 'Open'}</p>
            </div>
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Project</p>
              <p class="mt-2 text-sm font-semibold text-slate-800">{selectedIssue.projectId}</p>
            </div>
            <div>
              <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Customer</p>
              <p class="mt-2 text-sm font-semibold text-slate-800">{selectedIssue.customerId}</p>
            </div>
          </div>

          <div class="mt-6">
            <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Description</p>
            <p class="mt-2 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">{selectedIssue.description}</p>
          </div>

          <div class="mt-6">
            <p class="text-xs font-bold uppercase tracking-wide text-app-muted">Labels</p>
            <div class="mt-2 flex flex-wrap gap-2">
              {#each selectedIssue.labels as label}
                <span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{label}</span>
              {/each}
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between gap-3 border-t border-app-border p-6">
          <button
            class="rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
            onclick={() => (selectedIssue = null)}
            type="button"
          >
            Close
          </button>
          <button
            class="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
            onclick={() => deleteIssue(selectedIssue)}
            type="button"
          >
            <Trash2 size={17} />
            Delete issue
          </button>
        </div>
      </div>
    </div>
  {/if}
</article>
