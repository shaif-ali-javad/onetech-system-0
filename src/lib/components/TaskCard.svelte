<script lang="ts">
	import type { Subtask, Task, User } from '#lib/supabase';
	import { claimTask, reassignTask, completeTask, updateSubtasks, deleteTask } from '#lib/api/tasks';
	import { getUserEmail, formatDueTime, isTaskOverdue } from '#lib/utils/format';

	let {
		task,
		currentUser,
		users,
		onRefresh
	}: { task: Task; currentUser: User; users: User[]; onRefresh: () => Promise<void> } = $props();

	let newSubtaskTitle = $state('');
	let editingSubId = $state<string | null>(null);
	let editingSubTitle = $state('');

	let isAdmin = $derived(currentUser.role === 'admin');
	let canManage = $derived(currentUser.role === 'admin' || currentUser.role === 'manager');
	let isAssignee = $derived(!!task.assigned_to && task.assigned_to === currentUser.id);
	let canAddSubtask = $derived((isAssignee || isAdmin) && task.status !== 'done');
	let subtasks = $derived(task.subtasks ?? []);

	async function run(action: () => Promise<void>) {
		await action();
		await onRefresh();
	}

	async function handleAddSubtask(e: SubmitEvent) {
		e.preventDefault();
		if (!canAddSubtask || !newSubtaskTitle.trim()) return;

		const next: Subtask[] = [
			...subtasks,
			{
				id: crypto.randomUUID(),
				title: newSubtaskTitle.trim(),
				done: false,
				created_at: new Date().toISOString(),
				completed_at: null
			}
		];

		newSubtaskTitle = '';
		await run(() => updateSubtasks(task.id, next));
	}

	function startEditSubtask(sub: Subtask) {
		if (!isAdmin) return;
		editingSubId = sub.id;
		editingSubTitle = sub.title;
	}

	async function saveEditSubtask(subId: string) {
		if (!isAdmin || !editingSubTitle.trim()) return;
		const next = subtasks.map((s) =>
			s.id === subId ? { ...s, title: editingSubTitle.trim() } : s
		);
		editingSubId = null;
		editingSubTitle = '';
		await run(() => updateSubtasks(task.id, next));
	}

	async function toggleSubtask(subId: string) {
		if (!isAssignee && !isAdmin) return;
		const next = subtasks.map((s) =>
			s.id === subId
				? { ...s, done: !s.done, completed_at: !s.done ? new Date().toISOString() : null }
				: s
		);
		await run(() => updateSubtasks(task.id, next));
	}

	async function removeSubtask(subId: string) {
		if (!isAssignee && !isAdmin) return;
		const next = subtasks.filter((s) => s.id !== subId);
		await run(() => updateSubtasks(task.id, next));
	}
</script>

<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row justify-between items-stretch md:items-start gap-3 {task.status === 'done' ? 'opacity-80 bg-slate-50' : ''}">
	<div class="flex-1 min-w-0">
		<p class="font-semibold text-base {task.status === 'done' ? 'line-through text-slate-500' : 'text-slate-900'}">
			{task.title}
		</p>
		{#if task.description}
			<p class="text-sm text-slate-600 mt-1 whitespace-pre-line">{task.description}</p>
		{/if}

		<!-- Status, Assignee & Timing Badges -->
		<div class="flex flex-wrap items-center gap-1.5 mt-2.5 text-xs">
			<span class="font-semibold px-2 py-0.5 rounded-md {task.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
				{task.status === 'done' ? 'Completed' : 'Pending'}
			</span>
			<span class="px-2 py-0.5 rounded-md {task.assigned_to ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}">
				{task.assigned_to ? 'Assigned to:' : 'Status:'}
				<strong>{getUserEmail(users, task.assigned_to)}</strong>
			</span>
			{#if task.created_at}
				<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
					Created: {formatDueTime(task.created_at)}
				</span>
			{/if}
			{#if task.due_at}
				<span class="px-2 py-0.5 rounded-md {isTaskOverdue(task) ? 'bg-red-50 text-red-600 font-semibold' : 'bg-slate-100 text-slate-700 font-medium'}">
					Due: {formatDueTime(task.due_at)}
				</span>
			{/if}
			{#if task.status === 'done' && task.completed_at}
				<span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-medium">
					Completed: {formatDueTime(task.completed_at)}
				</span>
			{/if}
		</div>

		<!-- Subtasks Section (Visible to Everyone) -->
		{#if subtasks.length > 0 || canAddSubtask}
			<div class="mt-3 pt-3 border-t border-slate-100 flex flex-col gap-2">
				{#if subtasks.length > 0}
					<p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
						Subtasks ({subtasks.filter((s) => s.done).length}/{subtasks.length})
					</p>
					<ul class="flex flex-col gap-1.5">
						{#each subtasks as sub (sub.id)}
							<li class="flex items-start justify-between gap-2 bg-slate-50 px-2.5 py-2 rounded-lg text-xs">
								{#if editingSubId === sub.id && isAdmin}
									<form
										onsubmit={(e) => {
											e.preventDefault();
											saveEditSubtask(sub.id);
										}}
										class="flex items-center gap-1.5 flex-1"
									>
										<input
											bind:value={editingSubTitle}
											class="flex-1 min-h-8 px-2 text-xs border border-blue-400 rounded-md bg-white"
											required
										/>
										<button
											type="submit"
											class="min-h-8 px-2.5 text-[11px] font-semibold bg-blue-600 text-white rounded-md cursor-pointer"
										>
											Save
										</button>
										<button
											type="button"
											onclick={() => (editingSubId = null)}
											class="min-h-8 px-2 text-[11px] text-slate-500 cursor-pointer"
										>
											Cancel
										</button>
									</form>
								{:else}
									<label class="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
										<input
											type="checkbox"
											checked={sub.done}
											disabled={!isAssignee && !isAdmin}
											onchange={() => toggleSubtask(sub.id)}
											class="mt-0.5 cursor-pointer"
										/>
										<div class="flex flex-col gap-0.5 min-w-0">
											<span class="font-medium {sub.done ? 'line-through text-slate-400' : 'text-slate-800'}">
												{sub.title}
											</span>
											<span class="text-[10px] text-slate-500">
												Created: {formatDueTime(sub.created_at)}
												{#if sub.done && sub.completed_at}
													• Completed: <strong class="text-emerald-700">{formatDueTime(sub.completed_at)}</strong>
												{/if}
											</span>
										</div>
									</label>

									<div class="flex items-center gap-1 shrink-0">
										{#if isAdmin}
											<button
												type="button"
												onclick={() => startEditSubtask(sub)}
												class="text-[11px] font-semibold text-blue-600 hover:underline px-1 cursor-pointer"
											>
												Edit
											</button>
										{/if}
										{#if (isAssignee && task.status !== 'done') || isAdmin}
											<button
												type="button"
												onclick={() => removeSubtask(sub.id)}
												class="text-slate-400 hover:text-red-600 font-bold px-1 cursor-pointer"
												aria-label="Remove subtask"
											>
												×
											</button>
										{/if}
									</div>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}

				{#if canAddSubtask}
					<form onsubmit={handleAddSubtask} class="flex gap-1.5 mt-1">
						<input
							bind:value={newSubtaskTitle}
							placeholder="Add a subtask step..."
							class="flex-1 min-h-9 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
						/>
						<button
							type="submit"
							class="min-h-9 px-3 text-xs font-semibold bg-slate-800 text-white rounded-lg cursor-pointer"
						>
							+ Add
						</button>
					</form>
				{/if}
			</div>
		{/if}

		<!-- Admin / Manager Reassign -->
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
