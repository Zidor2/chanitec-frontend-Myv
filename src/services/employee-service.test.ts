export {};

describe('employeeService', () => {
  it('uses the API proxy when no API URL is configured', async () => {
    const originalApiUrl = process.env.REACT_APP_API_URL;
    delete process.env.REACT_APP_API_URL;
    jest.resetModules();
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [],
    } as Response);

    try {
      const { employeeService } = await import('./employee-service');
      await employeeService.getAllEmployees();
      expect(fetchMock).toHaveBeenCalledWith('/api/employees');
    } finally {
      fetchMock.mockRestore();
      if (originalApiUrl === undefined) {
        delete process.env.REACT_APP_API_URL;
      } else {
        process.env.REACT_APP_API_URL = originalApiUrl;
      }
    }
  });
});
