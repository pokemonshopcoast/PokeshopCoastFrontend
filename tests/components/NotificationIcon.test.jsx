import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import NotificationIcon from '@/components/account/NotificationIcon';

describe('<NotificationIcon />', () => {
  it('con fotos muestra hasta tres cartas; sin fotos, el ícono', () => {
    const images = ['a', 'b', 'c', 'd'].map((name) => `https://x.test/${name}.webp`);
    const { container, rerender } = render(<NotificationIcon event="claim_ready" images={images} />);
    expect(container.querySelectorAll('.notice-fan img')).toHaveLength(3);
    rerender(<NotificationIcon event="claim_ready" images={[]} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.notice-icon svg')).not.toBeNull();
    rerender(<NotificationIcon event="claim_ready" />);
    expect(container.querySelector('.notice-icon svg')).not.toBeNull();
  });
});
