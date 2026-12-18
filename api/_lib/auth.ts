import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface VerifiedAdminCaller {
  userId: string;
  email: string;
  role: 'admin' | 'super_admin';
  supabaseAdmin: SupabaseClient;
}

function getServerSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (
    !url ||
    !serviceRoleKey ||
    url.includes('your-project-id.supabase.co') ||
    serviceRoleKey.includes('your-supabase-service-role-key')
  ) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function requireAdminCaller(
  req: VercelRequest,
  res: VercelResponse,
  options: { requireSuperAdmin?: boolean } = {},
): Promise<VerifiedAdminCaller | null> {
  const supabaseAdmin = getServerSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({
      error: 'Server Supabase configuration is incomplete (SUPABASE_SERVICE_ROLE_KEY missing).',
      code: 'SERVER_CONFIG_MISSING',
    });
    return null;
  }

  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Missing authorization bearer token.', code: 'UNAUTHORIZED' });
    return null;
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData.user) {
    res.status(401).json({
      error: userError?.message
        ? `Invalid or expired session token (${userError.message}).`
        : 'Invalid or expired session token.',
      code: 'UNAUTHORIZED',
    });
    return null;
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, email, role, is_active')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    res.status(403).json({ error: 'Active administrator access is required.', code: 'FORBIDDEN' });
    return null;
  }

  if (options.requireSuperAdmin && profile.role !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin privileges are required.', code: 'FORBIDDEN' });
    return null;
  }

  if (profile.role !== 'admin' && profile.role !== 'super_admin') {
    res.status(403).json({ error: 'Administrator privileges are required.', code: 'FORBIDDEN' });
    return null;
  }

  return {
    userId: profile.id,
    email: profile.email,
    role: profile.role,
    supabaseAdmin,
  };
}
