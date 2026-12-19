<script lang="ts">
	import type { Task, User } from '#lib/supabase';
	import { claimTask, reassignTask, completeTask, deleteTask } from '#lib/api/tasks';
	import { getUserEmail, formatDueTime, isTaskOverdue } from '#lib/utils/format';

	let {
		task,
		currentUser,
		users,
		onRefresh
	}: { task: Task; currentUser: User; users: User[]; onRefresh: () => Promise<void> } = $props();

	let canManage = $derived(currentUser.role === 'admin' || currentUser.role === 'manager');

	async function run(action: () => Promise<void>) {
		await action();
		await onRefresh();
	}
</script>

<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row justify-between items-stretch md:items-start gap-3 {task.status === 'done' ? 'opacity-75 bg-slate-50' : ''}">
	<div class="flex-1 min-w-0">
		<p class="font-semibold text-base {task.status === 'done' ? 'line-through text-slate-500' : 'text-slate-900'}">
			{task.title}
		</p>
		{#if task.description}
			<p class="text-sm text-slate-600 mt-1 whitespace-pre-line">{task.description}</p>
		{/if}

		<div class="flex flex-wrap items-center gap-1.5 mt-2.5 text-xs">
			<span class="font-semibold px-2 py-0.5 rounded-md {task.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
				{task.status === 'done' ? 'Completed' : 'Pending'}
			</span>
			<span class="px-2 py-0.5 rounded-md {task.assigned_to ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}">
				{task.assigned_to ? 'Assigned to:' : 'Status:'}
				<strong>{getUserEmail(users, task.assigned_to)}</strong>
			</span>
			{#if task.due_at}
				<span class="px-2 py-0.5 rounded-md {isTaskOverdue(task) ? 'bg-red-50 text-red-600 font-semibold' : 'bg-slate-100 text-slate-700 font-medium'}">
					Due: {formatDueTime(task.due_at)}
				</span>
			{/if}
		</div>

		{#if canManage && task.status !== 'done'}
			<div class="mt-3 flex items-center gap-2 max-w-xs">
				<label for="reassign-{task.id}" class="text-xs font-semibold text-slate-600 shrink-0">Reassign:</label>
				<select
					id="reassign-{task.id}"
					value={task.assigned_to ?? ''}
					onchange={(e) => run(() => reassignTask(task.id, e.currentTarget.value))}
					class="w-full min-h-9 px-2 text-xs border border-slate-300 rounded-lg bg-white"
				>
					<option value="">Unassigned (Open)</option>
					{#each users as u (u.id)}
						<option value={u.id}>{u.email} ({u.role})</option>
					{/each}
				</select>
			</div>
		{/if}
	</div>

	<div class="flex flex-wrap gap-2 shrink-0">
		{#if !task.assigned_to && task.status !== 'done'}
			<button type="button" onclick={() => run(() => claimTask(task.id, currentUser.id))} class="flex-1 md:flex-none min-h-10 px-3.5 text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg cursor-pointer">
				Take Task
			</button>
		{/if}
		{#if task.assigned_to && task.status !== 'done'}
			<button type="button" onclick={() => run(() => completeTask(task.id))} class="flex-1 md:flex-none min-h-10 px-3.5 text-sm font-semibold bg-white text-emerald-700 border border-emerald-300 rounded-lg cursor-pointer">
				Mark Done
			</button>
		{/if}
		{#if canManage}
			<button type="button" onclick={() => run(() => deleteTask(task.id))} class="flex-1 md:flex-none min-h-10 px-3 text-sm font-semibold bg-white text-red-600 border border-red-200 rounded-lg cursor-pointer">
				Delete
			</button>
		{/if}
	</div>
</div>
