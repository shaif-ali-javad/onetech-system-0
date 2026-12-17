import { redirect, type Handle } from '@sveltejs/kit';
import { supabase } from '#lib/server/db';

export const handle: Handle = async ({ event, resolve }) => {
	const userId = event.cookies.get('session_user_id');

	if (userId) {
		const { data: foundUser } = await supabase
			.from('users')
			.select('id, email, role')
			.eq('id', userId)
			.single();

		event.locals.user = foundUser ?? null;
	} else {
		event.locals.user = null;
	}

	if (event.url.pathname.startsWith('/dashboard') && !event.locals.user) {
		throw redirect(303, '/login');
	}

	if (event.url.pathname === '/login' && event.locals.user) {
		throw redirect(303, '/dashboard');
	}

	return resolve(event);
};
