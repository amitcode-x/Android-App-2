import { Stack, useRouter } from "expo-router";
import { useEffect } from "react";

import Constants from "expo-constants";

import * as Notifications from "expo-notifications";
import * as Device from "expo-device";

import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function Layout() {
  const router = useRouter();

  useEffect(() => {
    registerForPushNotificationsAsync();

    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as {
          uid?: string;
          name?: string;
          photo?: string;
        };

        if (data?.uid) {
          router.push({
            pathname: "/chat",
            params: {
              uid: data.uid,
              name: data.name,
              photo: data.photo,
            },
          });
        }
      },
    );

    return () => sub.remove();
  }, []);

  async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) return;

  const { status } = await Notifications.requestPermissionsAsync();

  if (status !== "granted") return;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId;

  const token = (
    await Notifications.getExpoPushTokenAsync({
      projectId,
    })
  ).data;

  console.log("TOKEN:", token);

  const user = auth.currentUser;

  if (user) {
    await setDoc(
      doc(db, "users", user.uid),
      { pushToken: token },
      { merge: true }
    );
  }
}


  return <Stack />;
}
