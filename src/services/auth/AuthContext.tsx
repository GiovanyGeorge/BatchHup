import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { validateStudentDisplayName } from '@/lib/validation';
import { getSupabaseClient } from '@/services/supabase/client';
import type { AdminProfile, StudentProfile } from '@/types/domain';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: AdminProfile | null;
  studentProfile: StudentProfile | null;
  isLoading: boolean;
  isAuthConfigured: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isStudent: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  studentSignUp: (params: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<{ error: string | null; requiresEmailConfirmation: boolean }>;
  studentSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  studentResetPassword: (email: string) => Promise<{ error: string | null }>;
  updateStudentPassword: (newPassword: string) => Promise<{ error: string | null }>;
  updateStudentDisplayName: (displayName: string) => Promise<{ error: string | null }>;
  refreshStudentProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabaseClient();
  const isAuthConfigured = supabase !== null;

  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthConfigured);

  const fetchAdminProfile = useCallback(
    async (userId: string): Promise<AdminProfile | null> => {
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error || !data || !data.is_active) {
        return null;
      }

      return {
        id: data.id,
        email: data.email,
        role: data.role,
        isActive: data.is_active,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    },
    [supabase],
  );

  const fetchStudentProfile = useCallback(
    async (userId: string): Promise<StudentProfile | null> => {
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('student_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return {
        id: data.id,
        displayName: data.display_name,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    },
    [supabase],
  );

  const ensureStudentProfileFromUser = useCallback(
    async (user: User, fallbackName?: string): Promise<StudentProfile | null> => {
      if (!supabase) return null;

      const existing = await fetchStudentProfile(user.id);
      if (existing) return existing;

      const metaName =
        typeof user.user_metadata?.display_name === 'string'
          ? user.user_metadata.display_name
          : '';
      const rawCandidate =
        fallbackName || metaName || user.email?.split('@')[0] || 'Student';
      const cleaned = rawCandidate.trim().slice(0, 80) || 'Student';

      const { data, error } = await supabase
        .from('student_profiles')
        .upsert(
          {
            id: user.id,
            display_name: cleaned,
          },
          { onConflict: 'id' },
        )
        .select('*')
        .single();

      if (error || !data) return null;

      return {
        id: data.id,
        displayName: data.display_name,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    },
    [fetchStudentProfile, supabase],
  );

  const refreshProfile = useCallback(async () => {
    if (!supabase || !session?.user) {
      setProfile(null);
      return;
    }
    const nextProfile = await fetchAdminProfile(session.user.id);
    setProfile(nextProfile);
  }, [fetchAdminProfile, session?.user, supabase]);

  const refreshStudentProfile = useCallback(async () => {
    if (!supabase || !session?.user) {
      setStudentProfile(null);
      return;
    }
    const nextStudent = await fetchStudentProfile(session.user.id);
    setStudentProfile(nextStudent);
  }, [fetchStudentProfile, session?.user, supabase]);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    async function loadBothProfiles(userId: string) {
      const [nextAdmin, nextStudent] = await Promise.all([
        fetchAdminProfile(userId),
        fetchStudentProfile(userId),
      ]);
      if (mounted) {
        setProfile(nextAdmin);
        setStudentProfile(nextStudent);
      }
    }

    async function bootstrap() {
      const { data } = await supabase!.auth.getSession();
      if (!mounted) return;

      const currentSession = data.session ?? null;
      setSession(currentSession);

      if (currentSession?.user) {
        await loadBothProfiles(currentSession.user.id);
      } else {
        setProfile(null);
        setStudentProfile(null);
      }

      if (mounted) setIsLoading(false);
    }

    void bootstrap();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession?.user) {
        setProfile(null);
        setStudentProfile(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      void loadBothProfiles(nextSession.user.id).finally(() => {
        if (mounted) setIsLoading(false);
      });
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchAdminProfile, fetchStudentProfile, supabase]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase authentication is not configured.' };
      }

      const trimmedEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      if (!data.user) {
        return { error: 'Authentication succeeded without a user session.' };
      }

      const adminProfile = await fetchAdminProfile(data.user.id);
      if (!adminProfile) {
        await supabase.auth.signOut();
        return { error: 'This account does not have active administrator access.' };
      }

      setProfile(adminProfile);
      return { error: null };
    },
    [fetchAdminProfile, supabase],
  );

  const studentSignUp = useCallback(
    async (params: {
      email: string;
      password: string;
      displayName: string;
    }): Promise<{ error: string | null; requiresEmailConfirmation: boolean }> => {
      if (!supabase) {
        return {
          error: 'Supabase authentication is not configured.',
          requiresEmailConfirmation: false,
        };
      }

      const nameCheck = validateStudentDisplayName(params.displayName);
      if (!nameCheck.ok || !nameCheck.data) {
        return {
          error: nameCheck.errors.displayName || 'Display name is invalid.',
          requiresEmailConfirmation: false,
        };
      }

      const trimmedEmail = params.email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: params.password,
        options: {
          data: {
            display_name: nameCheck.data,
          },
          emailRedirectTo: `${window.location.origin}/student/login`,
        },
      });

      if (error) {
        return { error: error.message, requiresEmailConfirmation: false };
      }

      if (data.session && data.user) {
        const created = await ensureStudentProfileFromUser(data.user, nameCheck.data);
        setStudentProfile(created);
        return { error: null, requiresEmailConfirmation: false };
      }

      return { error: null, requiresEmailConfirmation: true };
    },
    [ensureStudentProfileFromUser, supabase],
  );

  const studentSignIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase authentication is not configured.' };
      }

      const trimmedEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      if (!data.user) {
        return { error: 'Authentication succeeded without a user session.' };
      }

      // Ensure student profile exists (only touches student_profiles, never admin profiles)
      const ensured = await ensureStudentProfileFromUser(data.user);
      if (!ensured) {
        return { error: 'Could not initialize student study profile.' };
      }
      setStudentProfile(ensured);
      return { error: null };
    },
    [ensureStudentProfileFromUser, supabase],
  );

  const studentResetPassword = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase authentication is not configured.' };
      }

      const trimmedEmail = email.trim().toLowerCase();
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/student/reset-password`,
      });

      return { error: error ? error.message : null };
    },
    [supabase],
  );

  const updateStudentPassword = useCallback(
    async (newPassword: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase authentication is not configured.' };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return { error: error ? error.message : null };
    },
    [supabase],
  );

  const updateStudentDisplayName = useCallback(
    async (displayName: string): Promise<{ error: string | null }> => {
      if (!supabase || !session?.user) {
        return { error: 'You must be signed in to update your profile.' };
      }

      const nameCheck = validateStudentDisplayName(displayName);
      if (!nameCheck.ok || !nameCheck.data) {
        return { error: nameCheck.errors.displayName || 'Display name is invalid.' };
      }

      const { data, error } = await supabase
        .from('student_profiles')
        .upsert(
          {
            id: session.user.id,
            display_name: nameCheck.data,
          },
          { onConflict: 'id' },
        )
        .select('*')
        .single();

      if (error || !data) {
        return { error: error?.message || 'Failed to update profile.' };
      }

      setStudentProfile({
        id: data.id,
        displayName: data.display_name,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      });
      return { error: null };
    },
    [session?.user, supabase],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setStudentProfile(null);
  }, [supabase]);

  const isAdmin = Boolean(
    profile && profile.isActive && (profile.role === 'admin' || profile.role === 'super_admin'),
  );
  const isSuperAdmin = Boolean(profile && profile.isActive && profile.role === 'super_admin');
  const isStudent = Boolean(session?.user && studentProfile);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      studentProfile,
      isLoading,
      isAuthConfigured,
      isAdmin,
      isSuperAdmin,
      isStudent,
      signIn,
      signOut,
      refreshProfile,
      studentSignUp,
      studentSignIn,
      studentResetPassword,
      updateStudentPassword,
      updateStudentDisplayName,
      refreshStudentProfile,
    }),
    [
      session,
      profile,
      studentProfile,
      isLoading,
      isAuthConfigured,
      isAdmin,
      isSuperAdmin,
      isStudent,
      signIn,
      signOut,
      refreshProfile,
      studentSignUp,
      studentSignIn,
      studentResetPassword,
      updateStudentPassword,
      updateStudentDisplayName,
      refreshStudentProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
