import { sb, type Subtask, type Task } from '#lib/supabase';

export async function fetchTasks(): Promise<Task[]> {
	const { data } = await sb
		.from('tasks')
		.select('*')
		.order('created_at', { ascending: false });
	return data ?? [];
}

export async function createTask(
	title: string,
	description: string,
	dueAt: string,
	assignedTo: string
): Promise<void> {
	await sb.from('tasks').insert({
		title: title.trim(),
		description: description.trim(),
		due_at: dueAt,
		assigned_to: assignedTo || null,
		status: 'pending',
		subtasks: []
	});
}

export async function claimTask(taskId: string, userId: string): Promise<void> {
	await sb
		.from('tasks')
		.update({ assigned_to: userId })
		.eq('id', taskId)
		.is('assigned_to', null);
}

export async function reassignTask(taskId: string, newAssigneeId: string): Promise<void> {
	await sb
		.from('tasks')
		.update({ assigned_to: newAssigneeId || null })
		.eq('id', taskId);
}

export async function completeTask(taskId: string): Promise<void> {
	await sb
		.from('tasks')
		.update({
			status: 'done',
			completed_at: new Date().toISOString()
		})
		.eq('id', taskId)
		.not('assigned_to', 'is', null);
}

export async function updateSubtasks(taskId: string, subtasks: Subtask[]): Promise<void> {
	await sb.from('tasks').update({ subtasks }).eq('id', taskId);
}

export async function deleteTask(taskId: string): Promise<void> {
	await sb.from('tasks').delete().eq('id', taskId);
}
