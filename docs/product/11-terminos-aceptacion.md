# Flujo 11 — Aceptación y re-aceptación de términos y condiciones

## Propósito

Garantizar que en todo momento el usuario que usa ReviUy tenga un **consentimiento vigente** sobre los términos y condiciones vigentes. Esto implica: exigir aceptación en el primer registro y **re-exigir aceptación automáticamente cuando se actualiza la versión de los términos**, incluso para usuarios con sesión activa.

## Contexto legal

En Uruguay, los términos y condiciones (T&C) constituyen un contrato de adhesión (Ley 17.250 — Relaciones de Consumo). Para que el consentimiento sea válido:

- El usuario debe **conocer** los T&C antes de aceptarlos.
- El **consentimiento debe corresponder a la versión vigente** al momento del uso.
- Si los T&C cambian, el usuario debe **consentir el cambio** (no puede asumirse consentimiento tácito sobre versiones nuevas).
- Debe quedar **evidencia registrable** de qué versión aceptó cada usuario y cuándo.

## Cómo funciona

1. `CURRENT_TERMS_VERSION` define la versión vigente. En la base, `current_terms_version()` tiene el mismo valor; un test verifica que coincidan.
2. Al aceptar, `acceptTermsAction` firma `terms_accepted_at` y `terms_version` en `app_metadata` con service role. El usuario no puede escribir ahí. `user_metadata` no cuenta, porque lo puede editar.
3. Un trigger en `auth.users` guarda esa firma en `terms_acceptances` (usuario, versión y fecha). Hay una fila por versión, y la fecha original no se pisa.
4. El botón de aceptar se habilita al llegar al final del texto. La pantalla enlaza a los términos y a la política de privacidad, y permite cerrar sesión sin aceptar.

### Dónde se exige

| Capa             | Qué controla                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| Callback de auth | Al iniciar sesión, lleva a `/auth/accept-terms` si falta aceptar                                    |
| `src/proxy.ts`   | Cualquier página, también con sesiones ya abiertas. Exceptúa `/auth/*`, `/terminos` y `/privacidad` |
| Server actions   | Las que crean o modifican contenido redirigen a la pantalla de aceptación (`requireAcceptedTerms`)  |
| Base de datos    | Un trigger en las tablas de contenido rechaza la escritura, venga de un RPC o de REST               |

Borrar contenido propio no exige aceptar.

## Cómo subir la versión

1. Cambiar el texto y `CURRENT_TERMS_VERSION` (por ejemplo, a `v3`).
2. Cambiar `current_terms_version()` al mismo valor en `001_squash_init_schema.sql`.
3. Hacer el deploy de la app y **después** ejecutar esa función en la base de producción, porque `db push` no re-aplica la `001`. Al revés, los usuarios no podrían publicar hasta que termine el deploy.

## Decisiones

- **Sin IP ni user agent en el historial:** son datos personales, y la versión y la fecha alcanzan para el objetivo actual.
- **El historial se borra con la cuenta**, como promete la política de privacidad.

## Pendiente

- Mensaje de "qué cambió" cuando sube la versión.
- E2E del primer ingreso y de la re-aceptación.
- Ampliar el contenido de los términos con asesoría legal, antes de lanzar funciones con contenido nuevo de usuarios.

## Referencias técnicas

- `src/constants/legal-terms.constant.ts` — versión y texto
- `src/shared/auth/terms.util.ts` — regla única de aceptación
- `src/shared/auth/require-accepted-terms.util.ts` — control en server actions
- `src/proxy.ts` y `src/app/auth/callback/route.ts` — redirecciones
- `src/components/features/AcceptTerms/AcceptTerms.tsx` — pantalla de aceptación
- `supabase/migrations/001_squash_init_schema.sql`, sección 019 — historial y control en la base
