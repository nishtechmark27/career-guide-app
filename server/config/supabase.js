import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL || 'https://pqumtehdwxvibcbbkxsn.supabase.co';
const supabaseKey = process.env.SUPABASE_SECRET_KEY && !process.env.SUPABASE_SECRET_KEY.includes('placeholder')
  ? process.env.SUPABASE_SECRET_KEY
  : (process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_jmrUtPDa8T47eb79dGsZJQ_NBn8iQGm');

export const supabaseServer = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

export default supabaseServer;
