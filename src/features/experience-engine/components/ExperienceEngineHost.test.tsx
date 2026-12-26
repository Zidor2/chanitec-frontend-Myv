import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ExperienceEngineHost } from './ExperienceEngineHost';

const renderHost = (enabled = true, isSudo = false) => render(
  <React.StrictMode>
    <MemoryRouter initialEntries={['/clients']}>
      <ExperienceEngineHost enabled={enabled} isAdmin={false} isSudo={isSudo} />
    </MemoryRouter>
  </React.StrictMode>
);

const getShadowRoot = () =>
  document.querySelector('[data-chanitec-experience-engine]')?.shadowRoot ?? null;

describe('ExperienceEngineHost', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = jest.fn();
  });

  it('remains inert while disabled', () => {
    const { unmount } = renderHost(false);

    expect(getShadowRoot()).toBeNull();
    unmount();
  });

  it('mounts the launcher, opens the prototype, and closes with Escape', async () => {
    const { unmount } = renderHost();
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());
    expect(document.querySelectorAll('[data-chanitec-experience-engine]')).toHaveLength(1);

    const shadowRoot = getShadowRoot();
    const launcher = shadowRoot?.querySelector<HTMLButtonElement>('.cee-launcher');
    expect(launcher).not.toBeNull();

    fireEvent.click(launcher!);
    expect(shadowRoot?.querySelector('[role="dialog"]')).toBeNull();
    expect(shadowRoot?.querySelector('.cee-backdrop--selection')).not.toBeNull();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(shadowRoot?.querySelector('[role="dialog"]')).toBeNull());

    unmount();
    expect(getShadowRoot()).toBeNull();
  });

  it('opens tutorials separately and starts only after an explicit selection', async () => {
    const { unmount } = renderHost();
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());

    const shadowRoot = getShadowRoot()!;
    fireEvent.click(shadowRoot.querySelector<HTMLButtonElement>('.cee-tutorial-launcher')!);
    expect(shadowRoot.querySelector('[role="dialog"]')?.textContent)
      .toContain('Choose a tutorial');
    expect(shadowRoot.querySelector('.cee-backdrop--selection')).toBeNull();

    fireEvent.click(shadowRoot.querySelector<HTMLButtonElement>('.cee-tutorial-card')!);
    expect(shadowRoot.textContent).toContain('Start tutorial');
    expect(shadowRoot.textContent).not.toContain('Step 1 of 2');

    fireEvent.click(
      Array.from(shadowRoot.querySelectorAll<HTMLButtonElement>('button'))
        .find((button) => button.textContent === 'Start tutorial')!
    );
    expect(shadowRoot.textContent).toContain('Step 1 of 3');
    expect(global.fetch).not.toHaveBeenCalled();

    unmount();
  });

  it('selects an existing business element without invoking its click handler', async () => {
    const businessClick = jest.fn();
    const businessButton = document.createElement('button');
    businessButton.id = 'client-save';
    businessButton.textContent = 'Enregistrer';
    businessButton.addEventListener('click', businessClick);
    document.body.appendChild(businessButton);
    const { unmount } = renderHost();
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());

    const shadowRoot = getShadowRoot();
    fireEvent.click(shadowRoot!.querySelector<HTMLButtonElement>('.cee-launcher')!);
    fireEvent.mouseMove(businessButton);
    fireEvent.click(businessButton);

    expect(businessClick).not.toHaveBeenCalled();
    expect(shadowRoot!.textContent).toContain('Ajouter un commentaire');
    expect(shadowRoot!.querySelector('#cee-feedback-comment')).not.toBeNull();

    unmount();
    businessButton.remove();
  });

  it('submits feedback for the selected element to the API', async () => {
    localStorage.setItem('auth_token', 'test-token');
    (global.fetch as jest.Mock).mockImplementation((_url, options?: RequestInit) => {
      if (!options?.method || options.method === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [],
        });
      }
      return Promise.resolve({
        ok: true,
        status: 201,
        json: async () => ({
          id: 1,
          userId: 1,
          route: '/clients',
          selector: { selector: '#feedback-target' },
          comment: 'Je souhaite un libellé plus clair.',
          status: false,
          createdAt: '2026-12-13T00:00:00.000Z',
        }),
      });
    });
    const businessButton = document.createElement('button');
    businessButton.id = 'feedback-target';
    businessButton.textContent = 'Modifier';
    document.body.appendChild(businessButton);
    const { unmount } = renderHost();
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());

    const shadowRoot = getShadowRoot()!;
    fireEvent.click(shadowRoot.querySelector<HTMLButtonElement>('.cee-launcher')!);
    fireEvent.click(businessButton);

    const comment = shadowRoot.querySelector<HTMLTextAreaElement>('#cee-feedback-comment');
    fireEvent.change(comment!, { target: { value: 'Je souhaite un libellé plus clair.' } });
    fireEvent.submit(shadowRoot.querySelector('form.cee-feedback')!);

    await waitFor(() => expect(shadowRoot.querySelector('.cee-pin-marker')).not.toBeNull());
    expect(shadowRoot.querySelector('.cee-feedback-pin')).toBeNull();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/experience/feedback'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
      })
    );
    const request = (global.fetch as jest.Mock).mock.calls.find(
      ([, options]) => options?.method === 'POST'
    )[1] as RequestInit;
    expect(JSON.parse(request.body as string)).toMatchObject({
      comment: 'Je souhaite un libellé plus clair.',
      route: '/clients',
      selector: { selector: '#feedback-target' },
    });

    unmount();
    businessButton.remove();
  });

  it('cancels selection without saving feedback', async () => {
    const businessButton = document.createElement('button');
    businessButton.id = 'cancel-target';
    businessButton.textContent = 'Annuler le test';
    document.body.appendChild(businessButton);
    const { unmount } = renderHost();
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());

    const shadowRoot = getShadowRoot()!;
    fireEvent.click(shadowRoot.querySelector<HTMLButtonElement>('.cee-launcher')!);
    fireEvent.click(businessButton);
    fireEvent.click(shadowRoot.querySelector<HTMLButtonElement>('.cee-secondary')!);

    expect(shadowRoot.querySelector('[role="dialog"]')).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();

    unmount();
    businessButton.remove();
  });

  it('renders route feedback as a CEE-only pin and updates its status', async () => {
    const target = document.createElement('button');
    target.id = 'existing-feedback';
    target.textContent = 'Cible';
    document.body.appendChild(target);
    localStorage.setItem('auth_token', 'test-token');
    const record = {
      id: 8,
      userId: 1,
      route: '/clients',
      selector: {
        strategy: 'existing-id',
        selector: '#existing-feedback',
        route: '/clients',
        reliability: 'high',
        score: 95,
        reason: 'Unique match.',
        status: 'unique',
        matchCount: 1,
        generatedAt: '2026-12-13T00:00:00.000Z',
        summary: { tag: 'button', role: 'button', text: null },
        fingerprint: 'button:body',
      },
      comment: 'Rendre ce bouton plus visible.',
      status: false,
      createdAt: '2026-12-13T00:00:00.000Z',
    };
    (global.fetch as jest.Mock).mockImplementation((_url, options?: RequestInit) =>
      Promise.resolve({
        ok: true,
        status: options?.method === 'PATCH' ? 200 : 200,
        json: async () => options?.method === 'PATCH'
          ? { ...record, status: true }
          : [record],
      })
    );

    const { unmount } = renderHost();
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());
    expect(getShadowRoot()!.querySelector('.cee-feedback-pin')).toBeNull();

    fireEvent.click(getShadowRoot()!.querySelector<HTMLButtonElement>('.cee-launcher')!);
    await waitFor(() =>
      expect(getShadowRoot()!.querySelector('.cee-pin-marker')).not.toBeNull()
    );
    expect(getShadowRoot()!.querySelector('.cee-pin-marker--done')).toBeNull();
    expect(getShadowRoot()!.querySelector('.cee-feedback-pin')).toBeNull();

    fireEvent.click(getShadowRoot()!.querySelector<HTMLButtonElement>('.cee-pin-marker')!);
    expect(getShadowRoot()!.querySelector('.cee-feedback-pin')).not.toBeNull();

    const checkbox = getShadowRoot()!.querySelector<HTMLInputElement>(
      '.cee-feedback-pin input[type="checkbox"]'
    )!;
    fireEvent.click(checkbox);
    await waitFor(() =>
      expect(getShadowRoot()!.querySelector('.cee-pin-marker--done')).not.toBeNull()
    );
    expect(getShadowRoot()!.querySelector('.cee-pin-marker--done')!.textContent).toBe('✓');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/experience/feedback/8/status'),
      expect.objectContaining({ method: 'PATCH' })
    );

    unmount();
    target.remove();
  });

  it('lets sudo see and update multiple users’ comments on the same element', async () => {
    const target = document.createElement('button');
    target.id = 'shared-feedback-target';
    document.body.appendChild(target);
    localStorage.setItem('auth_token', 'test-token');
    const records = [
      { id: 8, userId: 1, comment: 'Premier commentaire', status: false },
      { id: 9, userId: 2, comment: 'Deuxième commentaire', status: false },
    ].map((record) => ({
      ...record,
      route: '/clients',
      selector: { strategy: 'existing-id', selector: '#shared-feedback-target' },
      createdAt: '2026-12-13T00:00:00.000Z',
    }));
    (global.fetch as jest.Mock).mockImplementation((_url, options?: RequestInit) =>
      Promise.resolve({
        ok: true,
        json: async () => options?.method === 'PATCH'
          ? { ...records[1], status: true }
          : records,
      })
    );

    const { unmount } = renderHost(true, true);
    await waitFor(() => expect(getShadowRoot()).not.toBeNull());
    fireEvent.click(getShadowRoot()!.querySelector<HTMLButtonElement>('.cee-launcher')!);
    await waitFor(() => expect(getShadowRoot()!.querySelector('.cee-pin-marker')).not.toBeNull());
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/experience/feedback/all?route=%2Fclients'),
      expect.any(Object)
    );
    expect(getShadowRoot()!.querySelectorAll('.cee-pin-marker')).toHaveLength(1);
    fireEvent.click(getShadowRoot()!.querySelector<HTMLButtonElement>('.cee-pin-marker')!);
    expect(getShadowRoot()!.textContent).toContain('Premier commentaire');
    expect(getShadowRoot()!.textContent).toContain('Deuxième commentaire');
    const checkboxes = getShadowRoot()!.querySelectorAll<HTMLInputElement>('.cee-feedback-pin input');
    fireEvent.click(checkboxes[1]);
    await waitFor(() => expect(checkboxes[1].checked).toBe(true));
    expect(checkboxes[0].checked).toBe(false);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/experience/feedback/9/status'),
      expect.objectContaining({ method: 'PATCH' })
    );

    unmount();
    target.remove();
  });
});
