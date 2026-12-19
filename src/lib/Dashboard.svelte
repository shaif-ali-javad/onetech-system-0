<script lang="ts">
	import { onMount } from 'svelte';
	import { sb, type Task, type User } from '#lib/supabase';
	import { fetchUsers } from '#lib/api/users';
	import { fetchTasks } from '#lib/api/tasks';
	import { sendDeviceNotification } from '#lib/utils/notify';
	import Navbar from '#lib/components/Navbar.svelte';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import TaskCard from '#lib/components/TaskCard.svelte';

	let { user, onLogout }: { user: User; onLogout: () => void } = $props();

	let filter = $state<'all' | 'pending' | 'done'>('all');
	let users = $state<User[]>([]);
	let tasks = $state<Task[]>([]);
	let toast = $state<string | null>(null);

	let canManageTasks = $derived(user.role === 'admin' || user.role === 'manager');
	let filteredTasks = $derived(filter === 'all' ? tasks : tasks.filter((t) => t.status === filter));
	let pendingCount = $derived(tasks.filter((t) => t.status === 'pending').length);
	let doneCount = $derived(tasks.filter((t) => t.status === 'done').length);

	function showToast(message: string) {
		toast = message;
		setTimeout(() => {
			if (toast === message) toast = null;
		}, 5000);
	}

	async function refreshData() {
		[tasks, users] = await Promise.all([fetchTasks(), fetchUsers()]);
	}

	onMount(() => {
		refreshData();

		const channel = sb
			.channel('tasks-realtime')
			.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tasks' }, (payload) => {
				const newTask = payload.new as Task;
				const isMine = newTask.assigned_to === user.id;
				const msg = isMine ? `Assigned to you: ${newTask.title}` : `New task: ${newTask.title}`;
				showToast(msg);
				sendDeviceNotification('OneTech — New Task', msg);
				refreshData();
			})
			.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tasks' }, (payload) => {
				const updated = payload.new as Task;
				if (updated.status === 'done') {
					const msg = `Completed: ${updated.title}`;
					showToast(msg);
					sendDeviceNotification('OneTech — Task Completed', msg);
				} else if (updated.assigned_to === user.id) {
					const msg = `Task assigned to you: ${updated.title}`;
					showToast(msg);
					sendDeviceNotification('OneTech — Task Assigned', msg);
				}
				refreshData();
			})
			.on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'tasks' }, () => {
				refreshData();
			})
			.subscribe();

		return () => {
			sb.removeChannel(channel);
		};
	});
</script>

<div class="min-h-dvh bg-slate-100 text-slate-800 pb-12">
	<Navbar {user} {onLogout} />

	{#if toast}
		<div class="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex justify-between items-center gap-3 text-sm">
			<span>{toast}</span>
			<button type="button" onclick={() => (toast = null)} class="text-slate-400 hover:text-white font-bold cursor-pointer">×</button>
		</div>
	{/if}

	<main class="max-w-3xl mx-auto px-4 mt-5 flex flex-col gap-5">
		{#if canManageTasks}
			<TaskForm {users} onRefresh={refreshData} />
		{/if}

		<section>
			<div class="flex flex-col gap-3 mb-4">
				<h2 class="font-bold text-lg text-slate-900">All Team Tasks</h2>
				<div class="grid grid-cols-3 bg-slate-200 p-1 rounded-xl gap-1">
					<button type="button" onclick={() => (filter = 'all')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {filter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}">
						All ({tasks.length})
					</button>
					<button type="button" onclick={() => (filter = 'pending')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {filter === 'pending' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}">
						Pending ({pendingCount})
					</button>
					<button type="button" onclick={() => (filter = 'done')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {filter === 'done' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}">
						Completed ({doneCount})
					</button>
				</div>
			</div>

			{#if filteredTasks.length === 0}
				<div class="text-center py-10 px-4 bg-white border border-dashed border-slate-300 rounded-xl text-slate-500 text-sm">
					No tasks in this view.
				</div>
			{:else}
				<div class="flex flex-col gap-3">
					{#each filteredTasks as task (task.id)}
						<TaskCard {task} currentUser={user} {users} onRefresh={refreshData} />
					{/each}
				</div>
			{/if}
		</section>
	</main>
</div>
