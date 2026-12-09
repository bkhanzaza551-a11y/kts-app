import client from './client';

export const botApi = {
  getBot: () => client.get('/bot'),
  getBotTrades: (params) => client.get('/bot/trades', { params }),
  toggleAutoTrade: () => client.post('/bot/toggle'),
  updateBot: (data) => client.put('/bot', data),
  getDownloadUrl: async () => {
    const response = await client.post('/bot/download-link');
    return response.data?.data?.url;
  },
};

