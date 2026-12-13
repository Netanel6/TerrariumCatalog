import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  PickupContent,
  PickupRepository,
} from '@/feature/pickup/domain/PickupContent';
import { PickupScreen } from '@/feature/pickup/presentation/PickupScreen';

function repo(content: PickupContent): PickupRepository {
  return { load: vi.fn().mockResolvedValue(content) };
}

describe('PickupScreen', () => {
  it('shows options and tips from the settings', async () => {
    render(
      <PickupScreen
        repository={repo({
          options: [{ title: 'רמת גן', subtitle: 'בתיאום מראש', icon: 'pin' }],
          goodToKnow: [
            {
              title: 'תמונה לפני האיסוף',
              subtitle: 'בקשו בפרטי',
              icon: 'photo',
            },
          ],
        })}
      />,
    );
    expect(
      await screen.findByRole('heading', { name: 'אפשרויות איסוף' }),
    ).toBeInTheDocument();
    expect(screen.getByText('רמת גן')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'טוב לדעת' }),
    ).toBeInTheDocument();
  });

  it('hides a group that has no items', async () => {
    render(<PickupScreen repository={repo({ options: [], goodToKnow: [] })} />);
    await screen.findByRole('heading', { name: 'איסוף' });
    expect(
      screen.queryByRole('heading', { name: 'אפשרויות איסוף' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'טוב לדעת' }),
    ).not.toBeInTheDocument();
  });
});
