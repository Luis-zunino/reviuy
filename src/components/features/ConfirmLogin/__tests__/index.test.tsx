// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmLogin } from '..';

const { confirmMock } = vi.hoisted(() => ({ confirmMock: vi.fn() }));

vi.mock('@/shared/auth/auth-server-actions', () => ({ confirmEmailLoginServer: confirmMock }));

describe('ConfirmLogin', () => {
  const assign = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(globalThis, 'location', { writable: true, value: { assign } });
  });

  it('does not spend the link until the user confirms', async () => {
    confirmMock.mockResolvedValue({ path: '/profile' });
    render(<ConfirmLogin redirectTo="/profile" />);

    expect(confirmMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(confirmMock).toHaveBeenCalledExactlyOnceWith('/profile');
    expect(assign).toHaveBeenCalledWith('/profile');
  });

  it('shows the reason and offers another link when it fails', async () => {
    confirmMock.mockResolvedValue({ actionError: { code: 'INVALID_INPUT', message: 'Venció' } });
    render(<ConfirmLogin redirectTo="/profile" />);

    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Venció');
    expect(assign).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Pedir otro enlace' })).toHaveAttribute(
      'href',
      '/login?redirectTo=%2Fprofile'
    );
  });
});
