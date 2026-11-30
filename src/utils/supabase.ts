import { createClient } from '@supabase/supabase-js';

const supabaseUrl: string = import.meta.env.VITE_SUPABASE_URL || 'https://udfgeqomkfaoonizykbe.supabase.co';
const supabaseKey: string = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_DXJa2RxKjrPMx00j4CEjOw_Zekr2F-S';

export const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
