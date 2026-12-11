import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Badge } from '../src/components/ui/Badge';
import { Button } from '../src/components/ui/Button';
import { EmptyState } from '../src/components/ui/EmptyState';
import { ErrorBanner } from '../src/components/ui/ErrorBanner';
import { Input } from '../src/components/ui/Input';
import { LoadingSkeleton } from '../src/components/ui/LoadingSkeleton';
import { LoadingSpinner } from '../src/components/ui/LoadingSpinner';
import { Modal } from '../src/components/ui/Modal';
import { formatCurrency } from '../src/utils/formatters';

describe('Reusable UI Components', () => {
  it('renders Button loading/disabled state and Badge variants', () => {
    render(
      <div>
        <Button isLoading>Saving</Button>
        <Badge variant="success">CONFIRMED</Badge>
      </div>,
    );

    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument();
  });

  it('renders Input error accessibility attributes', () => {
    render(<Input label="Event Name" error="Name is required" required />);
    const input = screen.getByLabelText(/event name/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Name is required');
  });

  it('supports closing Modal via close button and Escape key', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Modal isOpen onClose={onClose} title="Confirm Action">
        <p>Modal content</p>
      </Modal>,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /close modal/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders LoadingSpinner, LoadingSkeleton, EmptyState, and ErrorBanner retry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <div>
        <LoadingSpinner label="Spinning" />
        <LoadingSkeleton lines={2} />
        <EmptyState title="No items" description="Try adjusting filters." />
        <ErrorBanner message="Failed to load" onRetry={onRetry} />
      </div>,
    );

    expect(screen.getByRole('status', { name: 'Spinning' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading content' })).toBeInTheDocument();
    expect(screen.getByText('No items')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('formats prices in Indian Rupees using en-IN grouping', () => {
    expect(formatCurrency(50)).toBe('₹50.00');
    expect(formatCurrency('1499')).toBe('₹1,499.00');
    expect(formatCurrency(100000)).toBe('₹1,00,000.00');
    expect(formatCurrency(0)).toBe('₹0.00');
  });
});
