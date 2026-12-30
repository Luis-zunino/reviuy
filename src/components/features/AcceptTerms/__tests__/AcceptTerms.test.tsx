// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AcceptTerms } from '../AcceptTerms';
import { LEGAL_TERMS_SECTIONS, CURRENT_TERMS_VERSION } from '@/constants/legal-terms.constant';
import { PagesUrls } from '@/enums';

const {
  locationAssignMock,
  getUserMock,
  acceptTermsMock,
  refreshSessionMock,
  signOutMock,
  authState,
} = vi.hoisted(() => ({
  locationAssignMock: vi.fn(),
  getUserMock: vi.fn(),
  acceptTermsMock: vi.fn(),
  refreshSessionMock: vi.fn(),
  signOutMock: vi.fn(),
  authState: { loading: false, isAuthenticated: true },
}));

vi.stubGlobal('location', { assign: locationAssignMock, href: '' });

// IntersectionObserver mock — must be a proper constructor
const mockObserve = vi.fn();
const mockDisconnect = vi.fn();
let intersectionCallback: (entries: { isIntersecting: boolean }[]) => void = () => {};

vi.stubGlobal(
  'IntersectionObserver',
  class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      intersectionCallback = callback;
    }
    observe = mockObserve;
    disconnect = mockDisconnect;
    unobserve = vi.fn();
  }
);

vi.mock('@/lib/supabase/client', () => ({
  supabaseClient: {
    auth: {
      getUser: getUserMock,
      refreshSession: refreshSessionMock,
    },
  },
}));

vi.mock('@/modules/profiles/presentation', () => ({
  acceptTermsAction: acceptTermsMock,
}));

