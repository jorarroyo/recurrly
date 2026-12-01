import { useState, type ComponentRef, type Ref } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";
import clsx from "clsx";
import { colors } from "@/constants/theme";

interface AuthInputProps extends TextInputProps {
    label: string;
    error?: string;
    secure?: boolean;
    ref?: Ref<ComponentRef<typeof TextInput>>;
}

const AuthInput = ({ label, error, secure, ref, ...props }: AuthInputProps) => {
    const [hidden, setHidden] = useState(true);

    return (
        <View className="auth-field">
            <Text className="auth-label">{label}</Text>
            <View className="justify-center">
                <TextInput
                    ref={ref}
                    className={clsx('auth-input', secure && 'pr-16', error && 'auth-input-error')}
                    placeholderTextColor={colors.mutedForeground}
                    secureTextEntry={secure && hidden}
                    autoCorrect={false}
                    accessibilityLabel={label}
                    accessibilityHint={error}
                    {...props}
                />
                {secure && (
                    <Pressable
                        onPress={() => setHidden((h) => !h)}
                        hitSlop={10}
                        className="absolute right-4"
                        accessibilityRole="button"
                        accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
                    >
                        <Text className="auth-link">{hidden ? 'Show' : 'Hide'}</Text>
                    </Pressable>
                )}
            </View>
            {!!error && <Text className="auth-error" accessibilityLiveRegion="polite">{error}</Text>}
        </View>
    );
};

export default AuthInput;
