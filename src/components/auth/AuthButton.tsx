import { ActivityIndicator, Pressable, Text } from "react-native";
import clsx from "clsx";
import { colors } from "@/constants/theme";

interface AuthButtonProps {
    title: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    variant?: 'primary' | 'secondary';
}

const AuthButton = ({ title, onPress, loading, disabled, variant = 'primary' }: AuthButtonProps) => {
    const isDisabled = disabled || loading;
    const primary = variant === 'primary';

    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
            className={clsx(
                primary ? 'auth-button' : 'auth-secondary-button',
                primary && isDisabled && 'auth-button-disabled',
                'active:opacity-80',
            )}
        >
            {loading ? (
                <ActivityIndicator color={primary ? colors.background : colors.accent} />
            ) : (
                <Text className={primary ? 'auth-button-text' : 'auth-secondary-button-text'}>{title}</Text>
            )}
        </Pressable>
    );
};

export default AuthButton;
