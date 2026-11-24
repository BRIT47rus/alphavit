import { Platform } from 'react-native';
import { activateFromPaymentReturn } from './paymentReturn';

jest.mock('./subscription', () => ({ restoreSubscriptionByCode: jest.fn(async () => 'active') }));

const setPlatform = (os: 'ios' | 'web') => {
  (Platform as { OS: string }).OS = os;
};

const setSearch = (search: string) => {
  (globalThis as { window?: unknown }).window = {
    location: { search, pathname: '/' },
    history: { replaceState: jest.fn() },
  };
};

describe('возврат с оплаты', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as { fetch?: unknown }).fetch = fetchMock;
  });

  it('на нативной платформе ничего не делает и сеть не трогает', async () => {
    setPlatform('ios');
    setSearch('?ref=' + 'a'.repeat(64));
    expect(await activateFromPaymentReturn()).toBe('none');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('без ref в адресе сеть не трогает', async () => {
    setPlatform('web');
    setSearch('');
    expect(await activateFromPaymentReturn()).toBe('none');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ref неверного вида игнорируется', async () => {
    setPlatform('web');
    setSearch('?ref=zzz');
    expect(await activateFromPaymentReturn()).toBe('none');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
