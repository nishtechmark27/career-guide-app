import { createClient } from '@supabase/supabase-js';

const supabaseUrl: string = (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL)
  || (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL)
  || 'https://pqumtehdwxvibcbbkxsn.supabase.co';

const supabaseKey: string = (typeof import.meta !== 'undefined' && ((import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || (import.meta as any).env?.VITE_SUPABASE_ANON_KEY))
  || (typeof process !== 'undefined' && (process.env?.VITE_SUPABASE_PUBLISHABLE_KEY || process.env?.VITE_SUPABASE_ANON_KEY))
  || 'sb_publishable_jmrUtPDa8T47eb79dGsZJQ_NBn8iQGm';

export const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
