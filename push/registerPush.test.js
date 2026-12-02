import { registerForPush } from './registerPush';

const build = (overrides = {}) => {
  const notifications = {
    setNotificationChannelAsync: jest.fn().mockResolvedValue(),
    getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'ExponentPushToken[abc]' }),
    ...overrides.notifications,
  };
  return {
    notifications,
    device: { isDevice: true, ...overrides.device },
    constants: { expoConfig: { extra: { eas: { projectId: 'proj-1' } } }, ...overrides.constants },
    platform: overrides.platform || 'ios',
  };
};

test('returns the token when permission is already granted', async () => {
  const deps = build();
  expect(await registerForPush(deps)).toEqual({ status: 'ok', token: 'ExponentPushToken[abc]' });
  expect(deps.notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(deps.notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proj-1' });
});

test('asks for permission when it has not been granted yet', async () => {
  const deps = build({ notifications: { getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'undetermined' }) } });
  expect((await registerForPush(deps)).status).toBe('ok');
  expect(deps.notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

test('reports denied and never asks for a token when permission is refused', async () => {
  const deps = build({
    notifications: {
      getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'undetermined' }),
      requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
    },
  });
  expect(await registerForPush(deps)).toEqual({ status: 'denied' });
  expect(deps.notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
});

test('reports unsupported when not running on a device', async () => {
  const deps = build({ device: { isDevice: false } });
  expect(await registerForPush(deps)).toEqual({ status: 'unsupported' });
  expect(deps.notifications.getPermissionsAsync).not.toHaveBeenCalled();
});

test('reports no-project when there is no EAS project id', async () => {
  const deps = build({ constants: { expoConfig: {}, easConfig: undefined } });
  expect(await registerForPush(deps)).toEqual({ status: 'no-project' });
  expect(deps.notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
});

test('falls back to the easConfig project id', async () => {
  const deps = build({ constants: { expoConfig: {}, easConfig: { projectId: 'proj-2' } } });
  await registerForPush(deps);
  expect(deps.notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proj-2' });
});

test('creates the android channel before asking for a token', async () => {
  const deps = build({ platform: 'android' });
  await registerForPush(deps);
  const channel = deps.notifications.setNotificationChannelAsync.mock.invocationCallOrder[0];
  const token = deps.notifications.getExpoPushTokenAsync.mock.invocationCallOrder[0];
  expect(channel).toBeLessThan(token);
});

test('does not create a channel on ios', async () => {
  const deps = build();
  await registerForPush(deps);
  expect(deps.notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
});

test('reports error when the token request fails', async () => {
  const deps = build({ notifications: { getExpoPushTokenAsync: jest.fn().mockRejectedValue(new Error('boom')) } });
  expect(await registerForPush(deps)).toEqual({ status: 'error', message: 'boom' });
});
