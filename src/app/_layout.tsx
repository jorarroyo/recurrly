import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { PostHogProvider } from "posthog-react-native";
import '@/global.css';
import { useEffect, useRef } from "react";
import { posthog } from "@/lib/posthog";

export const unstable_settings = {
  anchor: '(tabs)',
};

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!publishableKey) {
    throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your .env file');
}

// Keep the splash screen visible while fonts and the session load
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
    const { isLoaded: authLoaded, isSignedIn } = useAuth();
    const { isLoaded: userLoaded, user } = useUser();
    const identifiedUserId = useRef<string | null | undefined>(undefined);
    const pathname = usePathname();
    const [fontsLoaded, fontError] = useFonts({
        'PlusJakartaSans-Regular': require('../../assets/fonts/PlusJakartaSans-Regular.ttf'),
        'PlusJakartaSans-Bold': require('../../assets/fonts/PlusJakartaSans-Bold.ttf'),
        'PlusJakartaSans-Medium': require('../../assets/fonts/PlusJakartaSans-Medium.ttf'),
        'PlusJakartaSans-SemiBold': require('../../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
        'PlusJakartaSans-ExtraBold': require('../../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
        'PlusJakartaSans-Light': require('../../assets/fonts/PlusJakartaSans-Light.ttf')
    });

    const fontsReady = fontsLoaded || !!fontError;
    const ready = fontsReady && authLoaded;

    useEffect(() => {
        if (ready) {
            SplashScreen.hideAsync();
        }
    }, [ready]);

    useEffect(() => {
        if (!authLoaded || !userLoaded) return;

        if (isSignedIn && user?.id) {
            if (identifiedUserId.current !== user.id) {
                posthog?.identify(user.id, {
                    ...(user.primaryEmailAddress?.emailAddress
                        ? { email: user.primaryEmailAddress.emailAddress }
                        : {}),
                    ...(user.firstName ? { first_name: user.firstName } : {}),
                    ...(user.lastName ? { last_name: user.lastName } : {}),
                });
                posthog?.logger.info("authenticated_session_identified");
                identifiedUserId.current = user.id;
            }
            return;
        }

        if (identifiedUserId.current) {
            posthog?.reset();
        }
        identifiedUserId.current = null;
    }, [authLoaded, isSignedIn, user, userLoaded]);

    useEffect(() => {
        posthog?.screen(pathname);
    }, [pathname]);

    if (!ready) {
        return null;
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={!!isSignedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="subscriptions/[id]" />
            </Stack.Protected>
            <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="onboarding" />
            </Stack.Protected>
        </Stack>
    );
}

export default function RootLayout() {
    const navigator = <RootNavigator />;

    return (
        <ClerkProvider publishableKey={publishableKey!} tokenCache={tokenCache}>
            {posthog ? (
                <PostHogProvider client={posthog}>{navigator}</PostHogProvider>
            ) : navigator}
        </ClerkProvider>
    );
}
