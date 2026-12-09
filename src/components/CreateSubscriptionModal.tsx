import { useState } from "react";
import {
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import clsx from "clsx";
import dayjs from "dayjs";
import { icons } from "@/constants/icons";
import { colors } from "@/constants/theme";
import { posthog } from "@/lib/posthog";

const FREQUENCIES = ["Monthly", "Yearly"] as const;
type Frequency = (typeof FREQUENCIES)[number];

const CATEGORIES = [
    "Entertainment",
    "AI Tools",
    "Developer Tools",
    "Design",
    "Productivity",
    "Cloud",
    "Music",
    "Other",
] as const;
type Category = (typeof CATEGORIES)[number];

const CATEGORY_COLORS: Record<Category, string> = {
    Entertainment: "#f8c8dc",
    "AI Tools": "#b8d4e3",
    "Developer Tools": "#e8def8",
    Design: "#f5c542",
    Productivity: "#c9f0d6",
    Cloud: "#cfe2ff",
    Music: "#b8e8d0",
    Other: "#e5e5e5",
};

interface CreateSubscriptionModalProps {
    visible: boolean;
    onClose: () => void;
    onCreate: (subscription: Subscription) => void;
}

const slugify = (value: string) =>
    value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const CreateSubscriptionModal = ({ visible, onClose, onCreate }: CreateSubscriptionModalProps) => {
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [frequency, setFrequency] = useState<Frequency>("Monthly");
    const [category, setCategory] = useState<Category>("Entertainment");

    const trimmedName = name.trim();
    const parsedPrice = Number(price.replace(",", ".").trim());
    const isValid = trimmedName.length > 0 && price.trim() !== "" && Number.isFinite(parsedPrice) && parsedPrice > 0;

    const resetForm = () => {
        setName("");
        setPrice("");
        setFrequency("Monthly");
        setCategory("Entertainment");
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const handleSubmit = () => {
        if (!isValid) return;

        const now = dayjs();
        const subscription: Subscription = {
            id: `${slugify(trimmedName) || "subscription"}-${Date.now()}`,
            name: trimmedName,
            price: parsedPrice,
            currency: "USD",
            frequency,
            billing: frequency,
            category,
            status: "active",
            startDate: now.toISOString(),
            renewalDate: now.add(1, frequency === "Monthly" ? "month" : "year").toISOString(),
            icon: icons.wallet,
            color: CATEGORY_COLORS[category],
        };

        onCreate(subscription);

        posthog?.capture('subscription_created', {
            subscription_name: name.trim(),
            subscription_price: parsedPrice,
            subscription_frequency: frequency,
            subscription_category: category,
        });

        handleClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1"
            >
                <View className="modal-overlay">
                    <Pressable
                        className="absolute inset-0"
                        onPress={handleClose}
                        accessibilityLabel="Dismiss"
                    />

                    <View className="modal-container">
                        <View className="modal-header">
                            <Text className="modal-title">New Subscription</Text>
                            <Pressable
                                onPress={handleClose}
                                className="modal-close"
                                accessibilityRole="button"
                                accessibilityLabel="Close"
                                hitSlop={8}
                            >
                                <Text className="modal-close-text">✕</Text>
                            </Pressable>
                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerClassName="modal-body"
                        >
                            <View className="auth-field">
                                <Text className="auth-label">Name</Text>
                                <TextInput
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="e.g. Netflix"
                                    placeholderTextColor={colors.mutedForeground}
                                    className="auth-input"
                                    returnKeyType="next"
                                />
                            </View>

                            <View className="auth-field">
                                <Text className="auth-label">Price</Text>
                                <TextInput
                                    value={price}
                                    onChangeText={setPrice}
                                    placeholder="0.00"
                                    placeholderTextColor={colors.mutedForeground}
                                    keyboardType="decimal-pad"
                                    className="auth-input"
                                />
                            </View>

                            <View className="auth-field">
                                <Text className="auth-label">Frequency</Text>
                                <View className="picker-row">
                                    {FREQUENCIES.map((option) => {
                                        const active = frequency === option;
                                        return (
                                            <Pressable
                                                key={option}
                                                onPress={() => setFrequency(option)}
                                                className={clsx("picker-option", active && "picker-option-active")}
                                                accessibilityRole="button"
                                                accessibilityState={{ selected: active }}
                                            >
                                                <Text className={clsx("picker-option-text", active && "picker-option-text-active")}>
                                                    {option}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            </View>

                            <View className="auth-field">
                                <Text className="auth-label">Category</Text>
                                <View className="category-scroll">
                                    {CATEGORIES.map((option) => {
                                        const active = category === option;
                                        return (
                                            <Pressable
                                                key={option}
                                                onPress={() => setCategory(option)}
                                                className={clsx("category-chip", active && "category-chip-active")}
                                                accessibilityRole="button"
                                                accessibilityState={{ selected: active }}
                                            >
                                                <Text className={clsx("category-chip-text", active && "category-chip-text-active")}>
                                                    {option}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            </View>

                            <Pressable
                                onPress={handleSubmit}
                                disabled={!isValid}
                                className={clsx("auth-button", !isValid && "auth-button-disabled", "active:opacity-80")}
                                accessibilityRole="button"
                                accessibilityLabel="Add Subscription"
                                accessibilityState={{ disabled: !isValid }}
                            >
                                <Text className="auth-button-text">Add Subscription</Text>
                            </Pressable>
                        </ScrollView>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default CreateSubscriptionModal;
