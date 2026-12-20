import client from '../src/api/client';
import { botCatalogApi } from '../src/api/botCatalog';
import reducer, { fetchBot } from '../src/store/botSlice';

jest.mock('../src/api/client', () => ({ get: jest.fn(), post: jest.fn() }));

describe('dynamic bot catalogue', () => {
  beforeEach(() => jest.clearAllMocks());

  test('requests the exact selected bot download and returns its email receipt', async () => {
    client.post.mockResolvedValue({ data: { data: { url: 'signed-url', email_sent: true, email: 'user@example.com' } } });
    await expect(botCatalogApi.getDownloadPackage(42)).resolves.toEqual({ url: 'signed-url', email_sent: true, email: 'user@example.com' });
    expect(client.post).toHaveBeenCalledWith('/bots/42/download-link');
  });

  test('keeps the full bot list and a legacy first bot for dashboard consumers', () => {
    const action = fetchBot.fulfilled({ data: [{ id: 1 }, { id: 2 }] }, 'request-id');
    const state = reducer(undefined, action);
    expect(state.bots).toHaveLength(2);
    expect(state.bot.id).toBe(1);
  });
});
