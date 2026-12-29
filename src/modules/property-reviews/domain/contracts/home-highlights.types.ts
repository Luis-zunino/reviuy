export interface HomeStats {
  /** Reseñas de propiedades más reseñas de inmobiliarias. */
  reviewCount: number;
  addressCount: number;
  realEstateCount: number;
}

export interface FeaturedReview {
  id: string;
  title: string;
  description: string;
  rating: number;
  likes: number;
  /** "Barrio, Departamento", o null si la dirección no permite deducirlo. */
  location: string | null;
}

export interface TopReviewZone {
  name: string;
  region: string;
  reviewCount: number;
  /** Media de la calificación de la zona, o null si nadie la calificó. */
  avgZoneRating: number | null;
  latestReviewTitle: string;
}

export interface HomeHighlights {
  stats: HomeStats | null;
  featuredReviews: FeaturedReview[];
  topZones: TopReviewZone[];
}

export interface HighlightsLimitInput {
  limit: number;
}
