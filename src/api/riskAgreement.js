import client from './client';

export const getRiskAgreementStatus = async () => {
  const { data } = await client.get('/risk-agreement');
  return data;
};

export const acceptRiskAgreement = async agreement => {
  const { data } = await client.post('/risk-agreement/accept', {
    agreement_id: agreement.id,
    content_hash: agreement.content_hash,
    accepted: true,
  });
  return data;
};
