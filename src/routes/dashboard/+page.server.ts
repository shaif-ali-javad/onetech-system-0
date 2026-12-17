import { fail, redirect } from '@sveltejs/kit';
import { supabase } from '#lib/server/db';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(303, '/login');
	}

	const isAdmin = locals.user.role === 'admin';

	const taskQuery = supabase
		.from('tasks')
		.select('*')
		.order('created_at', { ascending: false });

	if (!isAdmin) {
		taskQuery.eq('assigned_to', locals.user.id);
	}

	const { data: tasks } = await taskQuery;

	let users = [];
	if (isAdmin) {
		const { data } = await supabase.from('users').select('id, email, role');
		users = data ?? [];
	}

	return {
		user: locals.user,
		tasks: tasks ?? [],
		users
	};
};

export const actions: Actions = {
	createUser: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}

		const data = await request.formData();
		const email = data.get('email')?.toString().trim().toLowerCase();
		const password = data.get('password')?.toString();
		const role = data.get('role')?.toString() as 'admin' | 'employee';

		if (!email || !password || (role !== 'admin' && role !== 'employee')) {
			return fail(400, { userError: 'All fields are required.' });
		}

		const { error } = await supabase.from('users').insert({
			id: `u_${crypto.randomUUID().slice(0, 8)}`,
			email,
			password,
			role
		});

		if (error) {
			return fail(400, { userError: 'Account already exists or could not be created.' });
		}

		return { userCreated: true };
	},

	deleteUser: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}

		const data = await request.formData();
		const userId = data.get('userId')?.toString();

		if (!userId || userId === locals.user.id) {
			return fail(400, { userError: 'Cannot delete your own active account.' });
		}

		await supabase.from('users').delete().eq('id', userId);
		return { userDeleted: true };
	},

	createTask: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}

		const data = await request.formData();
		const title = data.get('title')?.toString().trim();
		const description = data.get('description')?.toString().trim() || '';
		const dueAt = data.get('dueAt')?.toString() || '';
		const employeeId = data.get('employeeId')?.toString();

		if (!title || !employeeId) {
			return fail(400, { missing: true });
		}

		await supabase.from('tasks').insert({
			title,
			description,
			due_at: dueAt,
			assigned_to: employeeId,
			status: 'pending'
		});

		return { success: true };
	},

	completeTask: async ({ request, locals }) => {
		if (!locals.user) {
			return fail(401, { error: 'Unauthorized' });
		}

		const data = await request.formData();
		const taskId = data.get('taskId')?.toString();

		if (!taskId) {
			return fail(400, { missing: true });
		}

		await supabase.from('tasks').update({ status: 'done' }).eq('id', taskId);
		return { success: true };
	},

	deleteTask: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}

		const data = await request.formData();
		const taskId = data.get('taskId')?.toString();

		if (!taskId) {
			return fail(400, { missing: true });
		}

		await supabase.from('tasks').delete().eq('id', taskId);
		return { taskDeleted: true };
	}
};
