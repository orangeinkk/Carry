export async function registerForPush({ notifications, device, constants, platform }) {
  if (!device.isDevice) return { status: 'unsupported' };

  const projectId = constants.expoConfig?.extra?.eas?.projectId ?? constants.easConfig?.projectId;
  if (!projectId) return { status: 'no-project' };

  try {
    if (platform === 'android') {
      await notifications.setNotificationChannelAsync('default', {
        name: 'Requests',
        importance: notifications.AndroidImportance?.HIGH,
      });
    }

    let { status } = await notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await notifications.requestPermissionsAsync());
    if (status !== 'granted') return { status: 'denied' };

    const { data } = await notifications.getExpoPushTokenAsync({ projectId });
    return { status: 'ok', token: data };
  } catch (e) {
    return { status: 'error', message: e.message };
  }
}
