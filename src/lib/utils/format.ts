import type { Task, User } from '#lib/supabase';

export function getUserEmail(users: User[], userId: string | null): string {
	if (!userId) return 'Unassigned';
	return users.find((u) => u.id === userId)?.email ?? 'Deleted User';
}

export function formatDueTime(iso?: string): string {
	if (!iso) return '';
	return new Date(iso).toLocaleString([], {
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	});
}

export function isTaskOverdue(task: Task): boolean {
	if (!task.due_at || task.status === 'done') return false;
	return new Date(task.due_at).getTime() < Date.now();
}
