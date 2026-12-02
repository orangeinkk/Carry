import { isPrivateRequest, routeForNotification } from './notificationRoute';

const response = (data) => ({ notification: { request: { content: { data } } } });

test('a private request notification opens Home', () => {
  expect(routeForNotification(response({ type: 'private_request' }))).toEqual({ name: 'home' });
});

test('unknown notifications do not route anywhere', () => {
  expect(routeForNotification(response({ type: 'other' }))).toBeNull();
  expect(routeForNotification(response({}))).toBeNull();
});

test('malformed responses do not throw', () => {
  expect(routeForNotification(null)).toBeNull();
  expect(routeForNotification({})).toBeNull();
  expect(routeForNotification({ notification: { request: {} } })).toBeNull();
});

test('isPrivateRequest reads a received notification', () => {
  const received = { request: { content: { data: { type: 'private_request' } } } };
  expect(isPrivateRequest(received)).toBe(true);
  expect(isPrivateRequest({ request: { content: { data: {} } } })).toBe(false);
  expect(isPrivateRequest(undefined)).toBe(false);
});
