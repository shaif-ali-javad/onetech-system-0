import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://pndlphmctfkaqvddqxrr.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_oDdxcq7CdO9Ww-L3nWZ1qw_e56C9bgp';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface Task {
	id: string;
	title: string;
	description?: string;
	due_at?: string;
	created_at?: string;
	assigned_to: string | null;
	status: 'pending' | 'done';
}

export interface LineItem {
	name: string;
	qty: number;
	price: number;
}

export interface SalesDoc {
	id: string;
	doc_number: string;
	type: 'quotation' | 'invoice';
	client_name: string;
	client_phone?: string;
	items: LineItem[];
	vat_rate: number;
	total: number;
	status: 'draft' | 'sent' | 'paid';
	created_by: string | null;
	created_at?: string;
}