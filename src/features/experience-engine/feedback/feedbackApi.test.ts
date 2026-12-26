import { listRouteFeedback } from './feedbackApi';

describe('listRouteFeedback', () => {
  beforeEach(() => {
    localStorage.setItem('auth_token', 'test-token');
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    } as Response);
  });

  afterEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('asks for all page comments for Sudo', async () => {
    await listRouteFeedback('/items', true);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/experience/feedback/all?route=%2Fitems&limit=100'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer test-token' },
      })
    );
  });

  it('keeps ordinary feedback loading scoped to its existing route endpoint', async () => {
    await listRouteFeedback('/items');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/experience/feedback?route=%2Fitems&limit=100'),
      expect.any(Object)
    );
  });
});
