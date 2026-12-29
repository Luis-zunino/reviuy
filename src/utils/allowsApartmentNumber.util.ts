import { PropertyType } from '@/enums/propertyType.enum';

/**
 * Casas y habitaciones no llevan número de apartamento y admiten una sola reseña
 * por dirección. Misma regla que create_review/update_review en la base.
 */
export const allowsApartmentNumber = (propertyType?: string | null): boolean =>
  propertyType !== PropertyType.HOUSE && propertyType !== PropertyType.ROOM;
