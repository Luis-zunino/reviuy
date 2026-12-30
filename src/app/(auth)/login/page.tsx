'use client';

import { Login } from '@/components/features/Login';
import { useAuthContext } from '@/components/providers/AuthProvider';
import { useEffect } from 'react';
import { toast } from 'sonner';
import {
  AUTH_CALLBACK_ERRORS,
  type AuthCallbackError,
} from '@/shared/auth/auth-callback-errors.constant';
import { getCurrentRedirectPath } from '@/shared/auth/redirect-path.util';

const AuthPage = () => {
  const { isAuthenticated, loading } = useAuthContext();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      globalThis.location.href = getCurrentRedirectPath();
    }
  }, [isAuthenticated, loading]);

  // /auth/callback redirige acá con ?error=<motivo> si no pudo iniciar la sesión.
  // Se lee de location (no useSearchParams) para no requerir un Suspense boundary.
  useEffect(() => {
    const error = new URLSearchParams(globalThis.location.search).get('error');

    if (error && Object.hasOwn(AUTH_CALLBACK_ERRORS, error)) {
      toast.error('Error al iniciar sesión', {
        description: AUTH_CALLBACK_ERRORS[error as AuthCallbackError],
      });
    }
  }, []);

  return <Login />;
};

export default AuthPage;
