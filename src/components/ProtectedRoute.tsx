import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import type { Session, User } from '@supabase/supabase-js';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireProfile?: 'business' | 'supplier' | 'service_provider';
  requireRole?: 'admin';
}

export const ProtectedRoute = ({ children, requireProfile, requireRole }: ProtectedRouteProps) => {
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasRequiredProfile, setHasRequiredProfile] = useState(false);
  const [hasRequiredRole, setHasRequiredRole] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          if (requireProfile) {
            setTimeout(() => checkProfileType(session.user.id), 0);
          } else if (requireRole) {
            setTimeout(() => checkRole(session.user.id), 0);
          } else {
            setHasRequiredProfile(true);
            setHasRequiredRole(true);
            setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        if (requireProfile) {
          checkProfileType(session.user.id);
        } else if (requireRole) {
          checkRole(session.user.id);
        } else {
          setHasRequiredProfile(true);
          setHasRequiredRole(true);
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [requireProfile, requireRole]);

  const checkRole = async (userId: string) => {
    try {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', requireRole!)
        .maybeSingle();
      setHasRequiredRole(!!data);
      setHasRequiredProfile(true); // not checking profile when checking role
    } catch (error) {
      console.error('Error checking role:', error);
      setHasRequiredRole(false);
    } finally {
      setIsLoading(false);
    }
  };

  const checkProfileType = async (userId: string) => {
    try {
      let hasProfile = false;

      if (requireProfile === 'business') {
        const { data, error } = await supabase
          .from('business_profiles')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();
        hasProfile = !!data && !error;
      } else if (requireProfile === 'supplier') {
        const { data, error } = await supabase
          .from('supplier_profiles')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();
        hasProfile = !!data && !error;
      } else if (requireProfile === 'service_provider') {
        const { data, error } = await supabase
          .from('service_provider_profiles')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();
        hasProfile = !!data && !error;
      }

      setHasRequiredProfile(hasProfile);
      setHasRequiredRole(true); // not checking role when checking profile
    } catch (error) {
      console.error('Error checking profile:', error);
      setHasRequiredProfile(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !session) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (requireRole && !hasRequiredRole) {
    return <Navigate to="/" replace />;
  }

  if (requireProfile && !hasRequiredProfile) {
    return <Navigate to="/register" state={{ from: location, requiredType: requireProfile }} replace />;
  }

  return <>{children}</>;
};
