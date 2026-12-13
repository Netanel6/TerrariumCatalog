import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type {
  AboutContent,
  AboutRepository,
} from '@/feature/about/domain/AboutContent';
import { AboutScreen } from '@/feature/about/presentation/AboutScreen';

function repo(content: AboutContent): AboutRepository {
  return { load: vi.fn().mockResolvedValue(content) };
}

const BUCKET = 'orstinyverse.firebasestorage.app';

describe('AboutScreen', () => {
  beforeAll(() => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it('shows the gallery from the stored paths, and hides the bio when there is none', async () => {
    render(
      <AboutScreen
        repository={repo({
          photoPaths: [
            'landing/hero/a.jpg',
            'landing/hero/b.jpg',
            'landing/hero/c.jpg',
          ],
          bio: '',
        })}
        bucket={BUCKET}
      />,
    );
    expect(
      await screen.findByRole('heading', { name: 'אודות' }),
    ).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'גלריית תמונות' });
    expect(list.querySelectorAll('img')).toHaveLength(3);
    expect(list.querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent('landing/hero/a.jpg')),
    );
    expect(screen.queryByText('טוען…')).not.toBeInTheDocument();
  });

  it('shows the bio when the settings have one', async () => {
    render(
      <AboutScreen
        repository={repo({ photoPaths: [], bio: 'שלום, אני אור.' })}
        bucket={BUCKET}
      />,
    );
    expect(await screen.findByText('שלום, אני אור.')).toBeInTheDocument();
  });

  it('moves the active photo with the arrows', async () => {
    render(
      <AboutScreen
        repository={repo({ photoPaths: ['a.jpg', 'b.jpg', 'c.jpg'], bio: '' })}
        bucket={BUCKET}
      />,
    );
    await screen.findByRole('list', { name: 'גלריית תמונות' });
    const items = () =>
      Array.from(document.querySelectorAll('li[data-offset]'));
    expect(items()[0]).toHaveAttribute('data-offset', '0');
    fireEvent.click(screen.getByRole('button', { name: 'התמונה הבאה' }));
    await waitFor(() => expect(items()[1]).toHaveAttribute('data-offset', '0'));
  });

  it('shows the WhatsApp link', async () => {
    render(
      <AboutScreen
        repository={repo({ photoPaths: [], bio: '' })}
        bucket={BUCKET}
      />,
    );
    expect(
      await screen.findByRole('link', { name: 'דברו איתי בוואטסאפ' }),
    ).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/972525381565'),
    );
  });

  it('shows a message when the content cannot be loaded', async () => {
    const failing: AboutRepository = {
      load: vi.fn().mockRejectedValue(new Error('offline')),
    };
    render(<AboutScreen repository={failing} bucket={BUCKET} />);
    expect(await screen.findByText(/לא הצלחנו לטעון/)).toBeInTheDocument();
  });

  it('turns the side cards toward the centre card, as in the mockup', async () => {
    render(
      <AboutScreen
        repository={repo({ photoPaths: ['a.jpg', 'b.jpg', 'c.jpg'], bio: '' })}
        bucket={BUCKET}
      />,
    );
    await screen.findByRole('list', { name: 'גלריית תמונות' });
    const items = Array.from(
      document.querySelectorAll<HTMLElement>('li[data-offset]'),
    );
    const side = items.find((el) => el.dataset.offset === '1');
    expect(side?.style.transform).toContain('rotateY(28deg)');
    const other = items.find((el) => el.dataset.offset === '-1');
    expect(other?.style.transform).toContain('rotateY(-28deg)');
  });
});
