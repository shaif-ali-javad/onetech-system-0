<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let filter = $state<'all' | 'pending' | 'done'>('all');

	let filteredTasks = $derived(
		filter === 'all' ? data.tasks : data.tasks.filter((t) => t.status === filter)
	);

	let pendingCount = $derived(data.tasks.filter((t) => t.status === 'pending').length);
	let doneCount = $derived(data.tasks.filter((t) => t.status === 'done').length);

	function getUserEmail(userId: string): string {
		return data.users.find((u) => u.id === userId)?.email ?? userId;
	}

	function formatTiming(iso?: string): string {
		if (!iso) return '';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return iso;
		return d.toLocaleString([], {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function isOverdue(task: { due_at?: string; status: string }): boolean {
		if (!task.due_at || task.status === 'done') return false;
		return new Date(task.due_at).getTime() < Date.now();
	}
</script>

<div class="layout">
	<header class="topbar">
		<div class="topbar-inner">
			<div class="logo">OneTech <span>Workspace</span></div>
			<div class="user-controls">
				<span class="email">{data.user.email}</span>
				<span class="role-badge {data.user.role}">{data.user.role}</span>
				<form method="POST" action="/logout">
					<button type="submit" class="btn-logout">Log out</button>
				</form>
			</div>
		</div>
	</header>

	<main class="container">
		{#if data.user.role === 'admin'}
			<div class="admin-grid">
				<section class="card">
					<h2>Add Team / Admin Account</h2>

					{#if form?.userError}
						<div class="alert error">{form.userError}</div>
					{/if}
					{#if form?.userCreated}
						<div class="alert success">Account created successfully.</div>
					{/if}

					<form method="POST" action="?/createUser" use:enhance class="stack-form">
						<input name="email" type="email" placeholder="User email" required />
						<input name="password" type="password" placeholder="Password" required />

						<div class="role-selector">
							<label class="role-option">
								<input type="radio" name="role" value="employee" checked />
								<span>Employee</span>
							</label>
							<label class="role-option">
								<input type="radio" name="role" value="admin" />
								<span>Admin</span>
							</label>
						</div>

						<button type="submit" class="btn-primary">Create Account</button>
					</form>

					<div class="account-directory">
						<h3>Accounts ({data.users.length})</h3>
						<ul class="user-list">
							{#each data.users as account (account.id)}
								<li>
									<div class="user-item-info">
										<span class="user-email">{account.email}</span>
										<span class="role-badge {account.role}">{account.role}</span>
									</div>

									{#if account.id !== data.user.id}
										<form method="POST" action="?/deleteUser" use:enhance>
											<input type="hidden" name="userId" value={account.id} />
											<button type="submit" class="btn-delete-sm">Delete</button>
										</form>
									{/if}
								</li>
							{/each}
						</ul>
					</div>
				</section>

				<section class="card">
					<h2>Assign New Task</h2>
					<form method="POST" action="?/createTask" use:enhance class="stack-form">
						<input name="title" placeholder="Task title (e.g. Check inventory)" required />

						<textarea
							name="description"
							rows="3"
							placeholder="Task description / instructions (optional)"
						></textarea>

						<div class="field-group">
							<label for="dueAt">Due Date & Time (optional)</label>
							<input id="dueAt" name="dueAt" type="datetime-local" />
						</div>

						<div class="field-group">
							<label for="employeeId">Assign To</label>
							<select id="employeeId" name="employeeId" required>
								{#each data.users as account (account.id)}
									<option value={account.id}>
										{account.email} ({account.role})
									</option>
								{/each}
							</select>
						</div>

						<button type="submit" class="btn-primary">Assign Task</button>
					</form>
				</section>
			</div>
		{/if}

		<section class="tasks-section">
			<div class="section-toolbar">
				<div class="section-header">
					<h2>{data.user.role === 'admin' ? 'All Team Tasks' : 'My Assigned Tasks'}</h2>
				</div>

				<div class="filter-tabs" role="tablist">
					<button
						type="button"
						class="tab"
						class:active={filter === 'all'}
						onclick={() => (filter = 'all')}
					>
						All ({data.tasks.length})
					</button>
					<button
						type="button"
						class="tab"
						class:active={filter === 'pending'}
						onclick={() => (filter = 'pending')}
					>
						Pending ({pendingCount})
					</button>
					<button
						type="button"
						class="tab"
						class:active={filter === 'done'}
						onclick={() => (filter = 'done')}
					>
						Completed ({doneCount})
					</button>
				</div>
			</div>

			{#if filteredTasks.length === 0}
				<div class="empty-state">No tasks in this view.</div>
			{:else}
				<div class="task-list">
					{#each filteredTasks as task (task.id)}
						<div class="card task-item" class:completed={task.status === 'done'}>
							<div class="task-details">
								<p class="task-title">{task.title}</p>

								{#if task.description}
									<p class="task-desc">{task.description}</p>
								{/if}

								<div class="task-meta">
									<span class="status-pill {task.status}">
										{task.status === 'done' ? 'Completed' : 'Pending'}
									</span>

									{#if task.due_at}
										<span class="timing-badge" class:overdue={isOverdue(task)}>
											Due: {formatTiming(task.due_at)}
										</span>
									{/if}

									{#if task.created_at}
										<span class="created-time">
											Added {formatTiming(task.created_at)}
										</span>
									{/if}

									{#if data.user.role === 'admin'}
										<span class="assignee">
											To: <strong>{getUserEmail(task.assigned_to)}</strong>
										</span>
									{/if}
								</div>
							</div>

							<div class="task-actions">
								{#if task.status !== 'done'}
									<form method="POST" action="?/completeTask" use:enhance>
										<input type="hidden" name="taskId" value={task.id} />
										<button type="submit" class="btn-complete">Mark Done</button>
									</form>
								{/if}

								{#if data.user.role === 'admin'}
									<form method="POST" action="?/deleteTask" use:enhance>
										<input type="hidden" name="taskId" value={task.id} />
										<button type="submit" class="btn-delete">Delete</button>
									</form>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, -apple-system, sans-serif;
		background: #f4f6f8;
		color: #1e293b;
	}

	.topbar {
		background: #ffffff;
		border-bottom: 1px solid #e2e8f0;
		padding: 0.875rem 1.25rem;
		position: sticky;
		top: 0;
		z-index: 10;
	}

	.topbar-inner {
		max-width: 960px;
		margin: 0 auto;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
	}

	.logo {
		font-weight: 700;
		font-size: 1.125rem;
		color: #0f172a;
	}

	.logo span {
		font-weight: 400;
		color: #64748b;
	}

	.user-controls {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.875rem;
	}

	.email {
		color: #475569;
	}

	.role-badge {
		text-transform: uppercase;
		font-size: 0.68rem;
		font-weight: 700;
		padding: 0.2rem 0.55rem;
		border-radius: 999px;
		letter-spacing: 0.04em;
	}

	.role-badge.admin {
		background: #ede9fe;
		color: #6d28d9;
	}

	.role-badge.employee {
		background: #e0f2fe;
		color: #0369a1;
	}

	.btn-logout {
		padding: 0.4rem 0.75rem;
		background: transparent;
		color: #64748b;
		border: 1px solid #cbd5e1;
		border-radius: 6px;
		font-size: 0.8rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.15s;
	}

	.btn-logout:hover {
		background: #f1f5f9;
		color: #0f172a;
		border-color: #94a3b8;
	}

	.container {
		max-width: 960px;
		margin: 2rem auto;
		padding: 0 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	.admin-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.25rem;
		align-items: start;
	}

	@media (max-width: 768px) {
		.admin-grid {
			grid-template-columns: 1fr;
		}
		.email {
			display: none;
		}
	}

	.card {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 10px;
		padding: 1.25rem;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
	}

	.card h2 {
		margin: 0 0 1rem;
		font-size: 1rem;
		color: #0f172a;
	}

	.stack-form {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.field-group {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.field-group label {
		font-size: 0.78rem;
		font-weight: 600;
		color: #475569;
	}

	.role-selector {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}

	.role-option {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.55rem 0.75rem;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		background: #f8fafc;
	}

	.role-option:has(input:checked) {
		border-color: #2563eb;
		background: #eff6ff;
		color: #1d4ed8;
	}

	input,
	select,
	textarea {
		padding: 0.625rem 0.75rem;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 0.9rem;
		font-family: inherit;
		background: #ffffff;
		color: #1e293b;
		outline: none;
		transition: border-color 0.15s;
	}

	textarea {
		resize: vertical;
	}

	input:focus,
	select:focus,
	textarea:focus {
		border-color: #2563eb;
		box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
	}

	.btn-primary {
		padding: 0.65rem 1.25rem;
		background: #2563eb;
		color: #ffffff;
		border: none;
		border-radius: 8px;
		font-weight: 600;
font-size: 0.9rem;
cursor: pointer;
transition: background 0.15s;
}
.btn-primary:hover {
background: #1d4ed8;
}
.alert {
padding: 0.625rem 0.75rem;
border-radius: 8px;
font-size: 0.85rem;
margin-bottom: 0.75rem;
}
.alert.error {
background: #fef2f2;
color: #b91c1c;
border: 1px solid #fecaca;
}
.alert.success {
background: #f0fdf4;
color: #15803d;
border: 1px solid #bbf7d0;
}
.account-directory {
margin-top: 1.25rem;
padding-top: 1rem;
border-top: 1px solid #f1f5f9;
}
.account-directory h3 {
margin: 0 0 0.625rem;
font-size: 0.825rem;
text-transform: uppercase;
letter-spacing: 0.04em;
color: #64748b;
}
.user-list {
list-style: none;
margin: 0;
padding: 0;
display: flex;
flex-direction: column;
gap: 0.5rem;
max-height: 180px;
overflow-y: auto;
}
.user-list li {
display: flex;
justify-content: space-between;
align-items: center;
gap: 0.5rem;
font-size: 0.875rem;
padding: 0.45rem 0.625rem;
background: #f8fafc;
border-radius: 6px;
}
.user-item-info {
display: flex;
align-items: center;
gap: 0.5rem;
min-width: 0;
}
.user-email {
overflow: hidden;
text-overflow: ellipsis;
white-space: nowrap;
}
.btn-delete-sm {
padding: 0.25rem 0.5rem;
background: transparent;
color: #dc2626;
border: 1px solid #fecaca;
border-radius: 5px;
font-size: 0.75rem;
font-weight: 500;
cursor: pointer;
transition: all 0.15s;
}
.btn-delete-sm:hover {
background: #fef2f2;
border-color: #f87171;
}
.section-toolbar {
display: flex;
justify-content: space-between;
align-items: center;
flex-wrap: wrap;
gap: 0.75rem;
margin-bottom: 1rem;
}
.section-header h2 {
margin: 0;
font-size: 1.125rem;
color: #0f172a;
}
.filter-tabs {
display: inline-flex;
background: #e2e8f0;
padding: 0.25rem;
border-radius: 8px;
gap: 0.25rem;
}
.tab {
padding: 0.4rem 0.75rem;
background: transparent;
border: none;
border-radius: 6px;
font-size: 0.825rem;
font-weight: 600;
color: #475569;
cursor: pointer;
transition: all 0.15s;
}
.tab:hover {
color: #0f172a;
}
.tab.active {
background: #ffffff;
color: #0f172a;
box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}
.task-list {
display: flex;
flex-direction: column;
gap: 0.75rem;
}
.task-item {
display: flex;
justify-content: space-between;
align-items: flex-start;
gap: 1rem;
transition: opacity 0.15s;
}
.task-item.completed {
opacity: 0.75;
background: #f8fafc;
}
.task-title {
margin: 0 0 0.35rem;
font-weight: 600;
font-size: 1rem;
color: #0f172a;
}
.task-item.completed .task-title {
text-decoration: line-through;
color: #64748b;
}
.task-desc {
margin: 0 0 0.65rem;
font-size: 0.875rem;
color: #475569;
line-height: 1.45;
white-space: pre-line;
}
.task-meta {
display: flex;
align-items: center;
flex-wrap: wrap;
gap: 0.65rem;
font-size: 0.78rem;
color: #64748b;
}
.status-pill {
font-weight: 600;
padding: 0.15rem 0.5rem;
border-radius: 6px;
font-size: 0.75rem;
}
.status-pill.pending {
background: #fef3c7;
color: #b45309;
}
.status-pill.done {
background: #dcfce7;
color: #15803d;
}
.timing-badge {
background: #f1f5f9;
color: #334155;
padding: 0.15rem 0.5rem;
border-radius: 6px;
font-weight: 500;
}
.timing-badge.overdue {
background: #fef2f2;
color: #dc2626;
font-weight: 600;
}
.task-actions {
display: flex;
align-items: center;
gap: 0.5rem;
flex-shrink: 0;
}
.btn-complete {
padding: 0.5rem 0.875rem;
background: #ffffff;
color: #15803d;
border: 1px solid #86efac;
border-radius: 8px;
font-size: 0.825rem;
font-weight: 600;
cursor: pointer;
white-space: nowrap;
transition: background 0.15s;
}
.btn-complete:hover {
background: #f0fdf4;
}
.btn-delete {
padding: 0.5rem 0.75rem;
background: #ffffff;
color: #dc2626;
border: 1px solid #fecaca;
border-radius: 8px;
font-size: 0.825rem;
font-weight: 600;
cursor: pointer;
white-space: nowrap;
transition: background 0.15s;
}
.btn-delete:hover {
background: #fef2f2;
border-color: #f87171;
}
.empty-state {
text-align: center;
padding: 2.5rem;
background: #ffffff;
border: 1px dashed #cbd5e1;
border-radius: 10px;
color: #64748b;
font-size: 0.9rem;
}
</style>