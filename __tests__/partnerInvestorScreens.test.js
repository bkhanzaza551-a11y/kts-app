import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import { referralApi } from '../src/api/referrals';
import { PartnerInvestorAccountsScreen, PartnerInvestorAccountFormScreen } from '../src/screens/partner/PartnerInvestorAccountsScreen';

const mockFocus = new Set();
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: callback => {
    require('react').useEffect(() => {
      const cleanup = callback();
      mockFocus.add(cleanup);
      return () => { mockFocus.delete(cleanup); cleanup?.(); };
    }, [callback]);
  },
}));
jest.mock('react-native', () => ({
  ...Object.fromEntries(['ActivityIndicator', 'KeyboardAvoidingView', 'RefreshControl', 'ScrollView', 'Switch', 'Text', 'TextInput', 'TouchableOpacity', 'View'].map(name => [name, name])),
  Platform: { OS: 'android' }, StyleSheet: { create: s => s }, Alert: { alert: jest.fn() },
}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('react-redux', () => ({ useSelector: selector => selector({ auth: { user: { roles: [{ slug: 'partner' }] } } }) }));
jest.mock('../src/api/referrals', () => ({ referralApi: {
  getInvestorAccounts: jest.fn(), revealInvestorPassword: jest.fn(), getOwnInvestorAccount: jest.fn(), saveInvestorAccount: jest.fn(), removeInvestorAccount: jest.fn(),
} }));

const nav = { goBack: jest.fn(), navigate: jest.fn() };
const account = { id: 1, partner_name: 'Partner One', mt5_login: '001234', mt5_server: 'Demo-MT5' };
const page = (rows, current = 1, last = 1) => ({ data: { data: { data: rows, current_page: current, last_page: last } } });
const deferred = () => { let resolve; let reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
let tree;
const open = async Component => { await act(async () => { tree = renderer.create(<Component navigation={nav} />); }); };
const text = () => tree.root.findAllByType('Text').map(n => n.children.filter(c => typeof c === 'string').join('')).join(' ');
const field = label => tree.root.findByProps({ accessibilityLabel: label });
const button = label => tree.root.findAllByType('TouchableOpacity').find(n => n.findAllByType('Text').some(t => t.props.children === label));
const pressText = async label => {
  const node = tree.root.findAllByType('TouchableOpacity').find(n => n.findAllByType('Text').some(t => t.props.children === label));
  expect(node).toBeDefined(); await act(async () => { await node.props.onPress(); });
};
beforeEach(() => {
  jest.clearAllMocks();
  referralApi.getOwnInvestorAccount.mockResolvedValue({ data: { data: null } });
  referralApi.saveInvestorAccount.mockResolvedValue({ data: { data: { id: 1 } } });
  referralApi.removeInvestorAccount.mockResolvedValue({ data: { data: null } });
  referralApi.getInvestorAccounts.mockResolvedValue(page([account]));
  referralApi.revealInvestorPassword.mockResolvedValue({ data: { data: { investor_password: 'ReadOnlySecret' } } });
});
afterEach(() => { if (tree) act(() => tree.unmount()); tree = null; });

it('requires consent and sends a read-only account, then clears the password', async () => {
  await open(PartnerInvestorAccountFormScreen);
  await act(async () => { await button('Share investor account').props.onPress(); });
  expect(referralApi.saveInvestorAccount).not.toHaveBeenCalled();
  act(() => field('MT5 account login').props.onChangeText('00a1234'));
  act(() => field('MT5 server ID or name').props.onChangeText(' Demo-MT5 '));
  act(() => field('Investor password').props.onChangeText(' ReadOnlySecret '));
  expect(field('Investor password').props.secureTextEntry).toBe(true);
  act(() => tree.root.findByType('Switch').props.onValueChange(true));
  await pressText('Share investor account');
  expect(referralApi.saveInvestorAccount).toHaveBeenCalledWith({ mt5_login: '001234', mt5_server: 'Demo-MT5', investor_password: ' ReadOnlySecret ', share_consent: true });
  expect(field('Investor password').props.value).toBe('');
  expect(tree.root.findByType('Switch').props.value).toBe(false);
});

it('keeps an existing password private and supports confirmed removal', async () => {
  referralApi.getOwnInvestorAccount.mockResolvedValue({ data: { data: account } });
  await open(PartnerInvestorAccountFormScreen);
  expect(field('Investor password').props.value).toBe('');
  await pressText('Remove shared account');
  expect(referralApi.removeInvestorAccount).not.toHaveBeenCalled();
  const buttons = Alert.alert.mock.calls.at(-1)[2];
  await act(async () => { await buttons.find(b => b.text === 'Remove').onPress(); });
  expect(referralApi.removeInvestorAccount).toHaveBeenCalledTimes(1);
  expect(field('MT5 account login').props.value).toBe('');
});

it('does not expose secrets in the directory until explicitly requested and hides them again', async () => {
  await open(PartnerInvestorAccountsScreen);
  expect(text()).toContain('Partner One');
  expect(text()).not.toContain('ReadOnlySecret');
  await act(async () => field('Show investor password').props.onPress());
  expect(text()).toContain('ReadOnlySecret');
  await act(async () => field('Hide investor password').props.onPress());
  expect(text()).not.toContain('ReadOnlySecret');
});

it('discards a password response if the user leaves the screen while it is loading', async () => {
  const pending = deferred(); referralApi.revealInvestorPassword.mockReturnValue(pending.promise);
  await open(PartnerInvestorAccountsScreen);
  act(() => { field('Show investor password').props.onPress(); });
  act(() => { [...mockFocus].forEach(cleanup => cleanup?.()); });
  await act(async () => { pending.resolve({ data: { data: { investor_password: 'StaleSecret' } } }); });
  expect(text()).not.toContain('StaleSecret');
});

it('ignores a stale page response after a newer refresh', async () => {
  referralApi.getInvestorAccounts.mockResolvedValueOnce(page([account], 1, 2));
  await open(PartnerInvestorAccountsScreen);
  const pending = deferred(); referralApi.getInvestorAccounts.mockReturnValueOnce(pending.promise);
  act(() => { const loadMore = tree.root.findAllByType('TouchableOpacity').find(n => n.findAllByType('Text').some(t => t.props.children === 'Load more accounts')); loadMore.props.onPress(); });
  referralApi.getInvestorAccounts.mockResolvedValueOnce(page([{ ...account, partner_name: 'Refreshed Partner' }], 1, 2));
  await act(async () => tree.root.findByType('ScrollView').props.refreshControl.props.onRefresh());
  await act(async () => pending.resolve(page([{ ...account, id: 2, partner_name: 'Stale Partner' }], 2, 2)));
  expect(text()).toContain('Refreshed Partner');
  expect(text()).not.toContain('Stale Partner');
});

it('keeps the password masked when reveal fails and allows another attempt', async () => {
  referralApi.revealInvestorPassword.mockRejectedValueOnce(new Error('Account no longer available'));
  await open(PartnerInvestorAccountsScreen);
  await act(async () => field('Show investor password').props.onPress());
  expect(Alert.alert).toHaveBeenCalledWith('Investor access', 'Account no longer available');
  expect(text()).not.toContain('ReadOnlySecret');
  await act(async () => field('Show investor password').props.onPress());
  expect(text()).toContain('ReadOnlySecret');
});

it('does not duplicate cards when accounts move between pages during updates', async () => {
  referralApi.getInvestorAccounts.mockResolvedValueOnce(page([account], 1, 2));
  await open(PartnerInvestorAccountsScreen);
  referralApi.getInvestorAccounts.mockResolvedValueOnce(page([account, { ...account, id: 2, partner_name: 'Partner Two' }], 2, 2));
  await pressText('Load more accounts');
  expect(text()).toContain('Partner One');
  expect(text()).toContain('Partner Two');
});

it('shows a retry screen when the partner account cannot be loaded', async () => {
  referralApi.getOwnInvestorAccount.mockRejectedValueOnce(new Error('Offline'));
  await open(PartnerInvestorAccountFormScreen);
  expect(tree.root.findAllByType('TextInput')).toHaveLength(0);
  await pressText('Retry');
  expect(tree.root.findAllByType('TextInput')).toHaveLength(3);
});

it('shows an empty directory without offering a password action', async () => {
  referralApi.getInvestorAccounts.mockResolvedValueOnce(page([]));
  await open(PartnerInvestorAccountsScreen);
  expect(text()).toContain('No accounts shared yet');
  expect(tree.root.findAllByProps({ accessibilityLabel: 'Show investor password' })).toHaveLength(0);
});
