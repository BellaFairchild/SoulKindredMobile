import React from 'react';
import { render } from '@testing-library/react-native';
import { ProfileSettingsScreen } from '../ProfileSettingsScreen';

// Mock expo-router
jest.mock('expo-router', () => ({
    useRouter: () => ({
        back: jest.fn(),
        push: jest.fn(),
    }),
}));

describe('ProfileSettingsScreen', () => {
    it('renders correctly for account section', async () => {
        const { getByText } = await render(<ProfileSettingsScreen section="account" />);
        expect(getByText('Account Details')).toBeTruthy();
    });

    it('renders correctly for privacy section', async () => {
        const { getByText } = await render(<ProfileSettingsScreen section="privacy" />);
        expect(getByText('Privacy and Security')).toBeTruthy();
    });

    it('renders configuration text', async () => {
        const { getByText } = await render(<ProfileSettingsScreen section="general" />);
        expect(getByText('Configuring: general')).toBeTruthy();
    });
});
