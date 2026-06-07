import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useAutoSeedData = () => {
  const [isSeeding, setIsSeeding] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    const checkAndSeedData = async () => {
      // Only check once per session
      if (hasChecked) return;
      
      setHasChecked(true);

      try {
        // Check if suppliers exist
        const { data: suppliers, error } = await supabase
          .from('supplier_profiles')
          .select('id')
          .limit(1);

        if (error) {
          console.error('Error checking suppliers:', error);
          return;
        }

        // If no suppliers exist, automatically seed demo data
        if (!suppliers || suppliers.length === 0) {
          console.log('No suppliers found, auto-seeding demo data...');
          setIsSeeding(true);

          const { error: seedError } = await supabase.functions.invoke('generate-demo-data', {
            body: {}
          });

          if (seedError) {
            console.error('Auto-seed error:', seedError);
          } else {
            console.log('Demo data auto-seeded successfully');
            // Refresh the page to show the new data
            setTimeout(() => window.location.reload(), 1000);
          }

          setIsSeeding(false);
        }
      } catch (error) {
        console.error('Auto-seed check error:', error);
        setIsSeeding(false);
      }
    };

    checkAndSeedData();
  }, [hasChecked]);

  return { isSeeding };
};
