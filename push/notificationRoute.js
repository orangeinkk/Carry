const PRIVATE_REQUEST = 'private_request';

const dataOf = (notification) => notification?.request?.content?.data ?? {};

export const isPrivateRequest = (notification) => dataOf(notification).type === PRIVATE_REQUEST;

export const routeForNotification = (response) => (isPrivateRequest(response?.notification) ? { name: 'home' } : null);
