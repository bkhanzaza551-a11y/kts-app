const mockGet = jest.fn();
const mockPost = jest.fn();

jest.mock('../src/api/client', () => ({
  get: mockGet,
  post: mockPost,
}));

const { botCatalogApi } = require('../src/api/botCatalog');

describe('dynamic bot catalogue API', () => {
  beforeEach(() => jest.clearAllMocks());

  test('loads dynamic categories and applies the selected category slug', () => {
    botCatalogApi.getCategories();
    botCatalogApi.getBots('cryptocurrencies');

    expect(mockGet).toHaveBeenNthCalledWith(1, '/bot-categories');
    expect(mockGet).toHaveBeenNthCalledWith(2, '/bots', {
      params: { category: 'cryptocurrencies' },
    });
  });

  test('requests the exact selected bot file and returns email confirmation data', async () => {
    mockPost.mockResolvedValue({
      data: {
        data: {
          url: 'https://example.test/api/v1/bots/42/download?signature=signed',
          email_sent: true,
          email: 'trader@example.test',
        },
      },
    });

    await expect(botCatalogApi.getDownloadPackage(42)).resolves.toEqual(expect.objectContaining({
      email_sent: true,
      email: 'trader@example.test',
    }));
    expect(mockPost).toHaveBeenCalledWith('/bots/42/download-link');
  });
});
