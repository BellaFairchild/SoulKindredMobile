import React from 'react';
import { Redirect } from 'expo-router';

export default function VaultRedirect() {
  return <Redirect href="/(drawer)/vault" />;
}
