import { sb, type User } from '#lib/supabase';

const STORAGE_KEY = 'onetech_uid';

export async function loginUser(email: string, password: string): Promise<User | null> {
	const cleanEmail = email.trim().toLowerCase();
	const { data, error } = await sb
		.from('users')
		.select('id, email, role')
		.ilike('email', cleanEmail)
		.eq('password', password)
		.maybeSingle();

	if (error || !data) return null;

	localStorage.setItem(STORAGE_KEY, data.id);
	return data;
}

export async function restoreSession(): Promise<User | null> {
	const savedId = localStorage.getItem(STORAGE_KEY);
	if (!savedId) return null;

	const { data } = await sb
		.from('users')
		.select('id, email, role')
		.eq('id', savedId)
		.maybeSingle();

	if (!data) {
		localStorage.removeItem(STORAGE_KEY);
		return null;
	}
	return data;
}

export function logoutUser(): void {
	localStorage.removeItem(STORAGE_KEY);
}
