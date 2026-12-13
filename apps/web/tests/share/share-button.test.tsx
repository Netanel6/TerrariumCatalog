import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ShareButton } from '@/feature/plants/presentation/ShareButton';

const url = 'https://orstinyverse.web.app/catalog/macodes';

function setNavigator(patch: Record<string, unknown>) {
  Object.defineProperty(window.navigator, 'share', {
    configurable: true,
    value: patch.share,
  });
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: patch.clipboard,
  });
}

afterEach(() => {
  setNavigator({ share: undefined, clipboard: undefined });
});

describe('ShareButton', () => {
  it('opens the native share sheet with the plant title and link', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn();
    setNavigator({ share, clipboard: { writeText } });

    render(<ShareButton url={url} name="Macodes" />);
    fireEvent.click(screen.getByRole('button', { name: 'שיתוף Macodes' }));

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share).toHaveBeenCalledWith({
      title: 'Macodes',
      text: 'Macodes',
      url,
    });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('stays silent when the user cancels the share sheet', async () => {
    const abort = new DOMException('cancelled', 'AbortError');
    const share = vi.fn().mockRejectedValue(abort);
    const writeText = vi.fn();
    setNavigator({ share, clipboard: { writeText } });

    render(<ShareButton url={url} name="Macodes" />);
    fireEvent.click(screen.getByRole('button', { name: 'שיתוף Macodes' }));

    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('copies the link when the device has no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigator({ share: undefined, clipboard: { writeText } });

    render(<ShareButton url={url} name="Macodes" />);
    fireEvent.click(screen.getByRole('button', { name: 'שיתוף Macodes' }));

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('הקישור הועתק'),
    );
    expect(writeText).toHaveBeenCalledWith(url);
  });
});
