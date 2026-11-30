import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import '@/global.css';
import { useEffect } from "react";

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
    return (
        <ClerkProvider publishableKey={publishableKey!} tokenCache={tokenCache}>
            <RootNavigator />
        </ClerkProvider>
    );
}
