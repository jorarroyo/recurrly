import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { styled } from 'nativewind';
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import type { ReactNode } from "react";

const SafeAreaView = styled(RNSafeAreaView);

interface AuthShellProps {
    title: string;
    subtitle: string;
    children: ReactNode;
    footer?: ReactNode;
}

const AuthShell = ({ title, subtitle, children, footer }: AuthShellProps) => (
    <SafeAreaView className="auth-safe-area">
        <KeyboardAvoidingView className="auth-screen" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
                className="auth-scroll"
                contentContainerClassName="auth-content"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View className="auth-brand-block">
                    <View className="auth-logo-wrap" accessibilityRole="header" accessibilityLabel="Recurly, smart billing">
                        <View className="auth-logo-mark">
                            <Text className="auth-logo-mark-text">R</Text>
                        </View>
                        <View>
                            <Text className="auth-wordmark">Recurly</Text>
                            <Text className="auth-wordmark-sub">Smart billing</Text>
                        </View>
                    </View>
                    <Text className="auth-title">{title}</Text>
                    <Text className="auth-subtitle">{subtitle}</Text>
                </View>

                <View className="auth-card">{children}</View>

                {footer}
            </ScrollView>
        </KeyboardAvoidingView>
    </SafeAreaView>
);

export default AuthShell;
