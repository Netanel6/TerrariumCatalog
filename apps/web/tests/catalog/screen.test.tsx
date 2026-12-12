import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';
import { CatalogScreen } from '@/feature/catalog/presentation/list/CatalogScreen';
import { initialState } from '@/feature/catalog/presentation/list/CatalogModel';
import { appError } from '@/core/result/AppResult';
it('renders titles as text, native hrefs and typed refresh events', async () => {
  const event = vi.fn();
  const user = userEvent.setup();
  render(
    <CatalogScreen
      state={initialState(
        { ok: true, value: [{ id: 'x', title: '<script>unsafe</script>' }] },
        0,
      )}
      onEvent={event}
      hrefForItem={() => '/catalog/78'}
    />,
  );
  expect(screen.getByRole('link', { name: /<script>unsafe/ })).toHaveAttribute(
    'href',
    '/catalog/78',
  );
  expect(document.querySelector('script')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(event).toHaveBeenCalledWith({ type: 'refresh' });
});
it('shows safe expected error text and a Try again action when invalid data is not retryable', () => {
  render(
    <CatalogScreen
      state={initialState({ ok: false, error: appError('DECODING') }, 0)}
      onEvent={vi.fn()}
      hrefForItem={() => ''}
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('unexpected response');
  expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
});

it('offers a working Try again after a refresh fails with a non-retryable error', async () => {
  const event = vi.fn();
  const user = userEvent.setup();
  render(
    <CatalogScreen
      state={{
        uiState: {
          kind: 'data',
          items: [{ id: 'x', title: 'Kept' }],
          refresh: {
            kind: 'failed',
            error: appError('DECODING', 200),
            retryAt: 0,
          },
        },
      }}
      onEvent={event}
      hrefForItem={() => ''}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(event).toHaveBeenCalledWith({ type: 'retry' });
});

it('keeps Try again disabled until the server wait ends, then enables it', async () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(10_000);
    render(
      <CatalogScreen
        state={{
          uiState: {
            kind: 'data',
            items: [{ id: 'x', title: 'Kept' }],
            refresh: {
              kind: 'failed',
              error: appError('RATE_LIMITED', 429, 2),
              retryAt: 12_000,
            },
          },
        }}
        onEvent={vi.fn()}
        hrefForItem={() => ''}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Try again shortly' }),
    ).toBeDisabled();
    await act(async () => vi.advanceTimersByTime(1_999));
    expect(
      screen.getByRole('button', { name: 'Try again shortly' }),
    ).toBeDisabled();
    await act(async () => vi.advanceTimersByTime(1));
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  } finally {
    vi.useRealTimers();
  }
});
