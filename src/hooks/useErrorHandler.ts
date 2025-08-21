import { useState, useCallback } from 'react';

export interface ErrorState {
  message: string;
  type: 'error' | 'success' | 'warning' | 'info';
}

export const useErrorHandler = () => {
  const [error, setError] = useState<ErrorState | null>(null);
  const [loading, setLoading] = useState(false);

  const showError = useCallback((message: string) => {
    setError({ message, type: 'error' });
    setTimeout(() => setError(null), 5000); // Auto-clear after 5 seconds
  }, []);

  const showSuccess = useCallback((message: string) => {
    setError({ message, type: 'success' });
    setTimeout(() => setError(null), 3000); // Auto-clear after 3 seconds
  }, []);

  const showWarning = useCallback((message: string) => {
    setError({ message, type: 'warning' });
    setTimeout(() => setError(null), 4000); // Auto-clear after 4 seconds
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleAsync = useCallback(async <T>(
    asyncFn: () => Promise<T>,
    successMessage?: string,
    errorContext?: string
  ): Promise<T | null> => {
    try {
      setLoading(true);
      setError(null);
      const result = await asyncFn();
      if (successMessage) {
        showSuccess(successMessage);
      }
      return result;
    } catch (err: any) {
      const message = err?.message || `An error occurred${errorContext ? ` in ${errorContext}` : ''}`;
      showError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [showError, showSuccess]);

  return {
    error,
    loading,
    showError,
    showSuccess,
    showWarning,
    clearError,
    handleAsync
  };
};