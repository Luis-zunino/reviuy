import { apartmentNumberRefinement } from './_shared/apartment-number.refinement';
import { contactDataRefinement } from './_shared/contact-data.refinement';
import { textValidationRefinement } from './_shared/text-validation.refinement';
import { MAX_IMAGES_PER_REVIEW } from '@/constants/review-images.constants';
import * as z from 'zod';

export const formReviewRoomSchema = z
  .object({
    room_type: z.string().optional(),
    area_m2: z.number('Debes indicar los metros cuadrados').optional(),
  })
  .superRefine((data, ctx) => {
    const { room_type, area_m2 } = data;

    // Si uno existe, el otro también
    if (!room_type) {
      ctx.addIssue({
        path: ['room_type'],
        code: z.ZodIssueCode.custom,
        message: 'Debes indicar el tipo de habitación',
      });
    }

    if (area_m2 === undefined || area_m2 === null) {
      ctx.addIssue({
        path: ['area_m2'],
        code: z.ZodIssueCode.custom,
        message: 'Debes indicar los metros cuadrados',
      });
    }

    if (room_type && area_m2 === 0) {
      ctx.addIssue({
        path: ['area_m2'],
        code: z.ZodIssueCode.custom,
        message: 'Los metros cuadrados deben ser mayor a 0',
      });
    }
  });

export const formReviewSchema = z.object({
  title: z
    .string({ message: 'Este campo es necesario' })
    .min(10, 'Mensaje muy corto')
    .max(100, 'El título no puede exceder 100 caracteres')
    .superRefine(textValidationRefinement),
  description: z
    .string({ message: 'Este campo es necesario' })
    .min(20, 'Mensaje muy corto')
    .max(800, 'El contenido no puede exceder los 800 caracteres')
    .superRefine(textValidationRefinement),
  rating: z
    .number({ message: 'Este campo es necesario' })
    .min(1, 'Asigna al menos una estrella')
    .max(5, 'El maximo son 5 estrellas'),
  property_type: z
    .string({ message: 'Este campo es necesario' })
    .min(1, 'Debes indicar el tipo de propiedad'),
  address_text: z
    .string({ message: 'Este campo es necesario' })
    .min(1, 'El campo es requerido')
    .superRefine(contactDataRefinement),
  osm_id: z.string().min(1, 'El campo es requerido'),
  osm_type: z.string().optional(),
  latitude: z.string().min(1),
  longitude: z.string().min(1),
  zone_rating: z
    .number({ message: 'Este campo es necesario' })
    .min(1, 'Asigna al menos una estrella')
    .max(5, 'El maximo son 5 estrellas'),
  winter_comfort: z.string().optional(),
  summer_comfort: z.string().optional(),
  humidity: z.string().optional(),
  real_estate_id: z.string().optional(),
  real_estate_name: z.string().optional(),
  real_estate_experience: z.string().optional().superRefine(textValidationRefinement),
  apartment_number: z
    .string()
    .trim()
    .max(10, 'El número de apartamento es muy largo')
    .superRefine(apartmentNumberRefinement)
    .optional()
    .or(z.literal('')),
  images: z
    .array(
      z.custom<File>(
        (value) => typeof File === 'undefined' || value instanceof File,
        'Archivo inválido'
      )
    )
    .max(MAX_IMAGES_PER_REVIEW, `Podés subir hasta ${MAX_IMAGES_PER_REVIEW} imágenes`)
    .optional()
    .default([]),
  // Fotos ya publicadas que se eliminan al guardar la edición.
  removed_image_ids: z.array(z.string()).optional(),
  review_rooms: z.array(formReviewRoomSchema).optional(),
});

export type FormReviewSchema = z.input<typeof formReviewSchema>;
export type ReviewRoomSchema = z.infer<typeof formReviewRoomSchema>;

// Schema para validar datos después de formatDataToBackend (con latitude/longitude como números)
export const backendReviewSchema = z.object({
  title: z.string().min(10).max(100).superRefine(textValidationRefinement),
  description: z.string().min(20).max(800).superRefine(textValidationRefinement),
  rating: z.number().min(1).max(5),
  property_type: z.string().optional().nullable(),
  address_text: z.string().min(1).superRefine(contactDataRefinement),
  // Mismo formato que el CHECK de reviews.address_osm_id (N/W/R + id numérico)
  address_osm_id: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[NWR][1-9]\d{0,18}$/, 'La dirección seleccionada no es válida'),
  latitude: z.number(),
  longitude: z.number(),
  zone_rating: z.number().optional().nullable(),
  winter_comfort: z.string().optional(),
  summer_comfort: z.string().optional(),
  humidity: z.string().optional(),
  real_estate_id: z.string().optional().nullable(),
  real_estate_experience: z.string().optional().nullable().superRefine(textValidationRefinement),
  apartment_number: z.string().superRefine(apartmentNumberRefinement).optional().nullable(),
  review_rooms: z
    .array(
      z.object({
        room_type: z.string().nullable(),
        area_m2: z.number().nullable(),
      })
    )
    .optional(),
});

export type BackendReviewSchema = z.infer<typeof backendReviewSchema>;