vi.mock('@/components/providers/AuthProvider', () => ({
  useAuthContext: () => ({
    ...authState,
    signOut: signOutMock,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    dismiss: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('AcceptTerms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    intersectionCallback = () => {};
    Object.assign(authState, { loading: false, isAuthenticated: true });
    signOutMock.mockResolvedValue(undefined);
    vi.stubGlobal('location', { assign: locationAssignMock, href: '' });

    // Default: user has NOT accepted terms yet
    getUserMock.mockResolvedValue({
      data: {
        user: {
          id: 'user-1',
          app_metadata: {},
        },
      },
      error: null,
    });

    acceptTermsMock.mockResolvedValue({ success: true });
    refreshSessionMock.mockResolvedValue({ error: null });
  });

  it('renders summary and full terms text', async () => {
    render(<AcceptTerms />);

    // Wait for the guard check to complete
    await waitFor(() => {
      expect(screen.getByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    });

    // Check summary section titles are rendered (wrapped in <strong>)
    // Use getAllByText — titles appear both in summary and in full terms text
    for (const section of LEGAL_TERMS_SECTIONS) {
      const matches = screen.getAllByText(new RegExp(section.title, 'i'));
      expect(matches.length).toBeGreaterThanOrEqual(1);
    }

    // Check full terms text is rendered
    expect(screen.getByText(/1\. Aceptación/)).toBeInTheDocument();
    expect(screen.getByText(/6\. Responsabilidad Técnica y Fallas de Sistema/)).toBeInTheDocument();
  });

  it('has button disabled before scrolling to bottom', async () => {
    render(<AcceptTerms />);

    await waitFor(() => {
      expect(screen.getByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    });

    const button = screen.getByRole('button', { name: /aceptar y continuar/i });
    expect(button).toBeDisabled();
  });

  it('enables button when scrolled to bottom and accepting terms signs server-side and redirects', async () => {
    render(<AcceptTerms />);

    await waitFor(() => {
      expect(screen.getByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    });

    // Simulate scroll to bottom via IntersectionObserver
    intersectionCallback([{ isIntersecting: true }]);

    await waitFor(() => {
      const button = screen.getByRole('button', { name: /aceptar y continuar/i });
      expect(button).toBeDisabled();
    });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /aceptar y continuar/i }));

    await waitFor(() => {
      expect(acceptTermsMock).toHaveBeenCalledTimes(1);
      // El JWT se reemite con la metadata nueva antes de navegar (el middleware lee los claims)
      expect(refreshSessionMock).toHaveBeenCalledTimes(1);
      expect(locationAssignMock).toHaveBeenCalledWith(PagesUrls.HOME);
    });
  });

  it('shows error toast when the server action fails', async () => {
    const { toast } = await import('sonner');
    const toastError = vi.mocked(toast.error);
    acceptTermsMock.mockRejectedValue(new Error('Update failed'));

    render(<AcceptTerms />);

    await waitFor(() => {
      expect(screen.getByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    });

    // Simulate scroll to bottom
    intersectionCallback([{ isIntersecting: true }]);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /aceptar y continuar/i })).not.toBeDisabled();
    });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /aceptar y continuar/i }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith('Error al aceptar términos', expect.any(Object));
    });

    // Should NOT redirect
    expect(locationAssignMock).not.toHaveBeenCalledWith(PagesUrls.HOME);
  });

  it('does not redirect home when the session refresh fails after accepting', async () => {
    refreshSessionMock.mockResolvedValue({ error: new Error('refresh failed') });

    render(<AcceptTerms />);

    await waitFor(() => {
      expect(screen.getByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    });

    intersectionCallback([{ isIntersecting: true }]);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /aceptar y continuar/i })).not.toBeDisabled();
    });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /aceptar y continuar/i }));

    await waitFor(() => {
      expect(refreshSessionMock).toHaveBeenCalledTimes(1);
    });
    expect(locationAssignMock).not.toHaveBeenCalledWith(PagesUrls.HOME);
  });

  it('redirects to home if user already accepted the current terms version', async () => {
    getUserMock.mockResolvedValue({
      data: {
        user: {
          id: 'user-1',
          app_metadata: {
            terms_accepted_at: '2026-05-01T00:00:00.000Z',
            terms_version: CURRENT_TERMS_VERSION,
          },
        },
      },
      error: null,
    });

    render(<AcceptTerms />);

    await waitFor(() => {
      expect(locationAssignMock).toHaveBeenCalledWith(PagesUrls.HOME);
    });
    // Sin renovar el token, el middleware lo devolvería acá en loop.
    expect(refreshSessionMock).toHaveBeenCalledTimes(1);
  });

  it('stays on the page if the terms were accepted elsewhere but the refresh fails', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-1', app_metadata: { terms_version: CURRENT_TERMS_VERSION } } },
      error: null,
    });
    refreshSessionMock.mockResolvedValue({ error: new Error('refresh failed') });

    render(<AcceptTerms />);

    expect(await screen.findByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    expect(locationAssignMock).not.toHaveBeenCalled();
  });

  it('detects the scroll even if the session finishes loading after the user check', async () => {
    Object.assign(authState, { loading: true, isAuthenticated: false });
    const { rerender } = render(<AcceptTerms />);
    await act(async () => {});
    expect(mockObserve).not.toHaveBeenCalled();

    Object.assign(authState, { loading: false, isAuthenticated: true });
    rerender(<AcceptTerms />);

    expect(await screen.findByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    expect(mockObserve).toHaveBeenCalledTimes(1);
  });

  it('clears the error left by the action that redirected here', async () => {
    const { toast } = await import('sonner');

    render(<AcceptTerms />);

    expect(await screen.findByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    expect(toast.dismiss).toHaveBeenCalledWith();
  });

  it('links to the terms and the privacy policy', async () => {
    render(<AcceptTerms />);

    expect(await screen.findByRole('link', { name: 'Términos y Condiciones' })).toHaveAttribute(
      'href',
      PagesUrls.TERMS_AND_CONDITIONS
    );
    expect(screen.getByRole('link', { name: 'Política de Privacidad' })).toHaveAttribute(
      'href',
      PagesUrls.PRIVACY_POLICY
    );
  });

  it('lets the user sign out instead of accepting', async () => {
    render(<AcceptTerms />);

    await userEvent.click(await screen.findByRole('button', { name: /cerrar sesión/i }));

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(acceptTermsMock).not.toHaveBeenCalled();
  });

  it('stays on the page if the user accepted an outdated terms version', async () => {
    getUserMock.mockResolvedValue({
      data: {
        user: {
          id: 'user-1',
          app_metadata: { terms_accepted_at: '2025-01-01T00:00:00.000Z', terms_version: 'v0' },
        },
      },
      error: null,
    });

    render(<AcceptTerms />);

    await waitFor(() => {
      expect(screen.getByText('Aceptar Términos y Condiciones')).toBeInTheDocument();
    });
    expect(locationAssignMock).not.toHaveBeenCalled();
  });
});
