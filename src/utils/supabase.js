import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL)
  || (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL)
  || 'https://pqumtehdwxvibcbbkxsn.supabase.co';

const supabaseKey = (typeof import.meta !== 'undefined' && (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env?.VITE_SUPABASE_ANON_KEY))
  || (typeof process !== 'undefined' && (process.env?.VITE_SUPABASE_PUBLISHABLE_KEY || process.env?.VITE_SUPABASE_ANON_KEY))
  || 'sb_publishable_jmrUtPDa8T47eb79dGsZJQ_NBn8iQGm';

export const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
