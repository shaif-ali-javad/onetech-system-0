<script lang="ts">
	import { onMount } from 'svelte';
	import type { Task, User } from '#lib/supabase';
	import { fetchUsers, createUser, deleteUser } from '#lib/api/users';
	import { fetchTasks, createTask, claimTask, reassignTask, completeTask, deleteTask } from '#lib/api/tasks';
	import { getUserEmail, formatDueTime, isTaskOverdue } from '#lib/utils/format';

	let { user, onLogout }: { user: User; onLogout: () => void } = $props();

	let users = $state<User[]>([]);
	let tasks = $state<Task[]>([]);

	let newEmail = $state('');
	let newPassword = $state('');
	let newRole = $state<'employee' | 'manager' | 'admin'>('employee');
	let userMsg = $state<{ type: 'error' | 'success'; text: string } | null>(null);

	let taskTitle = $state('');
	let taskDesc = $state('');
	let taskDue = $state('');
	let taskAssignee = $state('');
	let filter = $state<'all' | 'pending' | 'done'>('all');

	let canManageTasks = $derived(user.role === 'admin' || user.role === 'manager');
	let filteredTasks = $derived(filter === 'all' ? tasks : tasks.filter((t) => t.status === filter));
	let pendingCount = $derived(tasks.filter((t) => t.status === 'pending').length);
	let doneCount = $derived(tasks.filter((t) => t.status === 'done').length);

	onMount(refreshData);

	async function refreshData() {
		const [loadedTasks, loadedUsers] = await Promise.all([
			fetchTasks(),
			fetchUsers()
		]);
		tasks = loadedTasks;
		users = loadedUsers;
	}

	async function handleCreateUser(e: SubmitEvent) {
		e.preventDefault();
		userMsg = null;
		const res = await createUser(newEmail, newPassword, newRole);
		if (!res.ok) {
			userMsg = { type: 'error', text: res.error! };
			return;
		}
		newEmail = '';
		newPassword = '';
		userMsg = { type: 'success', text: 'Account created.' };
		await refreshData();
	}

	async function handleDeleteUser(userId: string) {
		if (userId === user.id) return;
		await deleteUser(userId);
		await refreshData();
	}

	async function handleCreateTask(e: SubmitEvent) {
		e.preventDefault();
		if (!taskTitle.trim()) return;
		await createTask(taskTitle, taskDesc, taskDue, taskAssignee);
		taskTitle = '';
		taskDesc = '';
		taskDue = '';
		taskAssignee = '';
		await refreshData();
	}

	async function handleClaimTask(taskId: string) {
		await claimTask(taskId, user.id);
		await refreshData();
	}

	async function handleReassign(taskId: string, newAssigneeId: string) {
		await reassignTask(taskId, newAssigneeId);
		await refreshData();
	}

	async function handleCompleteTask(taskId: string) {
		await completeTask(taskId);
		await refreshData();
	}

	async function handleDeleteTask(taskId: string) {
		await deleteTask(taskId);
		await refreshData();
	}
</script>

<header class="topbar">
	<div class="topbar-inner">
		<div class="logo">OneTech <span>Workspace</span></div>
		<div class="user-controls">
			<span class="email">{user.email}</span>
			<span class="role-badge {user.role}">{user.role}</span>
			<button type="button" onclick={onLogout} class="btn-logout">Log out</button>
		</div>
	</div>
</header>

