import React from 'react';
import renderer, { act } from 'react-test-renderer';
import client from '../src/api/client';
import { TradingRewardScreen } from '../src/screens/profile/TradingRewardScreen';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: callback => require('react').useEffect(callback, [callback]),
}));
jest.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Linking: { openURL: jest.fn().mockResolvedValue(undefined) },
  RefreshControl: 'RefreshControl',
}));
jest.mock('../src/theme/native', () => ({
  StyleSheet: { create: styles => styles, hairlineWidth: 1 },
  ...Object.fromEntries(['ScrollView', 'Text', 'TextInput', 'TouchableOpacity', 'View'].map(name => [name, name])),
}));
jest.mock('../src/hooks/useContentInsets', () => ({ useContentInsets: () => ({ bottom: 0 }) }));
jest.mock('../src/api/client', () => ({ get: jest.fn(), post: jest.fn() }));

const offer = {
  offer_available: true,
  offer_amount_cents: 1000,
  referral_link: 'https://example.test/exness',
  reward: null,
};
let tree;
const show = async () => {
  await act(async () => { tree = renderer.create(<TradingRewardScreen />); });
};
const respond = data => client.get.mockResolvedValue({ data: { data } });
const text = () => tree.root.findAllByType('Text').flatMap(node => node.children).join(' ');
const press = async label => {
  const control = tree.root.findAllByType('TouchableOpacity')
    .find(node => node.findAllByType('Text').some(child => child.props.children === label));
  expect(control).toBeDefined();
  await act(async () => { control.props.onPress(); });
};
const refresh = async () => {
  const { refreshControl } = tree.root.findByType('ScrollView').props;
  await act(async () => { await refreshControl.props.onRefresh(); });
};

beforeEach(() => {
  jest.clearAllMocks();
  client.post.mockResolvedValue({ data: { message: 'Submitted' } });
});
afterEach(() => {
  act(() => tree?.unmount());
  tree = undefined;
  jest.useRealTimers();
});

it('shows no offer or submission controls when the campaign is off', async () => {
  respond({ ...offer, offer_available: false });
  await show();
  expect(text()).toContain('No trading reward is currently available');
  expect(tree.root.findAllByType('TextInput')).toHaveLength(0);
  expect(tree.root.findAllByType('TouchableOpacity')).toHaveLength(0);
});

it('refreshes a pending approval while the rewards screen stays open', async () => {
  jest.useFakeTimers();
  respond({ ...offer, real_account_status: 'pending' });
  await show();
  expect(text()).toContain('Your real account is under review');
  respond({
    ...offer,
    real_account_status: 'approved',
    reward: { amount_cents: 1000, account_number: '47654321', account_server: 'Exness-MT5Real', withdrawals: [] },
  });
  await act(async () => { jest.advanceTimersByTime(20000); });
  expect(text()).toContain('Available to request');
});

it('submits real account details then shows approval, withdrawal and payout states', async () => {
  respond(offer);
  await show();
  await press('Submit real account');
  expect(client.post).not.toHaveBeenCalled();

  const inputs = {
    'MT5 account number': '47654321',
    'MT5 server name': 'Exness-MT5Real',
    'Exness registered email': 'trader@example.test',
  };
  act(() => {
    for (const [label, value] of Object.entries(inputs)) {
      tree.root.findByProps({ accessibilityLabel: label }).props.onChangeText(value);
    }
  });

  respond({ ...offer, real_account_status: 'pending' });
  await press('Submit real account');
  expect(client.post).toHaveBeenCalledWith('/trading-reward/account', {
    exness_account_number: '47654321',
    account_server: 'Exness-MT5Real',
    demo_email: 'trader@example.test',
  });
  expect(text()).toContain('Your real account is under review');

  const reward = {
    amount_cents: 1000,
    account_number: '47654321',
    account_server: 'Exness-MT5Real',
    withdrawals: [],
  };
  const updateReward = async status => {
    respond({ ...offer, reward: { ...reward, withdrawals: [{ id: 1, status }] } });
    await refresh();
  };

  respond({ ...offer, reward });
  await refresh();
  expect(text()).toContain('Available to request');

  respond({ ...offer, reward: { ...reward, withdrawals: [{ id: 1, status: 'pending' }] } });
  await press('Request withdrawal');
  expect(client.post).toHaveBeenLastCalledWith('/trading-reward/withdraw', undefined);
  expect(text()).toContain('In review');
  await updateReward('processing');
  expect(text()).toContain('Payout in progress');
  await updateReward('paid');
  expect(text()).toContain('Paid');
  expect(tree.root.findAllByType('TouchableOpacity')).toHaveLength(0);
});
