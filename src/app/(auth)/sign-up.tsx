import { useRef, useState, type ComponentRef } from "react";
import { Text, TextInput, View } from "react-native";
import { Link } from "expo-router";
import { useSignUp } from "@clerk/expo";
import AuthShell from "@/components/auth/AuthShell";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";
import CodeVerification from "@/components/auth/CodeVerification";
import { getAuthError, validateEmail, validatePassword } from "@/lib/auth";

type Errors = { firstName?: string; emailAddress?: string; password?: string; code?: string; form?: string };

const SignUp = () => {
    const { signUp } = useSignUp();

    const [firstName, setFirstName] = useState('');
    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<Errors>({});
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState<'form' | 'verify'>('form');
    /** Email actually sent to Clerk; the input may change while the request is pending. */
    const [submittedEmail, setSubmittedEmail] = useState('');

    const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
    const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

    const setFieldError = (field: keyof Errors, message?: string) =>
        setErrors((prev) => ({ ...prev, [field]: message, form: undefined }));

    const applyError = (error: unknown) => {
        const { field, message } = getAuthError(error);
        setErrors((prev) => ({ ...prev, [field]: message }));
    };

    const handleSignUp = async () => {
        const next: Errors = {
            emailAddress: validateEmail(emailAddress),
            password: validatePassword(password),
        };
        setErrors(next);
        if (next.emailAddress || next.password || !signUp) return;

        const email = emailAddress.trim();
        setLoading(true);
        try {
            const { error } = await signUp.password({
                emailAddress: email,
                password,
                ...(firstName.trim() ? { firstName: firstName.trim() } : {}),
            });
            if (error) return applyError(error);

            const { error: sendError } = await signUp.verifications.sendEmailCode();
            if (sendError) return applyError(sendError);

            setSubmittedEmail(email);
            setStep('verify');
        } catch (e) {
            applyError(e);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (code: string) => {
        if (!signUp) return;
        setLoading(true);
        try {
            const { error } = await signUp.verifications.verifyEmailCode({ code });
            if (error) return applyError(error);

            if (signUp.status === 'complete') {
                const { error: finalizeError } = await signUp.finalize();
                if (finalizeError) applyError(finalizeError);
                // Route guards redirect to the app once the session is active.
            } else {
                setErrors({ form: 'We need a bit more information to finish creating your account.' });
            }
        } catch (e) {
            applyError(e);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (!signUp) return;
        setErrors({});
        const { error } = await signUp.verifications.sendEmailCode();
        if (error) applyError(error);
    };

    if (step === 'verify') {
        return (
            <AuthShell title="Check your inbox" subtitle="Confirm your email to secure your account">
                <CodeVerification
                    email={submittedEmail}
                    error={errors.code ?? errors.form}
                    loading={loading}
                    submitLabel="Verify and create account"
                    onSubmit={handleVerify}
                    onResend={handleResend}
                    onBack={() => { setErrors({}); setStep('form'); }}
                    clearError={() => setErrors({})}
                />
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title="Create your account"
            subtitle="Track every subscription in one place and never miss a renewal"
            footer={
                <Text className="auth-helper mt-6 text-center">
                    Free to start · No card required · Your data stays private
                </Text>
            }
        >
            <View className="auth-form">
                <AuthInput
                    label="First name (optional)"
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="What should we call you?"
                    autoCapitalize="words"
                    textContentType="givenName"
                    autoComplete="name-given"
                    returnKeyType="next"
                    onSubmitEditing={() => emailRef.current?.focus()}
                />
                <AuthInput
                    ref={emailRef}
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
                    onBlur={() => password && setFieldError('password', validatePassword(password))}
                    placeholder="Create a password"
                    secure
                    autoCapitalize="none"
                    textContentType="newPassword"
                    autoComplete="new-password"
                    returnKeyType="go"
                    onSubmitEditing={handleSignUp}
                    error={errors.password}
                />
                {!errors.password && <Text className="auth-helper -mt-2 text-xs">At least 8 characters, with a letter and a number.</Text>}

                {!!errors.form && <Text className="auth-error" accessibilityLiveRegion="polite">{errors.form}</Text>}

                <AuthButton title="Create account" onPress={handleSignUp} loading={loading} />
                {/* Required for bot protection on web; ignored on iOS/Android */}
                <View nativeID="clerk-captcha" />
            </View>

            <View className="auth-link-row">
                <Text className="auth-link-copy">Already have an account?</Text>
                <Link href="/(auth)/sign-in" replace>
                    <Text className="auth-link">Sign in</Text>
                </Link>
            </View>
        </AuthShell>
    );
};

export default SignUp;
