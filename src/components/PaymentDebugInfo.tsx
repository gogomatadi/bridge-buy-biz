import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTestMode } from '@/contexts/TestModeContext';
import { CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react';

export const PaymentDebugInfo = () => {
  const { isTestMode } = useTestMode();
  const [debugInfo, setDebugInfo] = useState<{
    mode: string;
    timestamp: string;
    message: string;
    status: 'info' | 'success' | 'error' | 'warning';
  }[]>([]);

  useEffect(() => {
    // Log when component mounts
    addDebugLog('info', 'Payment debug component initialized');
    addDebugLog('info', `Current mode: ${isTestMode ? 'TEST' : 'LIVE'}`);

    // Listen for console logs
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    console.log = (...args) => {
      originalLog(...args);
      const message = args.join(' ');
      if (message.includes('payment') || message.includes('Paystack')) {
        addDebugLog('info', message);
      }
    };

    console.error = (...args) => {
      originalError(...args);
      const message = args.join(' ');
      if (message.includes('payment') || message.includes('Paystack')) {
        addDebugLog('error', message);
      }
    };

    console.warn = (...args) => {
      originalWarn(...args);
      const message = args.join(' ');
      if (message.includes('payment') || message.includes('Paystack')) {
        addDebugLog('warning', message);
      }
    };

    return () => {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, [isTestMode]);

  const addDebugLog = (status: 'info' | 'success' | 'error' | 'warning', message: string) => {
    setDebugInfo(prev => [...prev, {
      mode: isTestMode ? 'TEST' : 'LIVE',
      timestamp: new Date().toLocaleTimeString(),
      message,
      status,
    }].slice(-10)); // Keep only last 10 logs
  };

  if (!isTestMode || debugInfo.length === 0) return null;

  const getIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'warning': return <AlertCircle className="h-4 w-4 text-amber-600" />;
      default: return <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          Payment Debug Console
          <Badge variant="secondary" className="text-xs">TEST MODE</Badge>
        </CardTitle>
        <CardDescription className="text-xs">
          Real-time payment flow logs (visible in test mode only)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {debugInfo.map((log, index) => (
            <div key={index} className="flex items-start gap-2 text-xs p-2 rounded bg-muted/50">
              {getIcon(log.status)}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-muted-foreground">{log.timestamp}</span>
                  <Badge variant="outline" className="text-xs">{log.mode}</Badge>
                </div>
                <p className="mt-1 break-all">{log.message}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
