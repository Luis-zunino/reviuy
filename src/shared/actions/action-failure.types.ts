/**
 * Error esperado (validación, permisos, límites) devuelto por una server action.
 * Se devuelve en vez de lanzarse porque, en producción, Next.js oculta al cliente el
 * mensaje de los errores lanzados.
 */
export type ActionFailure = {
  actionError: { code: string; message: string };
};
