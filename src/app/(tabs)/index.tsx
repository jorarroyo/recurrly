import "@/global.css"
import { Image, View, Text, FlatList, Pressable } from "react-native";
import { styled } from 'nativewind';
import images from '@/constants/images';
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { HOME_BALANCE, HOME_SUBSCRIPTIONS, HOME_USER, UPCOMING_SUBSCRIPTIONS } from "@/constants/data";
import { icons } from "@/constants/icons";
import { formatCurrency } from "@/lib/utils";
import dayjs from "dayjs";
import ListHeading from "@/components/ListHeading";
import UpcomingSubscriptionCard from "@/components/UpcomingSubscriptionCard";
import SubscriptionCard from "@/components/SubscriptionCard";
import CreateSubscriptionModal from "@/components/CreateSubscriptionModal";
import { useState } from "react";
import { useUser } from "@clerk/expo";
import { posthog } from "@/lib/posthog";

const SafeAreaView = styled(RNSafeAreaView);

export default function App() {
    const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<string | null>(null);
    const [subscriptions, setSubscriptions] = useState<Subscription[]>(HOME_SUBSCRIPTIONS);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const { user } = useUser();
    const displayName = user?.firstName || user?.primaryEmailAddress?.emailAddress?.split("@")[0] || HOME_USER.name;
    const avatarSource = user?.hasImage ? { uri: user.imageUrl } : images.avatar;

    const handleSubscriptionPress = (subscriptionId: string) => {
        const isExpanding = expandedSubscriptionId !== subscriptionId;

        posthog?.capture('subscription_details_toggled', { is_expanding: isExpanding });
        posthog?.logger.info("subscription_details_toggled", { is_expanding: isExpanding });
        setExpandedSubscriptionId(isExpanding ? subscriptionId : null);
    };

    const handleCreateSubscription = (subscription: Subscription) => {
        posthog?.capture('subscription_created', {
            category: subscription.category ?? null,
            frequency: subscription.frequency ?? null,
        });
        setSubscriptions((prev) => [subscription, ...prev]);
    };

    return (
        <SafeAreaView className="flex-1 bg-background p-5">
            <FlatList
                ListHeaderComponent={() => (
                    <>
                        <View className="home-header">
                            <View className="home-user">
                                <Image source={avatarSource} className="home-avatar"/>
                                <Text className="home-user-name">{displayName}</Text>
                            </View>

                            <Pressable
                                onPress={() => setIsCreateModalVisible(true)}
                                accessibilityRole="button"
                                accessibilityLabel="Add subscription"
                                hitSlop={8}
                            >
                                <Image source={icons.add} className="home-add-icon"/>
                            </Pressable>
                        </View>

                        <View className="home-balance-card">
                            <Text className="home-balance-label">Balance</Text>

                            <View className="home-balance-row">
                                <Text className="home-balance-amount">
                                    {formatCurrency(HOME_BALANCE.amount)}
                                </Text>
                                <Text className="home-balance-date">
                                    {dayjs(HOME_BALANCE.nextRenewalDate).format('MM/DD')}
                                </Text>
                            </View>
                        </View>

                        <View className="mb-5">
                            <ListHeading title="Upcoming"/>

                            <FlatList
                                data={UPCOMING_SUBSCRIPTIONS}
                                renderItem={({item}) => (<UpcomingSubscriptionCard {...item} />)}
                                keyExtractor={(item) => item.id}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                ListEmptyComponent={<Text className="home-empty-state">No upcoming renewals yet.</Text>}
                            />
                        </View>

                        <ListHeading title="All Subscriptions"/>
                    </>
                )}
                data={subscriptions}
                keyExtractor={(item) => item.id}
                renderItem={({item}) => (
                    <SubscriptionCard
                        {...item}
                        expanded={expandedSubscriptionId === item.id}
                        onPress={() => handleSubscriptionPress(item.id)}
                    />
                )}
                extraData={expandedSubscriptionId}
                ItemSeparatorComponent={() => <View className="h-4"/>}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={<Text className="home-empty-state">No subscriptions yet.</Text>}
                contentContainerClassName="pb-30"
            />

            <CreateSubscriptionModal
                visible={isCreateModalVisible}
                onClose={() => setIsCreateModalVisible(false)}
                onCreate={handleCreateSubscription}
            />
        </SafeAreaView>
    );
}