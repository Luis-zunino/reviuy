'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Building2,
  HelpCircle,
  Lightbulb,
  Map,
  Menu,
  UserRoundCog,
  FilePenLine,
  LogOut,
  Contact,
} from 'lucide-react';
import { PagesUrls } from '@/enums';
import { Logo } from './components/Logo';
import { withRedirectTo } from '@/shared/auth/redirect-path.util';
import { useNavBar } from './hooks';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NavBarItem } from './components/NavBarItem';
import { cn } from '@/lib/utils/cn';
import { ThemeToggle } from '@/components/common/ThemeToggle';

export const NavBar = () => {
  const { isAuthenticated, opacity, signOut, sharedStyles, isOpen, setIsOpen } = useNavBar();
  const pathname = usePathname();

  return (
    <nav
      className={cn(
        'sticky top-0 z-50 transition-all duration-300',
        opacity > 0 && 'bg-background/80 border-b border-border/50'
      )}
      style={{
        backdropFilter: opacity > 0 && opacity < 1 ? 'blur(8px)' : 'none',
      }}
      data-opacity={opacity}
    >
      <div className="xl:mx-40 mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Logo />
          <div className="hidden md:flex items-center gap-6">
            <Link href={PagesUrls.EXPLORE_REVIEWS} className={sharedStyles}>
              Explorar
            </Link>

            <Link href={PagesUrls.REAL_ESTATE} className={sharedStyles}>
              Inmobiliarias
            </Link>

            <Link href={PagesUrls.TIPS} className={sharedStyles}>
              Tips
            </Link>

            <Link href={PagesUrls.FAQ} className={sharedStyles}>
              FAQ
            </Link>
          </div>
          <div className="flex gap-2 items-center">
            <ThemeToggle />
            <Link href={PagesUrls.REVIEW_CREATE} className={cn(sharedStyles, 'hidden md:flex')}>
              <FilePenLine className="size-4" />
              Escribir reseña
            </Link>
            <DropdownMenu modal={false} open={isOpen} onOpenChange={setIsOpen}>
              <DropdownMenuTrigger asChild className="h-8 hover:cursor-pointer">
                <button type="button" className={sharedStyles} aria-label="Abrir menú principal">
                  <Menu className="size-6" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48"
                onClick={() => {
                  setIsOpen(false);
                }}
              >
                <NavBarItem pageUrl={PagesUrls.HOME} icon={Home} label="Inicio" />
                <NavBarItem
                  pageUrl={PagesUrls.EXPLORE_REVIEWS}
                  icon={Map}
                  label="Explorar reseñas"
                />
                <NavBarItem
                  pageUrl={PagesUrls.REAL_ESTATE}
                  icon={Building2}
                  label="Inmobiliarias"
                />
                <NavBarItem pageUrl={PagesUrls.TIPS} icon={Lightbulb} label="Tips" />
                <NavBarItem pageUrl={PagesUrls.FAQ} icon={HelpCircle} label="FAQ" />
                <NavBarItem
                  pageUrl={PagesUrls.REVIEW_CREATE}
                  icon={FilePenLine}
                  label="Escribir reseña"
                />
                {isAuthenticated ? (
                  <>
                    <NavBarItem
                      pageUrl={PagesUrls.CONTACT}
                      icon={Contact}
                      label="Contáctanos"
                      showInDesktop={true}
                    />
                    <NavBarItem
                      pageUrl={PagesUrls.PROFILE}
                      icon={UserRoundCog}
                      label="Perfil"
                      showInDesktop={true}
                    />
                    <NavBarItem
                      variant="destructive"
                      icon={LogOut}
                      onClick={signOut}
                      label="Cerrar sesión"
                      showInDesktop={true}
                    />
                  </>
                ) : (
                  <NavBarItem
                    pageUrl={withRedirectTo(PagesUrls.LOGIN, pathname)}
                    icon={UserRoundCog}
                    label="Iniciar sesión"
                    showInDesktop={true}
                  />
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
};
