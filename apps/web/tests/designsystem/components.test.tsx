import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/core/designsystem/Button';
import { Chip } from '@/core/designsystem/Chip';
import { Dialog } from '@/core/designsystem/Dialog';
import { IconButton } from '@/core/designsystem/IconButton';
import { Price, hasSalePrice } from '@/core/designsystem/Price';
import { Tag } from '@/core/designsystem/Tag';

describe('Button', () => {
  it('defaults to type button and the primary variant', () => {
    render(<Button>שלח</Button>);
    const button = screen.getByRole('button', { name: 'שלח' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toMatch(/primary/);
  });

  it('applies the ghost variant', () => {
    render(<Button variant="ghost">ביטול</Button>);
    expect(screen.getByRole('button', { name: 'ביטול' }).className).toMatch(
      /ghost/,
    );
  });

  it('does not fire clicks when disabled', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        לא זמין
      </Button>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'לא זמין' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Chip', () => {
  it('reports its selected state with aria-pressed', () => {
    const { rerender } = render(<Chip selected={false}>מיניאטוריים</Chip>);
    expect(screen.getByRole('button', { name: 'מיניאטוריים' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    rerender(<Chip selected>מיניאטוריים</Chip>);
    expect(screen.getByRole('button', { name: 'מיניאטוריים' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

describe('Tag', () => {
  it('exposes its tone for styling and tests', () => {
    render(<Tag tone="sale">מבצע</Tag>);
    expect(screen.getByText('מבצע')).toHaveAttribute('data-tone', 'sale');
  });
});

describe('Price', () => {
  it('hasSalePrice accepts only a discount below the regular price', () => {
    expect(hasSalePrice(100, 80)).toBe(true);
    expect(hasSalePrice(100, 100)).toBe(false);
    expect(hasSalePrice(100, 120)).toBe(false);
    expect(hasSalePrice(100, undefined)).toBe(false);
  });

  it('shows one price when there is no sale', () => {
    const { container } = render(<Price price={120} />);
    expect(container).toHaveTextContent('120');
    expect(container.querySelector('s')).toBeNull();
  });

  it('shows the sale price and the struck-through regular price', () => {
    const { container } = render(<Price price={120} salePrice={90} />);
    expect(container).toHaveTextContent('90');
    expect(container.querySelector('s')).toHaveTextContent('120');
    expect(screen.getByText('מחיר מבצע')).toBeInTheDocument();
  });

  it('ignores a sale price that is not lower', () => {
    const { container } = render(<Price price={120} salePrice={150} />);
    expect(container.querySelector('s')).toBeNull();
  });
});

describe('IconButton', () => {
  it('requires a label and uses it as the accessible name', () => {
    render(<IconButton label="סגירה">×</IconButton>);
    expect(screen.getByRole('button', { name: 'סגירה' })).toBeInTheDocument();
  });
});

function DialogHarness({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        פתיחה
      </button>
      <Dialog
        open={open}
        title="אישור"
        onClose={() => {
          onClose();
          setOpen(false);
        }}
      >
        <button type="button">ביטול</button>
        <button type="button">אישור פעולה</button>
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('renders nothing while closed', () => {
    render(
      <Dialog open={false} title="אישור" onClose={() => {}}>
        x
      </Dialog>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is a labelled modal and moves focus inside on open', () => {
    render(<DialogHarness onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'פתיחה' }));
    const dialog = screen.getByRole('dialog', { name: 'אישור' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('wraps Tab from the last control to the first and Shift+Tab back', () => {
    render(<DialogHarness onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'פתיחה' }));
    const first = screen.getByRole('button', { name: 'ביטול' });
    const last = screen.getByRole('button', { name: 'אישור פעולה' });

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('closes on Escape and returns focus to the opener', () => {
    const onClose = vi.fn();
    render(<DialogHarness onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'פתיחה' });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
