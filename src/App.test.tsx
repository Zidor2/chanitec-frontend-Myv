import React from 'react';
import { render, screen } from '@testing-library/react';
jest.mock('jspdf', () => jest.fn());
import App from './App';

test('renders the Chanitec application shell', () => {
  render(<App />);
  expect(screen.getByText(/initialisation du serveur/i)).toBeInTheDocument();
});
