<script lang="ts">
	import { onMount } from 'svelte';
	import { createClient } from '@supabase/supabase-js';

	const SUPABASE_URL = 'https://supabase.co';
	const SUPABASE_ANON_KEY = 'sb_publishable_oDdxcq7CdO9Ww-L3nWZ1qw_e56C9bgp';

	const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

	interface User {
		id: string;
		email: string;
		role: 'admin' | 'employee';
	}

	interface Task {
		id: string;
		title: string;
		description?: string;
		due_at?: string;
		created_at?: string;
		assigned_to: string;
		status: 'pending' | 'done';
	}

	let user = $state<User | null>(null);
	let users = $state<User[]>([]);
	let tasks = $state<Task[]>([]);
	let loading = $state(true);

	let loginEmail = $state('');
	let loginPassword = $state('');
	let loginError = $state('');

	let newEmail = $state('');
	let newPassword = $state('');
	let newRole = $state<'employee' | 'admin'>('employee');
	let userMsg = $state<{ type: 'error' | 'success'; text: string } | null>(null);

	let taskTitle = $state('');
	let taskDesc = $state('');
	let taskDue = $state('');
	let taskAssignee = $state('');
	let filter = $state<'all' | 'pending' | 'done'>('all');

	let filteredTasks = $derived(filter === 'all' ? tasks : tasks.filter((t) => t.status === filter));
	let pendingCount = $derived(tasks.filter((t) => t.status === 'pending').length);
	let doneCount = $derived(tasks.filter((t) => t.status === 'done').length);

	const getEmail = (id: string) => users.find((u) => u.id === id)?.email ?? id;
	const fmt = (iso?: string) =>
		iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
	const overdue = (t: Task) => !!t.due_at && t.status !== 'done' && new Date(t.due_at).getTime() < Date.now();

	onMount(async () => {
		const savedId = localStorage.getItem('onetech_uid');
		if (savedId) {
			const { data } = await sb.from('users').select('id, email, role').eq('id', savedId).maybeSingle();
			if (data) {
				user = data;
				await refreshData();
			} else {
				localStorage.removeItem('onetech_uid');
			}
		}
		loading = false;
	});

	async function refreshData() {
		if (!user) return;
		const q = sb.from('tasks').select('*').order('created_at', { ascending: false });
		if (user.role !== 'admin') q.eq('assigned_to', user.id);

		const [taskRes, userRes] = await Promise.all([
			q,
			user.role === 'admin' ? sb.from('users').select('id, email, role') : Promise.resolve({ data: [] })
		]);

		tasks = taskRes.data ?? [];
		users = userRes.data ?? [];
		if (users.length > 0 && !taskAssignee) taskAssignee = users[0].id;
	}

	async function handleLogin(e: SubmitEvent) {
		e.preventDefault();
		loginError = '';
		const email = loginEmail.trim().toLowerCase();
		const { data, error } = await sb
			.from('users')
			.select('id, email, role')
			.ilike('email', email)
			.eq('password', loginPassword)
			.maybeSingle();

		if (error || !data) {
			loginError = 'Invalid email or password.';
			return;
		}
		user = data;
		localStorage.setItem('onetech_uid', data.id);
		loginPassword = '';
		await refreshData();
	}

	function handleLogout() {
		user = null;
		tasks = [];
		users = [];
		localStorage.removeItem('onetech_uid');
	}

	async function handleCreateUser(e: SubmitEvent) {
		e.preventDefault();
		userMsg = null;
		const email = newEmail.trim().toLowerCase();
		const { error } = await sb.from('users').insert({
			id: `u_${crypto.randomUUID().slice(0, 8)}`,
			email,
			password: newPassword,
			role: newRole
		});
		if (error) {
			userMsg = { type: 'error', text: 'Account already exists or could not be created.' };
			return;
		}
		newEmail = '';
		newPassword = '';
		userMsg = { type: 'success', text: 'Account created.' };
		await refreshData();
	}

	async function handleDeleteUser(userId: string) {
		if (!user || userId === user.id) return;
		await sb.from('users').delete().eq('id', userId);
		await refreshData();
	}

	async function handleCreateTask(e: SubmitEvent) {
		e.preventDefault();
		if (!taskTitle.trim() || !taskAssignee) return;
		await sb.from('tasks').insert({
			title: taskTitle.trim(),
			description: taskDesc.trim(),
			due_at: taskDue,
			assigned_to: taskAssignee,
			status: 'pending'
		});
		taskTitle = '';
		taskDesc = '';
		taskDue = '';
		await refreshData();
	}

	async function handleCompleteTask(taskId: string) {
		await sb.from('tasks').update({ status: 'done' }).eq('id', taskId);
		await refreshData();
	}

	async function handleDeleteTask(taskId: string) {
		await sb.from('tasks').delete().eq('id', taskId);
		await refreshData();
	}
</script>

