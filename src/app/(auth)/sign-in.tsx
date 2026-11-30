import { useRef, useState, type ComponentRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Link } from "expo-router";
import { useSignIn } from "@clerk/expo";
import AuthShell from "@/components/auth/AuthShell";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";
import CodeVerification from "@/components/auth/CodeVerification";
import { getAuthError, validateEmail, validatePassword } from "@/lib/auth";

type Step = 'credentials' | 'mfa' | 'reset-code' | 'reset-password';
type Errors = { emailAddress?: string; password?: string; code?: string; form?: string };

const SignIn = () => {
    const { signIn } = useSignIn();

    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [errors, setErrors] = useState<Errors>({});
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState<Step>('credentials');
    const [mfaMethod, setMfaMethod] = useState<'email_code' | 'totp'>('email_code');

    const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
    /** Bumped when leaving a code step so stale in-flight verifications are ignored. */
    const flowId = useRef(0);

    const setFieldError = (field: keyof Errors, message?: string) =>
        setErrors((prev) => ({ ...prev, [field]: message, form: undefined }));

    const applyError = (error: unknown) => {
        const { field, message } = getAuthError(error);
        setErrors((prev) => ({ ...prev, [field]: message }));
    };

    const run = async (fn: () => Promise<void>) => {
        setLoading(true);
        try {
            await fn();
        } catch (e) {
            applyError(e);
        } finally {
            setLoading(false);
        }
    };

    /** Completes the session, or moves to the extra verification step if one is needed. */
    const continueAfterFirstFactor = async () => {
        if (!signIn) return;
        if (signIn.status === 'complete') {
            const { error } = await signIn.finalize();
            if (error) applyError(error);
            return;
        }
        if (signIn.status === 'needs_second_factor' || signIn.status === 'needs_client_trust') {
            const strategies = signIn.supportedSecondFactors?.map((f) => f.strategy) ?? [];
            if (strategies.includes('email_code')) {
                const { error } = await signIn.mfa.sendEmailCode();
                if (error) return applyError(error);
                setMfaMethod('email_code');
                setStep('mfa');
                return;
            }
            if (strategies.includes('totp')) {
                setMfaMethod('totp');
                setStep('mfa');
                return;
            }
        }
        setErrors({ form: "We couldn't finish signing you in. Please try again." });
    };

    const handleSignIn = () => {
        const next: Errors = {
            emailAddress: validateEmail(emailAddress),
            password: validatePassword(password, { strict: false }),
        };
        setErrors(next);
        if (next.emailAddress || next.password || !signIn) return;

        return run(async () => {
            const { error } = await signIn.password({ emailAddress: emailAddress.trim(), password });
            if (error) return applyError(error);
            await continueAfterFirstFactor();
        });
    };

    const handleMfa = (code: string) => run(async () => {
        if (!signIn) return;
        const { error } = mfaMethod === 'totp'
            ? await signIn.mfa.verifyTOTP({ code })
            : await signIn.mfa.verifyEmailCode({ code });
        if (error) return applyError(error);
        await continueAfterFirstFactor();
    });

    const startReset = () => {
        const emailError = validateEmail(emailAddress);
        if (emailError) return setErrors({ emailAddress: 'Enter your email above to reset your password' });
        if (!signIn) return;

        return run(async () => {
            const { error } = await signIn.create({ identifier: emailAddress.trim() });
            if (error) return applyError(error);
            const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
            if (sendError) return applyError(sendError);
            setErrors({});
            setStep('reset-code');
        });
    };

    const handleResetCode = (code: string) => run(async () => {
        if (!signIn) return;
        const id = flowId.current;
        const { error } = await signIn.resetPasswordEmailCode.verifyCode({ code });
        if (id !== flowId.current) return;
        if (error) return applyError(error);
        setStep('reset-password');
    });

    const handleNewPassword = () => {
        const err = validatePassword(newPassword);
        setErrors({ password: err });
        if (err || !signIn) return;

        return run(async () => {
            const { error } = await signIn.resetPasswordEmailCode.submitPassword({ password: newPassword });
            if (error) return applyError(error);
            await continueAfterFirstFactor();
        });
    };

    const backToCredentials = () => {
        flowId.current += 1;
        setErrors({});
        setNewPassword('');
        setStep('credentials');
    };

    if (step === 'mfa' || step === 'reset-code') {
        const isReset = step === 'reset-code';
        return (
            <AuthShell
                title={isReset ? 'Reset your password' : 'Confirm it’s you'}
                subtitle={isReset ? 'Enter the code we emailed you to choose a new password' : mfaMethod === 'totp' ? 'Enter the code from your authenticator app' : 'For your security, verify this sign-in with the code we emailed you'}
            >
                <CodeVerification
                    email={emailAddress.trim()}
                    error={errors.code ?? errors.form}
                    loading={loading}
                    submitLabel={isReset ? 'Continue' : 'Verify and sign in'}
                    onSubmit={isReset ? handleResetCode : handleMfa}
                    onResend={async () => {
                        if (!signIn || (!isReset && mfaMethod === 'totp')) return;
                        const { error } = isReset
                            ? await signIn.resetPasswordEmailCode.sendCode()
                            : await signIn.mfa.sendEmailCode();
                        if (error) applyError(error);
                    }}
                    onBack={backToCredentials}
                    clearError={() => setErrors({})}
                />
            </AuthShell>
        );
    }

    if (step === 'reset-password') {
        return (
            <AuthShell title="Choose a new password" subtitle="Make it strong. You’ll be signed in right after">
                <View className="auth-form">
                    <AuthInput
                        label="New password"
                        value={newPassword}
                        onChangeText={(v) => { setNewPassword(v); if (errors.password) setFieldError('password'); }}
                        placeholder="Create a new password"
                        secure
                        autoFocus
                        autoCapitalize="none"
                        textContentType="newPassword"
                        autoComplete="new-password"
                        returnKeyType="go"
                        onSubmitEditing={handleNewPassword}
                        error={errors.password}
                    />
                    {!errors.password && <Text className="auth-helper -mt-2 text-xs">At least 8 characters, with a letter and a number.</Text>}
                    {!!errors.form && <Text className="auth-error">{errors.form}</Text>}
                    <AuthButton title="Update password and sign in" onPress={handleNewPassword} loading={loading} />
                    <Pressable onPress={backToCredentials} hitSlop={8} className="items-center" accessibilityRole="button">
                        <Text className="auth-link-copy">Back to sign in</Text>
                    </Pressable>
                </View>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title="Welcome back"
            subtitle="Sign in to continue managing your subscriptions"
            footer={
                <Text className="auth-helper mt-6 text-center">
                    Protected with encrypted, secure sign-in
                </Text>
            }
        >
            <View className="auth-form">
                <AuthInput
                    label="Email"
                    value={emailAddress}
                    onChangeText={(v) => { setEmailAddress(v); if (errors.emailAddress) setFieldError('emailAddress'); }}
                    onBlur={() => emailAddress && setFieldError('emailAddress', validateEmail(emailAddress))}
                    placeholder="Enter your email"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    autoComplete="email"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    error={errors.emailAddress}
                />
                <AuthInput
                    ref={passwordRef}
                    label="Password"
                    value={password}
                    onChangeText={(v) => { setPassword(v); if (errors.password) setFieldError('password'); }}
                    placeholder="Enter your password"
                    secure
                    autoCapitalize="none"
                    textContentType="password"
                    autoComplete="current-password"
                    returnKeyType="go"
                    onSubmitEditing={handleSignIn}
                    error={errors.password}
                />
                <Pressable onPress={startReset} hitSlop={8} className="-mt-1 self-end" accessibilityRole="button" disabled={loading}>
                    <Text className="auth-link">Forgot password?</Text>
                </Pressable>

                {!!errors.form && <Text className="auth-error" accessibilityLiveRegion="polite">{errors.form}</Text>}

                <AuthButton title="Sign in" onPress={handleSignIn} loading={loading} />
            </View>

            <View className="auth-link-row">
                <Text className="auth-link-copy">New to Recurly?</Text>
                <Link href="/(auth)/sign-up" replace>
                    <Text className="auth-link">Create an account</Text>
                </Link>
            </View>
        </AuthShell>
    );
};

export default SignIn;
