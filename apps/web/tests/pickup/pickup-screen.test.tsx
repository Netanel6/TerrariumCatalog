import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  decodeSiteContent,
  type SiteContent,
} from '@/core/content/SiteContent';
import { PickupScreen } from '@/feature/pickup/presentation/PickupScreen';

const WA_PHONE = '0525381565';
const WA_GREETING = 'שלום, אשמח לשמוע עוד';
const WA_LINK = `https://wa.me/972525381565?text=${encodeURIComponent(WA_GREETING)}`;

function content(raw: Record<string, unknown>): SiteContent {
  return decodeSiteContent({
    whatsappPhoneNumber: WA_PHONE,
    whatsappGreeting: WA_GREETING,
    ...raw,
  });
}

describe('PickupScreen', () => {
  it('shows titles, options and tips from the settings', () => {
    render(
      <PickupScreen
        content={content({
          pickupTitle: 'איסוף',
          pickupOptionsTitle: 'אפשרויות איסוף',
          pickupOptions: [
            { title: 'רמת גן', subtitle: 'בתיאום מראש', icon: 'pin' },
          ],
          goodToKnowTitle: 'טוב לדעת',
          goodToKnow: [
            { title: 'תמונה', subtitle: 'בקשו בפרטי', icon: 'photo' },
          ],
          pickupCallButton: 'דברו איתי בוואטסאפ',
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: 'איסוף' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'אפשרויות איסוף' }),
    ).toBeInTheDocument();
    expect(screen.getByText('רמת גן')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'טוב לדעת' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'דברו איתי בוואטסאפ' }),
    ).toHaveAttribute('href', WA_LINK);
  });

  it('renders nothing it was not given: no heading, no groups, no link', () => {
    render(<PickupScreen content={content({})} />);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
