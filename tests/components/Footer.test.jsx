import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Footer from '@/components/layout/Footer';

it('el pie cierra con la firma del estudio, en otra pestaña', () => {
  render(<Footer year={2027} />);
  const links = screen.getAllByRole('link');
  const signature = screen.getByRole('link', { name: 'Powered by Black Rabbit' });
  expect(links.at(-1)).toBe(signature);
  expect(signature).toHaveAttribute('href', 'https://blackrabbit.com.ar');
  expect(signature).toHaveAttribute('target', '_blank');
  expect(signature).toHaveAttribute('rel', 'noopener');
});
