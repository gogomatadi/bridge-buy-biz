import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useTestMode } from '@/contexts/TestModeContext';
import { AlertCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export const TestModeToggle = () => {
  const { isTestMode, toggleTestMode } = useTestMode();

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center space-x-2">
        <Switch
          id="test-mode"
          checked={isTestMode}
          onCheckedChange={toggleTestMode}
        />
        <Label htmlFor="test-mode" className="cursor-pointer flex items-center gap-2">
          Test Mode
          {isTestMode && (
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              ON
            </Badge>
          )}
        </Label>
      </div>
        <Tooltip>
          <TooltipTrigger>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="text-sm">
              {isTestMode 
                ? "Test mode uses Paystack's test environment. Use test cards (4084 0840 8408 4081) for payments."
                : "Live mode processes real payments. Be careful!"
              }
            </p>
          </TooltipContent>
        </Tooltip>
    </div>
  );
};
