import { sb, type Sale } from '#lib/supabase';

export async function fetchSales(): Promise<Sale[]> {
	const { data } = await sb
		.from('sales')
		.select('*')
		.order('created_at', { ascending: false });
	return data ?? [];
}

export async function createSale(payload: {
	title?: string;
	client_name?: string;
	client_phone?: string;
	amount?: number;
	notes?: string;
}): Promise<void> {
	await sb.from('sales').insert({
		title: payload.title?.trim() || 'Untitled Sale',
		client_name: payload.client_name?.trim() || '',
		client_phone: payload.client_phone?.trim() || '',
		amount: Number(payload.amount) || 0,
		notes: payload.notes?.trim() || '',
		status: 'pending'
	});
}

export async function completeSale(id: string): Promise<void> {
	await sb.from('sales').update({ status: 'done' }).eq('id', id);
}

export async function deleteSale(id: string): Promise<void> {
	await sb.from('sales').delete().eq('id', id);
}
