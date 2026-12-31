import { TipComponent } from '@/components/features/Tip';
import { generatePageMetadata } from '@/lib/metadata';
import { getTipById } from '@/modules/content/presentation/getTipById.server';

interface TipPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: TipPageProps) {
  const { id } = await params;

  return generatePageMetadata({
    title: 'Tip inmobiliario | ReviUy',
    description: 'Consejos prácticos para alquilar y evaluar propiedades en Uruguay.',
    path: `/tips/${id}`,
  });
}

const Tip = async ({ params }: TipPageProps) => {
  const { id } = await params;

  return <TipComponent tip={getTipById(id)} />;
};

export default Tip;
