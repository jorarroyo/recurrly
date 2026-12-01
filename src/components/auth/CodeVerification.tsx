import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";
import { validateCode } from "@/lib/auth";

const RESEND_COOLDOWN = 30;

interface CodeVerificationProps {
    email: string;
    error?: string;
    loading?: boolean;
    submitLabel?: string;
    onSubmit: (code: string) => void;
    onResend: () => Promise<void> | void;
    onBack: () => void;
    clearError?: () => void;
}

const CodeVerification = ({
    email, error, loading, submitLabel = 'Verify and continue', onSubmit, onResend, onBack, clearError,
}: CodeVerificationProps) => {
    const [code, setCode] = useState('');
    const [localError, setLocalError] = useState<string>();
    const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

    useEffect(() => {
        if (cooldown <= 0) return;
        const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(id);
    }, [cooldown]);

    const submit = () => {
        const err = validateCode(code);
        setLocalError(err);
        if (!err) onSubmit(code.trim());
    };

    const resend = async () => {
        setCooldown(RESEND_COOLDOWN);
        setCode('');
        await onResend();
    };

    return (
        <View className="auth-form">
            <Text className="auth-helper">
                We sent a 6-digit code to <Text className="font-sans-bold text-primary">{email}</Text>. Enter it below to continue.
            </Text>
            <AuthInput
                label="Verification code"
                value={code}
                onChangeText={(v) => {
                    setCode(v.replace(/\D/g, '').slice(0, 6));
                    setLocalError(undefined);
                    clearError?.();
                }}
                placeholder="123456"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={submit}
                error={localError ?? error}
            />
            <AuthButton title={submitLabel} onPress={submit} loading={loading} disabled={code.length !== 6} />

            <View className="auth-link-row mt-1">
                <Text className="auth-link-copy">Didn&apos;t get it?</Text>
                {cooldown > 0 ? (
                    <Text className="auth-link-copy">Resend in {cooldown}s</Text>
                ) : (
                    <Pressable onPress={resend} hitSlop={8} accessibilityRole="button">
                        <Text className="auth-link">Resend code</Text>
                    </Pressable>
                )}
            </View>
            <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button" className="items-center">
                <Text className="auth-link-copy">Use a different email</Text>
            </Pressable>
        </View>
    );
};

export default CodeVerification;
