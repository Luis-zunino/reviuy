import type { TipSummary } from '@/types/article';
import { TipType } from '@/types/article';

/** Datos para listar los tips, sin el contenido (ver tips.mock.ts). */
export const tips: TipSummary[] = [
  {
    id: '2c0c5641-f8bc-421c-93b0-09a5905034b0',
    title: '10 Preguntas clave antes de firmar tu contrato de alquiler',
    excerpt:
      'Aprende qué debes preguntar y verificar antes de firmar cualquier contrato de alquiler para evitar sorpresas desagradables.',
    category: TipType.CONTRACTS,
    date: 'Nov 25, 2024',
    readTime: '8 min',
  },
  {
    id: '23ce24f4-d361-4472-a883-f7145883dbd7',
    title: 'Presupuesto real: ¿Cuánto cuesta realmente alquilar?',
    excerpt:
      'Descubre todos los gastos asociados al alquiler más allá de la renta mensual: seguros, servicios, depósitos y más.',
    category: TipType.FINANCE,
    date: 'Nov 23, 2024',
    readTime: '6 min',
  },
  {
    id: '08c7c985-8d2e-4f32-aa4c-71203f42d7ec',
    title: 'Red flags: Señales de alerta en alquileres',
    excerpt:
      'Identifica las banderas rojas que indican posibles estafas o problemas serios con un alquiler o inmobiliaria.',
    category: TipType.SECURITY,
    date: 'Nov 20, 2024',
    readTime: '7 min',
  },
  {
    id: '9c10c2ea-4b16-468e-929b-7d9f6395b818',
    title: 'Derechos y deberes del inquilino',
    excerpt:
      'Todo lo que necesitas saber sobre tus derechos y responsabilidades legales como inquilino en Uruguay.',
    category: TipType.TIPS,
    date: 'Nov 18, 2024',
    readTime: '10 min',
  },
  {
    id: '2664a7b9-cdb0-46b2-9f0e-840c9f610957',
    title: 'Cómo negociar el mejor precio de alquiler',
    excerpt:
      'Estrategias efectivas para negociar y obtener las mejores condiciones en tu contrato de alquiler.',
    category: TipType.TIPS,
    date: 'Nov 15, 2024',
    readTime: '5 min',
  },
  {
    id: 'ed77c916-c0f1-47b5-82d0-a3d09d08c09a',
    title: 'Visita virtual: qué revisar cuando ves una propiedad',
    excerpt:
      'Lista completa de aspectos técnicos y prácticos que debes inspeccionar cuidadosamente en una visita.',
    category: TipType.GUIDES,
    date: 'Nov 12, 2024',
    readTime: '6 min',
  },
  {
    id: '0f051846-ffc7-409e-8c18-f1af9cd2bb64',
    title: 'Inspecciona bien la propiedad',
    excerpt:
      'Verifica el estado de las instalaciones, humedad, grietas, electricidad y plomería. Visita en diferentes horarios para evaluar el ruido y actividad del barrio.',
    category: TipType.TIPS,
    date: 'Nov 18, 2024',
    readTime: '10 min',
  },
  {
    id: '55eead24-9a22-46c6-b64c-de0a1b4ce91e',
    title: 'Lee el contrato cuidadosamente',
    excerpt:
      'Entiende todos los términos, cláusulas de finalización, quién paga servicios, y qué se considera daño normal vs. daño que debes pagar.',
    category: TipType.LEGAL,
    date: 'Nov 18, 2024',
    readTime: '10 min',
  },
  {
    id: '75d83400-eb6a-4884-9c79-199b780e2cc1',
    title: 'Habla con vecinos',
    excerpt:
      'Pregunta a los vecinos sobre el propietario, la calidad del barrio, problemas comunes en el edificio y la confiabilidad del servicio de mantenimiento.',
    category: TipType.TIPS,
    date: 'Nov 18, 2024',
    readTime: '10 min',
  },
  {
    id: '9c2535da-120a-48d8-b1b2-5bbe254925f4',
    title: 'Verifica servicios e impuestos',
    excerpt:
      'Confirma qué servicios (agua, gas, internet) están incluidos. Pregunta por deudas de impuestos o expensas que el próximo inquilino podría heredar.',
    category: TipType.TIPS,
    date: 'Nov 18, 2024',
    readTime: '10 min',
  },
  {
    id: 'c3eca73b-0b5e-4ecb-8676-dfb317e683fc',
    title: 'Solicita referencias',
    excerpt:
      'Pide referencias de otros inquilinos que alquilaron la propiedad. Pregunta sobre la responsabilidad del dueño para mantenimiento y reparos.',
    category: TipType.CONTRACTS,
    date: 'Nov 18, 2024',
    readTime: '10 min',
  },
];
