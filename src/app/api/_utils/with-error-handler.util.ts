import { NextResponse } from 'next/server';
import { isAppError } from '@/lib/errors';

/** Convierte los errores de una ruta en JSON sin exponer detalles internos. */
export async function withErrorHandler(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (error: unknown) {
    if (isAppError(error)) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error('[API] Error no controlado', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
