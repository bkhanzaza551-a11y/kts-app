import client from './client';

export const botCatalogApi = {
  getCategories: () => client.get('/bot-categories'),
  getBots: (category) => client.get('/bots', { params: category ? { category } : undefined }),
  getBot: (botId) => client.get(`/bots/${botId}`),
  getDownloadPackage: async (botId) => {
    const response = await client.post(`/bots/${botId}/download-link`);
    return response.data?.data;
  },
};
