import { api, ApiError, configureAuth } from '../src/api/client';

const jsonResponse = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response;

describe('api client', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    configureAuth(null);
  });

  it('identifies itself as the mobile app and sends the token', async () => {
    configureAuth('abc.def.ghi');
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    await api('/api/me');
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['X-Client']).toBe('mobile');
    expect(init.headers.Authorization).toBe('Bearer abc.def.ghi');
  });

  it('sends JSON bodies', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await api('/api/orgs/join', { method: 'POST', body: { code: 'ABCD2345' } });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body)).toEqual({ code: 'ABCD2345' });
  });

  it('surfaces the server message and per-field errors', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { error: 'Enter a valid email address', fields: { email: 'Enter a valid email address' } }));
    await expect(api('/api/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
      message: 'Enter a valid email address',
      status: 400,
      fields: { email: 'Enter a valid email address' },
    });
  });

  it('signs out locally when the server rejects the session', async () => {
    const onUnauthorized = jest.fn();
    configureAuth('expired', onUnauthorized);
    fetchMock.mockResolvedValue(jsonResponse(401, { error: 'Please sign in to continue' }));
    await expect(api('/api/me')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalled();
  });

  it('turns network failures into a readable message', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(api('/api/me')).rejects.toMatchObject({ status: 0, message: expect.stringMatching(/internet connection/) });
  });
});
