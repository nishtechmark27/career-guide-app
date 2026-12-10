import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL || 'https://udfgeqomkfaoonizykbe.supabase.co';
const supabasePubKey = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_DXJa2RxKjrPMx00j4CEjOw_Zekr2F-S';
const supabaseKey = process.env.SUPABASE_SECRET_KEY && !process.env.SUPABASE_SECRET_KEY.includes('placeholder')
  ? process.env.SUPABASE_SECRET_KEY
  : supabasePubKey;

export const supabaseServer = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

// Isolated disposable client so password checks never overwrite supabaseServer's service_role headers
export const verifyPasswordViaSupabaseAuth = async (email, password) => {
  try {
    const authClient = createClient(supabaseUrl, supabasePubKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data, error } = await authClient.auth.signInWithPassword({ email, password });
    if (error || !data?.user) return null;
    return data.user;
  } catch {
    return null;
  }
};

export default supabaseServer;