<main class="container">
	{#if canManageTasks}
		<div class="admin-grid" class:single-col={user.role === 'manager'}>
			{#if user.role === 'admin'}
				<section class="card">
					<h2>Add Team / Admin Account</h2>
					{#if userMsg}<div class="alert {userMsg.type}">{userMsg.text}</div>{/if}

					<form onsubmit={handleCreateUser} class="stack">
						<input
							type="email"
							bind:value={newEmail}
							autocapitalize="none"
							style="text-transform: lowercase;"
							placeholder="user@local.test"
							required
						/>
						<input type="password" bind:value={newPassword} placeholder="Password" required />
						<div class="role-selector">
							<label class="role-option">
								<input type="radio" bind:group={newRole} value="employee" />
								<span>Employee</span>
							</label>
							<label class="role-option">
								<input type="radio" bind:group={newRole} value="manager" />
								<span>Manager</span>
							</label>
							<label class="role-option">
								<input type="radio" bind:group={newRole} value="admin" />
								<span>Admin</span>
							</label>
						</div>
						<button type="submit" class="btn-primary">Create Account</button>
					</form>

					<ul class="user-list">
						{#each users as u (u.id)}
							<li>
								<span>{u.email} <strong class="role-badge {u.role}">{u.role}</strong></span>
								{#if u.id !== user.id}
									<button type="button" onclick={() => handleDeleteUser(u.id)} class="btn-delete-sm">
										Delete
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			<section class="card">
				<h2>Assign New Task</h2>
				<form onsubmit={handleCreateTask} class="stack">
					<input bind:value={taskTitle} placeholder="Task title" required />
					<textarea bind:value={taskDesc} rows="3" placeholder="Description (optional)"></textarea>
					<input bind:value={taskDue} type="datetime-local" />
					<select bind:value={taskAssignee}>
						<option value="">Unassigned (Open for anyone)</option>
						{#each users as u (u.id)}
							<option value={u.id}>{u.email} ({u.role})</option>
						{/each}
					</select>
					<button type="submit" class="btn-primary">Create Task</button>
				</form>
			</section>
		</div>
	{/if}

	<section>
		<div class="section-toolbar">
			<h2>All Team Tasks</h2>
			<div class="filter-tabs">
				<button type="button" class="tab" class:active={filter === 'all'} onclick={() => (filter = 'all')}>
					All ({tasks.length})
				</button>
				<button type="button" class="tab" class:active={filter === 'pending'} onclick={() => (filter = 'pending')}>
					Pending ({pendingCount})
				</button>
				<button type="button" class="tab" class:active={filter === 'done'} onclick={() => (filter = 'done')}>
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
						<div class="task-main">
							<p class="task-title">{task.title}</p>
							{#if task.description}<p class="task-desc">{task.description}</p>{/if}
							<div class="task-meta">
								<span class="status-pill {task.status}">
									{task.status === 'done' ? 'Completed' : 'Pending'}
								</span>
								<span class="assignee-pill" class:unassigned={!task.assigned_to}>
									{task.assigned_to ? 'Assigned to:' : 'Status:'}
									<strong>{getUserEmail(users, task.assigned_to)}</strong>
								</span>
								{#if task.due_at}
									<span class="timing-badge" class:overdue={isTaskOverdue(task)}>
										Due: {formatDueTime(task.due_at)}
									</span>
								{/if}
							</div>

							{#if canManageTasks && task.status !== 'done'}
								<div class="reassign-row">
									<label for="reassign-{task.id}">Reassign:</label>
									<select
										id="reassign-{task.id}"
										value={task.assigned_to ?? ''}
										onchange={(e) => handleReassign(task.id, e.currentTarget.value)}
									>
										<option value="">Unassigned (Open)</option>
										{#each users as u (u.id)}
											<option value={u.id}>{u.email} ({u.role})</option>
										{/each}
									</select>
								</div>
							{/if}
						</div>

						<div class="task-actions">
							{#if !task.assigned_to && task.status !== 'done'}
								<button type="button" onclick={() => handleClaimTask(task.id)} class="btn-claim">
									Take Task
								</button>
							{/if}
							{#if task.assigned_to && task.status !== 'done'}
								<button type="button" onclick={() => handleCompleteTask(task.id)} class="btn-complete">
									Mark Done
								</button>
							{/if}
							{#if canManageTasks}
								<button type="button" onclick={() => handleDeleteTask(task.id)} class="btn-delete">
									Delete
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</main>

<style>
	.topbar {
		background: #fff;
		border-bottom: 1px solid #e2e8f0;
		padding: 0.75rem 1rem;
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
		gap: 0.5rem;
	}
	.logo {
		font-weight: 700;
		font-size: 1.05rem;
	}
	.logo span {
		font-weight: 400;
		color: #64748b;
	}
	.user-controls {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}
	.role-badge {
		text-transform: uppercase;
		font-size: 0.68rem;
		font-weight: 700;
		padding: 0.25rem 0.55rem;
		border-radius: 999px;
	}
	.role-badge.admin {
		background: #ede9fe;
		color: #6d28d9;
	}
	.role-badge.manager {
		background: #fef3c7;
		color: #b45309;
	}
	.role-badge.employee {
		background: #e0f2fe;
		color: #0369a1;
	}
	.btn-logout {
		min-height: 36px;
		padding: 0.4rem 0.75rem;
		background: transparent;
		color: #64748b;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 0.825rem;
		cursor: pointer;
	}
	.container {
		max-width: 960px;
		margin: 1.25rem auto 3rem;
		padding: 0 1rem;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}
	.admin-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		align-items: start;
	}
	.admin-grid.single-col {
		grid-template-columns: 1fr;
	}
	.card {
		background: #fff;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.15rem;
	}
	.card h2 {
		margin: 0 0 1rem;
		font-size: 1.05rem;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.role-selector {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.45rem;
	}
	.role-option {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 44px;
		padding: 0.5rem 0.6rem;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		background: #f8fafc;
		font-size: 0.825rem;
		font-weight: 500;
cursor: pointer;
}
input:not([type='radio']),
select,
textarea {
width: 100%;
min-height: 44px;
padding: 0.65rem 0.75rem;
border: 1px solid #cbd5e1;
border-radius: 8px;
font-size: 16px;
font-family: inherit;
background: #fff;
}
textarea {
min-height: 80px;
}
.btn-primary {
width: 100%;
min-height: 46px;
padding: 0.7rem 1.25rem;
background: #2563eb;
color: #fff;
border: none;
border-radius: 8px;
font-size: 1rem;
font-weight: 600;
cursor: pointer;
}
.alert {
padding: 0.7rem 0.85rem;
border-radius: 8px;
font-size: 0.875rem;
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
.user-list {
list-style: none;
margin: 1rem 0 0;
padding: 1rem 0 0;
border-top: 1px solid #f1f5f9;
display: flex;
flex-direction: column;
gap: 0.5rem;
}
.user-list li {
display: flex;
justify-content: space-between;
align-items: center;
gap: 0.5rem;
font-size: 0.875rem;
padding: 0.5rem 0.65rem;
background: #f8fafc;
border-radius: 8px;
}
.btn-delete-sm {
min-height: 34px;
padding: 0.3rem 0.65rem;
background: transparent;
color: #dc2626;
border: 1px solid #fecaca;
border-radius: 6px;
font-size: 0.8rem;
cursor: pointer;
}
.section-toolbar {
display: flex;
justify-content: space-between;
align-items: center;
flex-wrap: wrap;
gap: 0.75rem;
margin-bottom: 1rem;
}
.section-toolbar h2 {
margin: 0;
font-size: 1.15rem;
}
.filter-tabs {
display: grid;
grid-template-columns: repeat(3, 1fr);
width: 100%;
background: #e2e8f0;
padding: 0.25rem;
border-radius: 10px;
gap: 0.25rem;
}
.tab {
min-height: 38px;
padding: 0.45rem 0.5rem;
background: transparent;
border: none;
border-radius: 8px;
font-size: 0.85rem;
font-weight: 600;
color: #475569;
cursor: pointer;
}
.tab.active {
background: #fff;
color: #0f172a;
}
.task-list {
display: flex;
flex-direction: column;
gap: 0.85rem;
}
.task-item {
display: flex;
justify-content: space-between;
align-items: flex-start;
gap: 1rem;
}
.task-main {
flex: 1;
min-width: 0;
}
.task-item.completed {
opacity: 0.75;
background: #f8fafc;
}
.task-title {
margin: 0 0 0.35rem;
font-weight: 600;
font-size: 1rem;
}
.task-item.completed .task-title {
text-decoration: line-through;
color: #64748b;
}
.task-desc {
margin: 0 0 0.65rem;
font-size: 0.9rem;
color: #475569;
white-space: pre-line;
}
.task-meta {
display: flex;
align-items: center;
flex-wrap: wrap;
gap: 0.5rem;
font-size: 0.8rem;
color: #64748b;
}
.status-pill {
font-weight: 600;
padding: 0.2rem 0.55rem;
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
.assignee-pill {
background: #eff6ff;
color: #1d4ed8;
padding: 0.2rem 0.55rem;
border-radius: 6px;
font-size: 0.75rem;
}
.assignee-pill.unassigned {
background: #f3e8ff;
color: #7e22ce;
}
.timing-badge {
background: #f1f5f9;
color: #334155;
padding: 0.2rem 0.55rem;
border-radius: 6px;
font-weight: 500;
}
.timing-badge.overdue {
background: #fef2f2;
color: #dc2626;
font-weight: 600;
}
.reassign-row {
margin-top: 0.75rem;
display: flex;
align-items: center;
gap: 0.5rem;
max-width: 340px;
}
.reassign-row label {
font-size: 0.8rem;
font-weight: 600;
color: #475569;
white-space: nowrap;
}
.reassign-row select {
min-height: 36px;
padding: 0.35rem 0.6rem;
font-size: 0.85rem;
}
.task-actions {
display: flex;
gap: 0.5rem;
flex-shrink: 0;
}
.btn-claim,
.btn-complete,
.btn-delete {
min-height: 42px;
padding: 0.55rem 0.9rem;
border-radius: 8px;
font-size: 0.875rem;
font-weight: 600;
cursor: pointer;
}
.btn-claim {
background: #eff6ff;
color: #1d4ed8;
border: 1px solid #93c5fd;
}
.btn-complete {
background: #fff;
color: #15803d;
border: 1px solid #86efac;
}
.btn-delete {
background: #fff;
color: #dc2626;
border: 1px solid #fecaca;
}
.empty-state {
text-align: center;
padding: 2.5rem 1rem;
background: #fff;
border: 1px dashed #cbd5e1;
border-radius: 12px;
color: #64748b;
}
@media (max-width: 768px) {
.admin-grid {
grid-template-columns: 1fr;
}
.email {
display: none;
}
.reassign-row {
max-width: 100%;
}
.task-item {
flex-direction: column;
align-items: stretch;
}
.task-actions {
width: 100%;
display: flex;
flex-wrap: wrap;
margin-top: 0.25rem;
}
.task-actions button {
flex: 1;
}
}
</style>