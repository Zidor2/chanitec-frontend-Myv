import {
  buildSelectorCandidates,
  selectElement,
  validateSelector,
  validateSelectorRecord,
} from './selectorEngine';

describe('selectorEngine', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('prefers a unique existing ID', () => {
    document.body.innerHTML = '<button id="save-client">Enregistrer</button>';
    const record = selectElement(
      document.querySelector<HTMLButtonElement>('#save-client')!,
      '/clients',
      '2026-12-13T00:00:00.000Z'
    );

    expect(record.strategy).toBe('existing-id');
    expect(record.selector).toBe('#save-client');
    expect(record.status).toBe('unique');
    expect(record.reliability).toBe('high');
  });

  it('detects ambiguous accessible labels and does not mark them unique', () => {
    document.body.innerHTML = [
      '<button aria-label="Ouvrir client">A</button>',
      '<button aria-label="Ouvrir client">B</button>',
    ].join('');
    const element = document.querySelector('button')!;
    const ariaCandidate = buildSelectorCandidates(element).find(
      (candidate) => candidate.strategy === 'aria-label'
    )!;
    const record = validateSelector(element, ariaCandidate, '/clients');

    expect(record.matchCount).toBe(2);
    expect(record.status).toBe('ambiguous');
    expect(record.reliability).not.toBe('high');
  });

  it('reports missing records after a target is removed', () => {
    document.body.innerHTML = '<button id="temporary">Temporary</button>';
    const record = selectElement(document.querySelector('button')!, '/clients');
    document.querySelector('button')?.remove();

    expect(validateSelectorRecord(record)).toEqual({
      status: 'missing',
      matchCount: 0,
    });
  });

  it('does not store visible text or form control values', () => {
    document.body.innerHTML = [
      '<button id="contact">Contacter client@example.com</button>',
      '<input id="customer" value="Secret customer" />',
    ].join('');
    const contact = selectElement(document.querySelector('#contact')!, '/clients');
    const customer = selectElement(document.querySelector('#customer')!, '/clients');

    expect(contact.summary.text).toBeNull();
    expect(customer.summary.text).toBeNull();
    expect(JSON.stringify(contact)).not.toContain('client@example.com');
    expect(JSON.stringify(customer)).not.toContain('Secret customer');
  });

  it('resolves a text hash without exposing the original text', () => {
    document.body.innerHTML = '<button>Commande privée 7842</button>';
    const record = selectElement(document.querySelector('button')!, '/clients');

    expect(record.strategy).toBe('text-match');
    expect(record.selector).not.toContain('Commande privée 7842');
    expect(validateSelectorRecord(record).status).toBe('unique');
  });
});
