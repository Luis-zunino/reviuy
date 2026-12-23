import { Home } from '@/components/features/Home';
import { generatePageMetadata } from '@/lib/metadata';
import { getHomeHighlights } from '@/modules/property-reviews/presentation/getHomeHighlights.server';

// La home se sirve cacheada; los datos se actualizan como mucho cada 5 minutos.
export const revalidate = 300;

export const metadata = generatePageMetadata({
  title: 'Inicio | ReviUy',
  description: 'Bienvenido a ReviUy, la plataforma para evaluar y encontrar tu proximo hogar.',
  path: '/',
});

const RootPage = async () => {
  return <Home highlights={await getHomeHighlights()} />;
};

export default RootPage;
