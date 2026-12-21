import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { RiskAgreementPrompt } from '../src/components/common/RiskAgreementPrompt';
import { acceptRiskAgreement, getRiskAgreementStatus } from '../src/api/riskAgreement';

jest.mock('../src/theme/native', () => ({
  ...Object.fromEntries(['ActivityIndicator', 'Modal', 'ScrollView', 'Text', 'TouchableOpacity', 'View'].map(name => [name, name])),
  StyleSheet: { create: styles => styles },
}));
jest.mock('../src/theme/Icon', () => 'Icon');
jest.mock('../src/api/riskAgreement', () => ({
  acceptRiskAgreement: jest.fn(),
  getRiskAgreementStatus: jest.fn(),
}));

const agreement = {
  id: 9,
  version: '2026.12.20',
  title: 'Risk Management Agreement',
  summary: 'Please review.',
  content: 'Trading involves risk.\n\nBots do not guarantee profits.',
  checkbox_label: 'I understand and accept.',
  content_hash: 'a'.repeat(64),
};
let tree;

const flush = async () => act(async () => Promise.resolve());

beforeEach(() => {
  jest.clearAllMocks();
  getRiskAgreementStatus.mockResolvedValue({ required: true, agreement });
  acceptRiskAgreement.mockResolvedValue({ required: false });
});

afterEach(() => {
  if (tree) { act(() => tree.unmount()); }
  tree = null;
});

it('blocks the app until the current agreement is checked and confirmed', async () => {
  await act(async () => { tree = renderer.create(<RiskAgreementPrompt enabled />); });
  await flush();
  expect(tree.root.findByType('Modal').props.visible).toBe(true);

  const confirm = tree.root.findByProps({ accessibilityLabel: 'Confirm Risk Management Agreement' });
  expect(confirm.props.disabled).toBe(true);
  await act(async () => tree.root.findByProps({ testID: 'risk-agreement-checkbox' }).props.onPress());
  expect(tree.root.findByProps({ accessibilityLabel: 'Confirm Risk Management Agreement' }).props.disabled).toBe(false);

  await act(async () => tree.root.findByProps({ accessibilityLabel: 'Confirm Risk Management Agreement' }).props.onPress());
  expect(acceptRiskAgreement).toHaveBeenCalledWith(agreement);
  expect(tree.root.findByType('Modal').props.visible).toBe(false);
});

it('does not show for a user who already accepted the current version', async () => {
  getRiskAgreementStatus.mockResolvedValue({ required: false, agreement, accepted_at: '2026-12-20T12:00:00Z' });
  await act(async () => { tree = renderer.create(<RiskAgreementPrompt enabled />); });
  await flush();
  expect(tree.root.findByType('Modal').props.visible).toBe(false);
});

it('keeps a retry screen when status cannot be securely verified', async () => {
  getRiskAgreementStatus.mockRejectedValueOnce(new Error('Network unavailable'));
  await act(async () => { tree = renderer.create(<RiskAgreementPrompt enabled />); });
  await flush();
  expect(tree.root.findByType('Modal').props.visible).toBe(true);
  expect(tree.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe('Network unavailable');
});
