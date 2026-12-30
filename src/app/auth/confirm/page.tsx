import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ConfirmLogin } from '@/components/features/ConfirmLogin';
import { PagesUrls } from '@/enums';
import { generatePageMetadata } from '@/lib/metadata';
import { LOGIN_TOKEN_COOKIE } from '@/shared/auth/login-token-cookie.constant';
import { withRedirectTo } from '@/shared/auth/redirect-path.util';

export const metadata = generatePageMetadata({
  title: 'Confirmar ingreso | ReviUy',
  description: 'Confirmá tu ingreso a ReviUy.',
  path: PagesUrls.CONFIRM_LOGIN,
  noIndex: true,
});

const ConfirmLoginPage = async ({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) => {
  const { redirectTo } = await searchParams;
  const cookieStore = await cookies();

  if (!cookieStore.has(LOGIN_TOKEN_COOKIE)) {
    redirect(withRedirectTo(`${PagesUrls.LOGIN}?error=expired`, redirectTo));
  }

  return (
    <div className="min-h-screen bg-fog dark:bg-reviuy-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-96 rounded-2xl border border-reviuy-gray-200/70 dark:border-reviuy-gray-700 bg-canvas-white dark:bg-reviuy-gray-800 p-8">
        <ConfirmLogin redirectTo={typeof redirectTo === 'string' ? redirectTo : undefined} />
      </div>
    </div>
  );
};

export default ConfirmLoginPage;
