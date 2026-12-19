import { sb, type LineItem, type SalesDoc } from '#lib/supabase';

export async function fetchDocs(): Promise<SalesDoc[]> {
	const { data } = await sb
		.from('documents')
		.select('*')
		.order('created_at', { ascending: false });
	return data ?? [];
}

export async function createDoc(payload: {
	type: 'quotation' | 'invoice';
	client_name: string;
	client_phone: string;
	items: LineItem[];
	vat_rate: number;
	total: number;
	created_by: string;
}): Promise<void> {
	const prefix = payload.type === 'quotation' ? 'QT' : 'INV';
	const doc_number = `${prefix}-${Date.now().toString().slice(-6)}`;

	await sb.from('documents').insert({
		...payload,
		doc_number,
		status: payload.type === 'quotation' ? 'sent' : 'draft'
	});
}

export async function convertToInvoice(docId: string): Promise<void> {
	await sb
		.from('documents')
		.update({
			type: 'invoice',
			doc_number: `INV-${Date.now().toString().slice(-6)}`,
			status: 'draft'
		})
		.eq('id', docId);
}

export async function markDocPaid(docId: string): Promise<void> {
	await sb.from('documents').update({ status: 'paid' }).eq('id', docId);
}

export async function deleteDoc(docId: string): Promise<void> {
	await sb.from('documents').delete().eq('id', docId);
}
