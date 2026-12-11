import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AdminEventTable } from '../src/components/admin/AdminEventTable';
import { AddSeatsModal } from '../src/components/admin/AddSeatsModal';
import { MemoryRouter } from 'react-router-dom';
import {
  EventFilters,
  INITIAL_EVENT_FILTERS,
} from '../src/components/events/EventFilters';
import { AnimatedContent } from '../src/components/reactbits/AnimatedContent';
import { ClickSpark } from '../src/components/reactbits/ClickSpark';
import { GradientText } from '../src/components/reactbits/GradientText';
import { ShinyText } from '../src/components/reactbits/ShinyText';
import { SpotlightCard } from '../src/components/reactbits/SpotlightCard';
import { StarBorder } from '../src/components/reactbits/StarBorder';
import { Modal } from '../src/components/ui/Modal';
import { ToastProvider } from '../src/context/ToastContext';
import type { EventItem } from '../src/types/event';

const SAMPLE_EVENT: EventItem = {
  id: 'evt-10',
  event_code: 'EVT-10',
  name: 'Jazz Evening',
  venue: 'Blue Note Hall',
  category: 'concert',
  event_date: '2027-06-15T19:00:00Z',
  ticket_price: '45.00',
  available_seats: 20,
  is_active: true,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

describe('UI Enhancements', () => {
  it('supports quick topic filter pills and active filter removal chips', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const { rerender } = render(
      <EventFilters
        filters={INITIAL_EVENT_FILTERS}
        categories={['concert', 'conference']}
        validationError={null}
        onChange={onChange}
        onReset={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'concert' }));
    expect(onChange).toHaveBeenCalledWith({
      ...INITIAL_EVENT_FILTERS,
      category: 'concert',
    });

    rerender(
      <EventFilters
        filters={{ ...INITIAL_EVENT_FILTERS, category: 'concert' }}
        categories={['concert', 'conference']}
        validationError={null}
        onChange={onChange}
        onReset={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /remove category: concert/i }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...INITIAL_EVENT_FILTERS,
      category: '',
    });
  });

  it('displays projected seat capacity preview in AddSeatsModal', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <AddSeatsModal
          event={SAMPLE_EVENT}
          isOpen
          onClose={vi.fn()}
          onSeatsAdded={vi.fn()}
        />
      </ToastProvider>,
    );

    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();

    const input = screen.getByLabelText(/seats to add/i);
    await user.clear(input);
    await user.type(input, '5');
    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('renders React Bits GradientText and ShinyText cleanly', () => {
    render(
      <div>
        <GradientText>Live Events</GradientText>
        <ShinyText>Instant Locking</ShinyText>
      </div>,
    );
    expect(screen.getByText('Live Events')).toBeInTheDocument();
    expect(screen.getByText('Instant Locking')).toBeInTheDocument();
  });

  it('renders ClickSpark overlay cleanly without blocking child interactions', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    const { container } = render(
      <ClickSpark sparkColor={['#4F46E5', '#0D9488']} sparkCount={8} duration={400}>
        <button type="button" onClick={handleClick}>
          Spark Target
        </button>
      </ClickSpark>,
    );

    const canvas = container.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas).toHaveClass('pointer-events-none');

    await user.click(screen.getByRole('button', { name: 'Spark Target' }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders AnimatedContent wrapper with direction, scale, and className', () => {
    render(
      <AnimatedContent
        distance={24}
        direction="vertical"
        duration={0.45}
        delay={0.05}
        scale={0.98}
        className="animated-test-card"
      >
        <div>Revealed Event Card</div>
      </AnimatedContent>,
    );

    const cardText = screen.getByText('Revealed Event Card');
    expect(cardText).toBeInTheDocument();
    expect(cardText.parentElement).toHaveClass('animated-test-card');
  });

  it('uses React Bits dark surfaces for SpotlightCard and StarBorder', () => {
    const { container } = render(
      <div>
        <SpotlightCard data-testid="dark-spotlight">Dark Event Card</SpotlightCard>
        <StarBorder>
          <span>Neon Action</span>
        </StarBorder>
      </div>,
    );

    const card = screen.getByTestId('dark-spotlight');
    expect(card.className).toContain('bg-[#0d071b]');
    expect(card.className).toContain('border-[#271e37]');
    expect(container.querySelector('.bg-\\[\\#0d071b\\]')).toBeInTheDocument();
  });

  it('standardizes Modal sizes, StarBorder inline-flex alignment, and AdminEventTable tablet grid', () => {
    const { container } = render(
      <MemoryRouter>
        <div>
          <StarBorder data-testid="star-wrapper" className="w-full">
            <span>Submit</span>
          </StarBorder>
          <Modal isOpen onClose={vi.fn()} title="Wide Form" size="lg">
            <p>Form fields</p>
          </Modal>
          <AdminEventTable
            events={[SAMPLE_EVENT]}
            onEdit={vi.fn()}
            onAddSeats={vi.fn()}
            onDelete={vi.fn()}
          />
        </div>
      </MemoryRouter>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('max-w-2xl');
    expect(container.querySelector('.inline-flex.overflow-hidden.rounded-xl')).toBeInTheDocument();
    expect(container.querySelector('.md\\:grid-cols-2.lg\\:hidden')).toBeInTheDocument();
  });
});
