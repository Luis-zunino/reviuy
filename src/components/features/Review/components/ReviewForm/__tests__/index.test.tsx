// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import type { FormReviewSchema } from '@/schemas/review.schema';
import { ReviewForm } from '../index';
import type { ReviewFormProps } from '../types';

vi.mock('@/components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ isAuthenticated: true }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn(), push: vi.fn() }) }));
vi.mock('../../FirstForm', () => ({ FirstForm: () => <input aria-label="Título" /> }));
vi.mock('../../SecondForm', () => ({ SecondForm: () => null }));
vi.mock('../../ThirdForm', () => ({ ThirdForm: () => null }));

const Harness = (props: Partial<ReviewFormProps>) => {
  const form = useForm<FormReviewSchema, undefined, FormReviewSchema>();
  return (
    <ReviewForm
      {...({
        form,
        handleSubmit: form.handleSubmit,
        onSubmit: vi.fn(),
      } as unknown as ReviewFormProps)}
      isSubmitting={false}
      {...props}
    />
  );
};

describe('ReviewForm', () => {
  it('muestra un error en lugar de un formulario vacío si la reseña no cargó', () => {
    render(<Harness isError />);

    expect(screen.getByText('No pudimos cargar la reseña')).toBeInTheDocument();
    expect(screen.queryByLabelText('Título')).not.toBeInTheDocument();
  });

  it('bloquea los campos solo mientras guarda', () => {
    const { rerender } = render(<Harness />);
    expect(screen.getByLabelText('Título')).toBeEnabled();

    rerender(<Harness isSubmitting />);
    expect(screen.getByLabelText('Título')).toBeDisabled();
  });
});
