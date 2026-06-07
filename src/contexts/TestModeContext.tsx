import React, { createContext, useContext, useState, useEffect } from 'react';

interface TestModeContextType {
  isTestMode: boolean;
  toggleTestMode: () => void;
}

const TestModeContext = createContext<TestModeContextType | undefined>(undefined);

export const TestModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isTestMode, setIsTestMode] = useState(() => {
    const stored = localStorage.getItem('paystack_test_mode');
    return stored ? JSON.parse(stored) : true; // Default to test mode for safety
  });

  useEffect(() => {
    localStorage.setItem('paystack_test_mode', JSON.stringify(isTestMode));
  }, [isTestMode]);

  const toggleTestMode = () => {
    setIsTestMode((prev: boolean) => !prev);
  };

  return (
    <TestModeContext.Provider value={{ isTestMode, toggleTestMode }}>
      {children}
    </TestModeContext.Provider>
  );
};

export const useTestMode = () => {
  const context = useContext(TestModeContext);
  if (context === undefined) {
    throw new Error('useTestMode must be used within a TestModeProvider');
  }
  return context;
};
