import { sb, type User } from '#lib/supabase';

export async function fetchUsers(): Promise<User[]> {
	const { data } = await sb.from('users').select('id, email, role');
	return data ?? [];
}

export async function createUser(
	email: string,
	password: string,
	role: 'admin' | 'manager' | 'employee'
): Promise<{ ok: boolean; error?: string }> {
	const cleanEmail = email.trim().toLowerCase();
	const { error } = await sb.from('users').insert({
		id: `u_${crypto.randomUUID().slice(0, 8)}`,
		email: cleanEmail,
		password,
		role
	});

	if (error) {
		return { ok: false, error: 'Account already exists or could not be created.' };
	}
	return { ok: true };
}


export async function deleteUser(userId: string): Promise<void> {
	await sb.from('users').delete().eq('id', userId);
}
