'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PagesUrls } from '@/enums';
import { callAction } from '@/shared/actions/call-action.util';
import { confirmEmailLoginServer } from '@/shared/auth/auth-server-actions';
import { AUTH_CALLBACK_ERRORS } from '@/shared/auth/auth-callback-errors.constant';
import { withRedirectTo } from '@/shared/auth/redirect-path.util';
import type { ConfirmLoginProps } from './types';

/**
 * Último paso del enlace del email. Pide un clic para que los filtros de correo que abren
 * los links no lo gasten, y para que un link ajeno no inicie sesión con solo abrirlo.
 */
export const ConfirmLogin = ({ redirectTo }: ConfirmLoginProps) => {
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsPending(true);
    setErrorMessage(null);

    try {
      const { path } = await callAction(
        () => confirmEmailLoginServer(redirectTo),
        AUTH_CALLBACK_ERRORS.unknown
      );
      // Navegación completa: el navegador tiene que leer las cookies de la sesión nueva.
      globalThis.location.assign(path);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : AUTH_CALLBACK_ERRORS.unknown);
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-ink dark:text-reviuy-gray-100">
          Entrar a ReviUy
        </h1>
        <p className="text-sm text-muted-gray dark:text-reviuy-gray-400">
          Si pediste este enlace, confirmá para iniciar sesión en este dispositivo.
        </p>
      </div>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-500">
          {errorMessage}
        </p>
      )}

      <Button className="w-full" onClick={handleConfirm} disabled={isPending}>
        {isPending ? 'Entrando…' : 'Entrar'}
      </Button>

      <Link
        href={withRedirectTo(PagesUrls.LOGIN, redirectTo)}
        className="p-0 text-sm underline text-muted-gray dark:text-reviuy-gray-400"
      >
        Pedir otro enlace
      </Link>
    </div>
  );
};
