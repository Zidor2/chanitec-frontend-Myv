import React from 'react';
import { render, screen, within } from '@testing-library/react';
import TotalSection from './TotalSection';

const renderTotals = (remise = 0, hbc = 0) => render(
  <TotalSection
    totalSuppliesHT={100}
    totalLaborHT={50}
    totalHT={150}
    tva={24}
    totalTTC={174}
    remise={remise}
    hbc={hbc}
  />
);

describe('TotalSection', () => {
  it('hides zero remise and HBC rows and labels TVA with its rate', () => {
    renderTotals();
    const table = within(screen.getByRole('table', { name: 'totals table' }));

    expect(table.queryByText(/^Remise \(/)).not.toBeInTheDocument();
    expect(table.queryByText(/^HBC \(/)).not.toBeInTheDocument();
    expect(table.getByText('TVA (16%):')).toBeInTheDocument();
  });

  it('shows remise and HBC rows when their calculated amounts are non-zero', () => {
    renderTotals(10, 5);
    const table = within(screen.getByRole('table', { name: 'totals table' }));

    expect(table.getByText('Remise (10%):')).toBeInTheDocument();
    expect(table.getByText('HBC (5%):')).toBeInTheDocument();
  });
});