{#if loading}
	<div class="auth-wrapper"><p>Loading OneTech...</p></div>
{:else if !user}
	<div class="auth-wrapper">
		<div class="auth-card">
			<div class="brand">
				<h1>OneTech</h1>
				<p>Work Management System</p>
			</div>

			{#if loginError}<div class="alert error">{loginError}</div>{/if}

			<form onsubmit={handleLogin} class="stack">
				<label>
					<span>Email</span>
					<input type="email" bind:value={loginEmail} autocapitalize="none" style="text-transform: lowercase;" placeholder="admin@local.test" required />
				</label>
				<label>
					<span>Password</span>
					<input type="password" bind:value={loginPassword} placeholder="••••••••" required />
				</label>
				<button type="submit" class="btn-primary">Log in</button>
			</form>
		</div>
	</div>
{:else}
	<header class="topbar">
		<div class="topbar-inner">
			<div class="logo">OneTech <span>Workspace</span></div>
			<div class="user-controls">
				<span class="email">{user.email}</span>
				<span class="role-badge {user.role}">{user.role}</span>
				<button type="button" onclick={handleLogout} class="btn-logout">Log out</button>
			</div>
		</div>
	</header>

	<main class="container">
		{#if user.role === 'admin'}
			<div class="admin-grid">
				<section class="card">
					<h2>Add Team / Admin Account</h2>
					{#if userMsg}<div class="alert {userMsg.type}">{userMsg.text}</div>{/if}

					<form onsubmit={handleCreateUser} class="stack">
						<input type="email" bind:value={newEmail} autocapitalize="none" style="text-transform: lowercase;" placeholder="user@local.test" required />
						<input type="password" bind:value={newPassword} placeholder="Password" required />
						<div class="role-selector">
							<label class="role-option"><input type="radio" bind:group={newRole} value="employee" /><span>Employee</span></label>
							<label class="role-option"><input type="radio" bind:group={newRole} value="admin" /><span>Admin</span></label>
						</div>
						<button type="submit" class="btn-primary">Create Account</button>
					</form>

					<ul class="user-list">
						{#each users as u (u.id)}
							<li>
								<span>{u.email} <strong class="role-badge {u.role}">{u.role}</strong></span>
								{#if u.id !== user.id}
									<button type="button" onclick={() => handleDeleteUser(u.id)} class="btn-delete-sm">Delete</button>
								{/if}
							</li>
						{/each}
					</ul>
				</section>

				<section class="card">
					<h2>Assign New Task</h2>
					<form onsubmit={handleCreateTask} class="stack">
						<input bind:value={taskTitle} placeholder="Task title" required />
						<textarea bind:value={taskDesc} rows="3" placeholder="Description (optional)"></textarea>
						<input bind:value={taskDue} type="datetime-local" />
						<select bind:value={taskAssignee} required>
							{#each users as u (u.id)}
								<option value={u.id}>{u.email} ({u.role})</option>
							{/each}
						</select>
						<button type="submit" class="btn-primary">Assign Task</button>
					</form>
				</section>
			</div>
		{/if}

		<section>
			<div class="section-toolbar">
				<h2>{user.role === 'admin' ? 'All Team Tasks' : 'My Assigned Tasks'}</h2>
				<div class="filter-tabs">
					<button type="button" class="tab" class:active={filter === 'all'} onclick={() => (filter = 'all')}>All ({tasks.length})</button>
					<button type="button" class="tab" class:active={filter === 'pending'} onclick={() => (filter = 'pending')}>Pending ({pendingCount})</button>
					<button type="button" class="tab" class:active={filter === 'done'} onclick={() => (filter = 'done')}>Completed ({doneCount})</button>
				</div>
			</div>

			{#if filteredTasks.length === 0}
				<div class="empty-state">No tasks in this view.</div>
			{:else}
				<div class="task-list">
					{#each filteredTasks as task (task.id)}
						<div class="card task-item" class:completed={task.status === 'done'}>
							<div>
								<p class="task-title">{task.title}</p>
								{#if task.description}<p class="task-desc">{task.description}</p>{/if}
								<div class="task-meta">
									<span class="status-pill {task.status}">{task.status === 'done' ? 'Completed' : 'Pending'}</span>
									{#if task.due_at}<span class="timing-badge" class:overdue={overdue(task)}>Due: {fmt(task.due_at)}</span>{/if}
									{#if user.role === 'admin'}<span>To: <strong>{getEmail(task.assigned_to)}</strong></span>{/if}
								</div>
							</div>
							<div class="task-actions">
								{#if task.status !== 'done'}
									<button type="button" onclick={() => handleCompleteTask(task.id)} class="btn-complete">Mark Done</button>
								{/if}
								{#if user.role === 'admin'}
									<button type="button" onclick={() => handleDeleteTask(task.id)} class="btn-delete">Delete</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</main>
{/if}

<style>
	:global(*) { box-sizing: border-box; }
	:global(body) { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f4f6f8; color: #1e293b; -webkit-tap-highlight-color: transparent; }
	.auth-wrapper { min-height: 100dvh; display: flex; align-items: center; justify-content: center; padding: 1rem; }
	.auth-card { background: #fff; width: 100%; max-width: 400px; padding: 1.75rem; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,.06); }
.brand { text-align: center; margin-bottom: 1.5rem; }
.brand h1 { margin: 0; font-size: 1.5rem; }
.brand p { margin: .25rem 0 0; font-size: .875rem; color: #64748b; }
.topbar { background: #fff; border-bottom: 1px solid #e2e8f0; padding: .75rem 1rem; position: sticky; top: 0; z-index: 10; }
.topbar-inner { max-width: 960px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
.logo { font-weight: 700; font-size: 1.05rem; }
.logo span { font-weight: 400; color: #64748b; }
.user-controls { display: flex; align-items: center; gap: .5rem; font-size: .85rem; }
.role-badge { text-transform: uppercase; font-size: .68rem; font-weight: 700; padding: .25rem .55rem; border-radius: 999px; }
.role-badge.admin { background: #ede9fe; color: #6d28d9; }
.role-badge.employee { background: #e0f2fe; color: #0369a1; }
.btn-logout { min-height: 36px; padding: .4rem .75rem; background: transparent; color: #64748b; border: 1px solid #cbd5e1; border-radius: 8px; font-size: .825rem; cursor: pointer; }
.container { max-width: 960px; margin: 1.25rem auto 3rem; padding: 0 1rem; display: flex; flex-direction: column; gap: 1.5rem; }
.admin-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.15rem; }
.card h2 { margin: 0 0 1rem; font-size: 1.05rem; }
.stack { display: flex; flex-direction: column; gap: .75rem; }
label { display: flex; flex-direction: column; gap: .35rem; font-size: .875rem; font-weight: 500; }
.role-selector { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
.role-option { flex-direction: row; align-items: center; min-height: 44px; padding: .55rem .75rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; cursor: pointer; }
input, select, textarea { width: 100%; min-height: 44px; padding: .65rem .75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 16px; font-family: inherit; background: #fff; }
textarea { min-height: 80px; }
.btn-primary { width: 100%; min-height: 46px; padding: .7rem 1.25rem; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; }
.alert { padding: .7rem .85rem; border-radius: 8px; font-size: .875rem; margin-bottom: .75rem; }
.alert.error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
.alert.success { background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; }
.user-list { list-style: none; margin: 1rem 0 0; padding: 1rem 0 0; border-top: 1px solid #f1f5f9; display: flex; flex-direction: column; gap: .5rem; }
.user-list li { display: flex; justify-content: space-between; align-items: center; gap: .5rem; font-size: .875rem; padding: .5rem .65rem; background: #f8fafc; border-radius: 8px; }
.btn-delete-sm { min-height: 34px; padding: .3rem .65rem; background: transparent; color: #dc2626; border: 1px solid #fecaca; border-radius: 6px; font-size: .8rem; cursor: pointer; }
.section-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .75rem; margin-bottom: 1rem; }
.section-toolbar h2 { margin: 0; font-size: 1.15rem; }
.filter-tabs { display: grid; grid-template-columns: repeat(3, 1fr); width: 100%; background: #e2e8f0; padding: .25rem; border-radius: 10px; gap: .25rem; }
.tab { min-height: 38px; padding: .45rem .5rem; background: transparent; border: none; border-radius: 8px; font-size: .85rem; font-weight: 600; color: #475569; cursor: pointer; }
.tab.active { background: #fff; color: #0f172a; }
.task-list { display: flex; flex-direction: column; gap: .85rem; }
.task-item { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
.task-item.completed { opacity: .75; background: #f8fafc; }
.task-title { margin: 0 0 .35rem; font-weight: 600; font-size: 1rem; }
.task-item.completed .task-title { text-decoration: line-through; color: #64748b; }
.task-desc { margin: 0 0 .65rem; font-size: .9rem; color: #475569; white-space: pre-line; }
.task-meta { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; font-size: .8rem; color: #64748b; }
.status-pill { font-weight: 600; padding: .2rem .55rem; border-radius: 6px; font-size: .75rem; }
.status-pill.pending { background: #fef3c7; color: #b45309; }
.status-pill.done { background: #dcfce7; color: #15803d; }
.timing-badge { background: #f1f5f9; color: #334155; padding: .2rem .55rem; border-radius: 6px; font-weight: 500; }
.timing-badge.overdue { background: #fef2f2; color: #dc2626; font-weight: 600; }
.task-actions { display: flex; gap: .5rem; flex-shrink: 0; }
.btn-complete, .btn-delete { min-height: 42px; padding: .55rem .9rem; border-radius: 8px; font-size: .875rem; font-weight: 600; cursor: pointer; }
.btn-complete { background: #fff; color: #15803d; border: 1px solid #86efac; }
.btn-delete { background: #fff; color: #dc2626; border: 1px solid #fecaca; }
.empty-state { text-align: center; padding: 2.5rem 1rem; background: #fff; border: 1px dashed #cbd5e1; border-radius: 12px; color: #64748b; }
@media (max-width: 768px) {
.admin-grid { grid-template-columns: 1fr; }
.email { display: none; }
.task-item { flex-direction: column; align-items: stretch; }
.task-actions { width: 100%; display: grid; grid-template-columns: 1fr auto; margin-top: .25rem; }
.task-actions button { width: 100%; }
}
</style>