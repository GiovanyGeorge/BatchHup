import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface VerifiedAdminCaller {
  userId: string;
  email: string;
  role: 'admin' | 'super_admin';
  supabaseAdmin: SupabaseClient;
}

function getServerSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (
    !url ||
    !serviceRoleKey ||
    url.includes('your-project-id.supabase.co') ||
    url.includes('supabase.com/dashboard') ||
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
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (serviceRoleKey.startsWith('sb_publishable_')) {
    res.status(503).json({
      error:
        'SUPABASE_SERVICE_ROLE_KEY is set to a publishable key (sb_publishable_...). Use the Supabase secret/service_role key instead.',
      code: 'SERVER_CONFIG_INVALID',
    });
    return null;
  }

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

  if (profileError) {
    res.status(500).json({
      error: `Failed to verify administrator profile (${profileError.message}). Verify that SUPABASE_SERVICE_ROLE_KEY in Vercel is the service_role/secret key.`,
      code: 'PROFILE_CHECK_FAILED',
    });
    return null;
  }

  if (!profile) {
    res.status(403).json({
      error:
        'No administrator profile found for this user. If this account is an active admin, verify that SUPABASE_SERVICE_ROLE_KEY in Vercel is the service_role/secret key (not the anon/publishable key).',
      code: 'FORBIDDEN',
    });
    return null;
  }

  if (!profile.is_active) {
    res.status(403).json({ error: 'Administrator account is inactive.', code: 'FORBIDDEN' });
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
