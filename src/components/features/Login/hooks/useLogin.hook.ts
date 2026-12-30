'use client';

import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { formLoginSchema, type FormLoginSchema } from './types';
import { zodResolver } from '@hookform/resolvers/zod';
import { signInWithEmailServer, signInWithGoogleServer } from '@/shared/auth/auth-server-actions';
import { getCurrentRedirectPath } from '@/shared/auth/redirect-path.util';
import { callAction } from '@/shared/actions/call-action.util';
import { ErrorCodes, isAppError } from '@/lib/errors';

const GOOGLE_ERROR_MESSAGE = 'Hubo un problema al iniciar sesión con Google. Inténtalo de nuevo.';
const EMAIL_ERROR_MESSAGE = 'Hubo un problema al enviar el enlace de acceso. Intentalo de nuevo.';

export const useLogin = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormLoginSchema>({
    resolver: zodResolver(formLoginSchema),
    defaultValues: {
      email: '',
    },
  });

  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);

  const onGoogleSignIn = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    try {
      const { url } = await callAction(
        () => signInWithGoogleServer(getCurrentRedirectPath()),
        GOOGLE_ERROR_MESSAGE
      );
      globalThis.location.href = url;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : GOOGLE_ERROR_MESSAGE;
      toast.error('Error al iniciar sesión', {
        description: errorMessage,
        duration: 4000,
      });
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  const onSubmit = async (data: FormLoginSchema) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    try {
      await callAction(
        () => signInWithEmailServer(data.email, getCurrentRedirectPath()),
        EMAIL_ERROR_MESSAGE
      );

      toast.success('¡Revisá tu correo!', {
        description: 'Te enviamos un enlace mágico. Hacé click en el enlace para iniciar sesión.',
        duration: 5000,
      });

      reset();
    } catch (error: unknown) {
      const isRateLimit = isAppError(error) && error.code === ErrorCodes.RATE_LIMIT;

      const errorMessage = isRateLimit
        ? 'Esperá un par de minutos antes de pedir otro enlace. Revisá también tu carpeta de spam.'
        : error instanceof Error
          ? error.message
          : EMAIL_ERROR_MESSAGE;

      toast.error('Error al enviar el enlace', {
        description: errorMessage,
        duration: 5000,
      });
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  return {
    register,
    handleSubmit,
    onSubmit,
    errors,
    loading,
    onGoogleSignIn,
  };
};
