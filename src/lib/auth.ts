const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const validateEmail = (value: string): string | undefined => {
    const email = value.trim();
    if (!email) return 'Enter your email address';
    if (!EMAIL_REGEX.test(email)) return 'Enter a valid email address';
    return undefined;
};

export const validatePassword = (value: string, { strict = true } = {}): string | undefined => {
    if (!value) return 'Enter your password';
    if (!strict) return undefined;
    if (value.length < 8) return 'Use at least 8 characters';
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number';
    return undefined;
};

export const validateCode = (value: string): string | undefined => {
    if (!/^\d{6}$/.test(value.trim())) return 'Enter the 6-digit code';
    return undefined;
};

type FieldName = 'emailAddress' | 'password' | 'code' | 'form';

export interface AuthErrorResult {
    field: FieldName;
    message: string;
}

const FRIENDLY_MESSAGES: Record<string, AuthErrorResult> = {
    form_identifier_exists: { field: 'emailAddress', message: 'An account with this email already exists. Try signing in.' },
    form_identifier_not_found: { field: 'emailAddress', message: "We couldn't find an account with that email." },
    form_password_incorrect: { field: 'password', message: 'Incorrect password. Please try again.' },
    form_password_pwned: { field: 'password', message: 'This password appeared in a data breach. Please choose another.' },
    form_password_length_too_short: { field: 'password', message: 'Use at least 8 characters' },
    form_password_validation_failed: { field: 'password', message: 'Incorrect password. Please try again.' },
    form_param_format_invalid: { field: 'emailAddress', message: 'Enter a valid email address' },
    form_code_incorrect: { field: 'code', message: "That code isn't right. Check your email and try again." },
    verification_expired: { field: 'code', message: 'This code has expired. Request a new one.' },
    verification_failed: { field: 'code', message: 'Too many attempts. Request a new code.' },
    too_many_requests: { field: 'form', message: 'Too many attempts. Please wait a moment and try again.' },
    user_locked: { field: 'form', message: 'Your account is temporarily locked. Please try again later.' },
    session_exists: { field: 'form', message: "You're already signed in." },
    strategy_for_user_invalid: { field: 'form', message: 'This account uses a different sign-in method.' },
};

const GENERIC: AuthErrorResult = { field: 'form', message: 'Something went wrong. Please try again.' };

/** Maps auth provider errors to friendly, brand-neutral copy. */
export const getAuthError = (error: unknown): AuthErrorResult => {
    if (!error || typeof error !== 'object') return GENERIC;
    const err = error as { code?: string; errors?: { code?: string }[] };
    const code = err.errors?.[0]?.code ?? err.code;
    if (code && FRIENDLY_MESSAGES[code]) return FRIENDLY_MESSAGES[code];
    if (code === 'network_error' || code?.includes('network')) {
        return { field: 'form', message: 'No connection. Check your internet and try again.' };
    }
    return GENERIC;
};
