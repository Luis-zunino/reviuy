// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentType, TipType, type Tip } from '@/types/article';
import { TipComponent } from '../index';

const { pageWithSidebarMock } = vi.hoisted(() => ({
  pageWithSidebarMock: vi.fn(),
}));

vi.mock('@/components/common', () => ({
  PageWithSidebar: ({
    children,
    ...props
  }: { children: React.ReactNode } & Record<string, unknown>) => {
    pageWithSidebarMock(props);
    return <div>{children}</div>;
  },
}));

describe('TipComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza contenido rich cuando tip existe', () => {
    const tip: Tip = {
      id: 'tip-1',
      title: 'Consejo de seguridad',
      excerpt: 'Extracto',
      category: TipType.SECURITY,
      date: 'Nov 25, 2024',
      readTime: '5 min',
      content: [
        [
          { type: ContentType.H2, text: 'Protege tu contrato' },
          { type: ContentType.P, text: 'Lee cada clausula antes de firmar.' },
        ],
      ],
    };

    render(<TipComponent tip={tip} />);

    expect(screen.getByText('Protege tu contrato')).toBeInTheDocument();
    expect(screen.getByText('Lee cada clausula antes de firmar.')).toBeInTheDocument();
    expect(pageWithSidebarMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Consejo de seguridad', isError: false })
    );
  });

  it('marca error cuando no hay tip', () => {
    render(<TipComponent />);

    expect(pageWithSidebarMock).toHaveBeenCalledWith(expect.objectContaining({ isError: true }));
  });
});
