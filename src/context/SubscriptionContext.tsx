import { devLog, devWarn } from '../lib/log';
import React, { createContext, useContext, useEffect, useState } from 'react';
import Purchases, { CustomerInfo } from 'react-native-purchases';
import { isPremium, initRevenueCat } from '@/services/revenuecat';

import { BETA_PAYMENTS_ENABLED } from "@/constants/features";

type SubscriptionContextType = {
    isPremium: boolean;
    isLoading: boolean;
    refresh: () => Promise<void>;
};

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
    const [premium, setPremium] = useState(false);
    const [loading, setLoading] = useState(BETA_PAYMENTS_ENABLED);

    const updateState = (info: CustomerInfo) => {
        const active = isPremium(info);
        setPremium(active);
        setLoading(false);
    };

    const refresh = async () => {
        if (!BETA_PAYMENTS_ENABLED) return;
        try {
            const info = await Purchases.getCustomerInfo();
            updateState(info);
        } catch (e) {
            devWarn('Failed to refresh subscription status');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!BETA_PAYMENTS_ENABLED) return;
        const init = async () => {
            // Ensure SDK is initialized first!
            await initRevenueCat();
            refresh();
        };
        init();

        // Listen for updates (purchases, restores, etc.)
        const listener = (info: CustomerInfo) => {
            devLog('Customer info updated');
            updateState(info);
        };

        Purchases.addCustomerInfoUpdateListener(listener);

        return () => {
            Purchases.removeCustomerInfoUpdateListener(listener);
        };
    }, []);

    return (
        <SubscriptionContext.Provider value={{ isPremium: premium, isLoading: loading, refresh }}>
            {children}
        </SubscriptionContext.Provider>
    );
}

export function useSubscription() {
    const context = useContext(SubscriptionContext);
    if (!context) {
        throw new Error('useSubscription must be used within a SubscriptionProvider');
    }
    return context;
}
