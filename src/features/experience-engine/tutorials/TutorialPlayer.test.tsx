import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TutorialDefinition } from '../types/experience-engine.types';
import { TutorialPlayer } from './TutorialPlayer';

const tutorial: TutorialDefinition = {
  id: 'test-tutorial',
  title: 'Test tutorial',
  description: 'A tutorial for player tests.',
  category: 'Test',
  estimatedDurationMinutes: 1,
  applicableRoutes: [],
  version: 1,
  isDemo: false,
  steps: [
    { id: 'one', title: 'First step', body: 'First body.', type: 'information' },
    { id: 'two', title: 'Second step', body: 'Second body.', type: 'information' },
  ],
};

const openAndStart = () => {
  fireEvent.click(screen.getByRole('button', { name: /test tutorial/i }));
  expect(screen.getByRole('button', { name: 'Start tutorial' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Start tutorial' }));
};

describe('TutorialPlayer', () => {
  it('requires an explicit start and reports completion only after all steps', () => {
    render(<TutorialPlayer tutorials={[tutorial]} currentPath="/clients" onClose={jest.fn()} />);

    expect(screen.getByRole('heading', { name: 'Choose a tutorial' })).toBeInTheDocument();
    openAndStart();
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(screen.getByText('Tutorial completed.')).toBeInTheDocument();
    expect(screen.getByText('2 of 2 steps completed.')).toBeInTheDocument();
  });

  it('keeps a tutorial with skipped steps out of the completed state', () => {
    render(<TutorialPlayer tutorials={[tutorial]} currentPath="/clients" onClose={jest.fn()} />);

    openAndStart();
    fireEvent.click(screen.getByRole('button', { name: 'Skip step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(screen.getByText('Tutorial skipped and not marked as completed.')).toBeInTheDocument();
    expect(screen.getByText('1 step skipped.')).toBeInTheDocument();
  });

  it('records an explicit exit during playback as abandonment', () => {
    render(<TutorialPlayer tutorials={[tutorial]} currentPath="/clients" onClose={jest.fn()} />);

    openAndStart();
    fireEvent.click(screen.getByRole('button', { name: 'Exit tutorial' }));

    expect(screen.getByText('Tutorial exited before completion.')).toBeInTheDocument();
  });

  it('filters route-specific tutorials before offering them', () => {
    render(
      <TutorialPlayer
        tutorials={[{ ...tutorial, applicableRoutes: ['/quotes'] }]}
        currentPath="/clients"
        onClose={jest.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /test tutorial/i })).toBeNull();
    expect(screen.getByText('No tutorials are available for this page yet.')).toBeInTheDocument();
  });

  it('requires a missing target to be retried or skipped before continuing', () => {
    const targetedTutorial: TutorialDefinition = {
      ...tutorial,
      steps: [
        {
          id: 'targeted',
          title: 'Targeted step',
          body: 'This target does not exist.',
          type: 'information',
          target: {
            strategy: 'existing-id',
            selector: '#missing-tutorial-target',
            route: '/clients',
            reliability: 'high',
            score: 95,
            reason: 'Unique match.',
            status: 'unique',
            matchCount: 1,
            generatedAt: '2026-12-14T00:00:00.000Z',
            summary: { tag: 'button', role: 'button', text: null },
            fingerprint: 'button:body',
          },
        },
      ],
    };
    render(
      <TutorialPlayer tutorials={[targetedTutorial]} currentPath="/clients" onClose={jest.fn()} />
    );

    openAndStart();

    expect(screen.getByText('This step target is not available on the current page.'))
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finish' })).toBeDisabled();
  });

  it('exposes only the guided control and advances after its real click handler runs', async () => {
    const onAction = jest.fn();
    const guidedTutorial: TutorialDefinition = {
      ...tutorial,
      steps: [
        {
          id: 'click-save',
          title: 'Save the record',
          body: 'Click Save to submit this record.',
          type: 'interactive',
          target: {
            strategy: 'existing-id',
            selector: '#guided-save',
            route: '/clients',
            reliability: 'high',
            score: 95,
            reason: 'Unique ID.',
            status: 'unique',
            matchCount: 1,
            generatedAt: '2026-12-19T00:00:00.000Z',
            summary: { tag: 'button', role: 'button', text: null },
            fingerprint: 'button:form',
          },
        },
        { id: 'next', title: 'Next step', body: 'Continue.', type: 'information' },
      ],
    };

    render(
      <>
        <button id="guided-save" onClick={onAction}>Save</button>
        <button>Another control</button>
        <TutorialPlayer tutorials={[guidedTutorial]} currentPath="/clients" onClose={jest.fn()} />
      </>
    );

    openAndStart();

    expect(document.querySelectorAll('.cee-tutorial-blocker')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByText('Step 2 of 2')).toBeInTheDocument());
  });
});
