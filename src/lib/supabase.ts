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

export interface Sale {
	id: string;
	title: string;
	client_name: string;
	client_phone?: string;
	amount: number;
	notes?: string;
	status: 'pending' | 'done';
	created_at?: string;
}
