import { useMemo, useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { styled } from 'nativewind';
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { HOME_SUBSCRIPTIONS } from "@/constants/data";
import SubscriptionCard from "@/components/SubscriptionCard";
import { posthog } from "@/lib/posthog";

const SafeAreaView = styled(RNSafeAreaView);

const Subscriptions = () => {
    const [query, setQuery] = useState("");
    const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<string | null>(null);

    const filteredSubscriptions = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return HOME_SUBSCRIPTIONS;

        return HOME_SUBSCRIPTIONS.filter((subscription) =>
            [subscription.name, subscription.category, subscription.plan]
                .some((field) => field?.toLowerCase().includes(term))
        );
    }, [query]);

    const handleSubscriptionPress = (subscriptionId: string) => {
        const isExpanding = expandedSubscriptionId !== subscriptionId;

        posthog?.capture('subscription_details_toggled', { is_expanding: isExpanding });
        setExpandedSubscriptionId(isExpanding ? subscriptionId : null);
    };

    return (
        <SafeAreaView className="flex-1 bg-background p-5">
            <Text className="text-2xl font-bold mb-4">Subscriptions</Text>

            <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search subscriptions"
                autoCorrect={false}
                autoCapitalize="none"
                clearButtonMode="while-editing"
                returnKeyType="search"
                accessibilityLabel="Search subscriptions"
                className="mb-5 rounded-2xl border border-black/10 bg-white px-4 py-3 text-base"
            />

            <FlatList
                data={filteredSubscriptions}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <SubscriptionCard
                        {...item}
                        expanded={expandedSubscriptionId === item.id}
                        onPress={() => handleSubscriptionPress(item.id)}
                    />
                )}
                extraData={expandedSubscriptionId}
                ItemSeparatorComponent={() => <View className="h-4"/>}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                ListEmptyComponent={
                    <Text className="home-empty-state">
                        {query.trim() ? `No subscriptions match "${query.trim()}".` : "No subscriptions yet."}
                    </Text>
                }
                contentContainerClassName="pb-30"
            />
        </SafeAreaView>
    );
}

export default Subscriptions;
