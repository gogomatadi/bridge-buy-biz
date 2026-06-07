import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import type { Session, User } from '@supabase/supabase-js';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireProfile?: 'business' | 'supplier' | 'service_provider';
}

export const ProtectedRoute = ({ children, requireProfile }: ProtectedRouteProps) => {
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasRequiredProfile, setHasRequiredProfile] = useState(false);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user && requireProfile) {
          setTimeout(() => {
            checkProfileType(session.user.id);
          }, 0);
        } else if (!requireProfile) {
          setHasRequiredProfile(true);
          setIsLoading(false);
        } else {
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user && requireProfile) {
        checkProfileType(session.user.id);
      } else if (!requireProfile) {
        setHasRequiredProfile(true);
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [requireProfile]);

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

  if (requireProfile && !hasRequiredProfile) {
    return <Navigate to="/register" state={{ from: location, requiredType: requireProfile }} replace />;
  }

  return <>{children}</>;
};
