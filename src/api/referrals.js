import client from './client';

export const referralApi = {
  validateCode: (code) => client.get(`/referral/validate/${encodeURIComponent(code)}`),
  getContext: () => client.get('/referral/context'),
  apply: (data) => client.post('/partner/apply', data),
  getInvestorAccounts: (page = 1) => client.get('/partner-investor-accounts', { params: { page } }),
  revealInvestorPassword: (id) => client.post(`/partner-investor-accounts/${id}/reveal`),
  getOwnInvestorAccount: () => client.get('/partner/investor-account'),
  saveInvestorAccount: (data) => client.put('/partner/investor-account', data),
  removeInvestorAccount: () => client.delete('/partner/investor-account'),
  getPartnerDashboard: () => client.get('/partner/dashboard'),
};
