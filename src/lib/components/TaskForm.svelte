<script lang="ts">
	import type { User } from '#lib/supabase';
	import { createTask } from '#lib/api/tasks';

	let { users, onRefresh }: { users: User[]; onRefresh: () => Promise<void> } = $props();

	let title = $state('');
	let description = $state('');
	let dueAt = $state('');
	let assignee = $state('');

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!title.trim()) return;
		await createTask(title, description, dueAt, assignee);
		title = '';
		description = '';
		dueAt = '';
		assignee = '';
		await onRefresh();
	}
</script>

<section class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
	<h2 class="font-semibold text-base text-slate-900 mb-3">Assign New Task</h2>
	<form onsubmit={handleSubmit} class="flex flex-col gap-3">
		<input bind:value={title} placeholder="Task title" required class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
		<textarea bind:value={description} rows="2" placeholder="Description (optional)" class="w-full p-3 text-base border border-slate-300 rounded-lg"></textarea>
		<input bind:value={dueAt} type="datetime-local" class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg bg-white" />
		<select bind:value={assignee} class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg bg-white">
			<option value="">Unassigned (Open for anyone)</option>
			{#each users as u (u.id)}
				<option value={u.id}>{u.email} ({u.role})</option>
			{/each}
		</select>
		<button type="submit" class="w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg cursor-pointer">
			Create Task
		</button>
	</form>
</section>
