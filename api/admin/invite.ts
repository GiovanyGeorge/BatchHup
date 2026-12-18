import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminCaller } from '../_lib/auth.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  // Strictly Super Admin only
  const caller = await requireAdminCaller(req, res, { requireSuperAdmin: true });
  if (!caller) return;

  const { email, role } = (req.body ?? {}) as {
    email?: string;
    role?: 'admin' | 'super_admin';
  };

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!EMAIL_REGEX.test(cleanEmail)) {
    res.status(400).json({ error: 'A valid email address is required.', code: 'BAD_REQUEST' });
    return;
  }

  if (role !== 'admin' && role !== 'super_admin') {
    res.status(400).json({ error: 'Role must be admin or super_admin.', code: 'BAD_REQUEST' });
    return;
  }

  const { data: inviteData, error: inviteError } =
    await caller.supabaseAdmin.auth.admin.inviteUserByEmail(cleanEmail);

  let targetUserId = inviteData.user?.id ?? null;

  if (inviteError) {
    // If user already exists in auth.users, look up their ID so profile can be attached/reactivated
    const { data: existingList, error: listError } =
      await caller.supabaseAdmin.auth.admin.listUsers();

    if (listError) {
      res.status(400).json({ error: inviteError.message, code: 'INVITE_FAILED' });
      return;
    }

    const existing = existingList.users.find(
      (u) => u.email?.toLowerCase() === cleanEmail,
    );
    if (!existing) {
      res.status(400).json({ error: inviteError.message, code: 'INVITE_FAILED' });
      return;
    }
    targetUserId = existing.id;
  }

  if (!targetUserId) {
    res.status(500).json({ error: 'User ID was not returned after invitation.' });
    return;
  }

  const { data: profile, error: upsertError } = await caller.supabaseAdmin
    .from('profiles')
    .upsert(
      {
        id: targetUserId,
        email: cleanEmail,
        role,
        is_active: true,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();

  if (upsertError) {
    res.status(500).json({ error: upsertError.message, code: 'PROFILE_UPSERT_FAILED' });
    return;
  }

  res.status(200).json({
    profile: {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      isActive: profile.is_active,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
    },
  });
}
