import type { ReactNode } from 'react';
import {
  SoulScreen,
  BodyText,
  GradientButton,
  GlassButton,
} from '@/components/home/SoulUI';

export function Screen({
  title,
  children,
  tab = false,
  hideHeader = false,
}: {
  title: string;
  children: ReactNode;
  tab?: boolean;
  hideHeader?: boolean;
}) {
  return (
    <SoulScreen
      title={title}
      eyebrow="SOULKINDRED"
      tab={tab}
      hideAppHeader={hideHeader}
    >
      {children}
    </SoulScreen>
  );
}

export function Copy({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return <BodyText alert={alert} muted={false}>{children}</BodyText>;
}

export function Action({
  label,
  onPress,
  disabled,
  selected,
  subtle,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  subtle?: boolean;
}) {
  const outlined = selected === false || subtle;
  if (outlined) {
    return (
      <GlassButton
        full
        label={label}
        onPress={onPress}
        disabled={disabled}
        selected={selected}
      />
    );
  }
  return <GradientButton full label={label} onPress={onPress} disabled={disabled} />;
}
