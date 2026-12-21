import client from './client';

export const botApi = {
  // Authenticated endpoint is required so the API can evaluate this user's
  // approved account request and return the correct locked/unlocked state.
  getBot: () => client.get('/bots'),
  getBotTrades: (params) => client.get('/bot/trades', { params }),
  toggleAutoTrade: () => client.post('/bot/toggle'),
  updateBot: (data) => client.put('/bot', data),
  getDownloadUrl: async () => {
    const response = await client.post('/bot/download-link');
    return response.data?.data?.url;
  },
};

