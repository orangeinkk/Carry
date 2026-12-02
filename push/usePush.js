import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { supabase } from '../supabase';
import { registerForPush } from './registerPush';
import { saveToken } from './saveToken';
import { isPrivateRequest, routeForNotification } from './notificationRoute';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function usePush({ uid, name, onRoute, onRequest }) {
  useEffect(() => {
    if (!uid || !name) return;
    registerForPush({ notifications: Notifications, device: Device, constants: Constants, platform: Platform.OS })
      .then((result) => (result.status === 'ok' ? saveToken(supabase, uid, result.token) : false));
  }, [uid, name]);

  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener((n) => {
      if (isPrivateRequest(n)) onRequest();
    });
    const tapped = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = routeForNotification(response);
      if (route) onRoute(route);
    });
    return () => {
      received.remove();
      tapped.remove();
    };
  }, [onRoute, onRequest]);
}
