import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the EventPass navigation and sign-in view by default', () => {
    window.localStorage.clear();
    render(<App />);
    expect(screen.getByRole('link', { name: /eventpass/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /sign in to eventpass/i }),
    ).toBeInTheDocument();
  });
});
