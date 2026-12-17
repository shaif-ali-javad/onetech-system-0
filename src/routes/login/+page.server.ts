import { fail, redirect } from '@sveltejs/kit';
import { supabase } from '#lib/server/db';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const formData = await request.formData();
		const email = formData.get('email')?.toString().trim().toLowerCase();
		const password = formData.get('password')?.toString();

		if (!email || !password) {
			return fail(400, { email, missing: true });
		}

		const { data: user } = await supabase
			.from('users')
			.select('*')
			.eq('email', email)
			.eq('password', password)
			.single();

		if (!user) {
			return fail(400, { email, incorrect: true });
		}

		cookies.set('session_user_id', user.id, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 7
		});

		throw redirect(303, '/dashboard');
	}
};
