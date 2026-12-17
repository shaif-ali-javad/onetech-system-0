import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://pndlphmctfkaqvddqxrr.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_oDdxcq7CdO9Ww-L3nWZ1qw_e56C9bgp';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
