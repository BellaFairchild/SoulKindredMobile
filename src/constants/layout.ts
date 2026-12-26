export const TAB_BAR_HEIGHT = 90;
export const TAB_BAR_BOTTOM_MARGIN = 10;
export const CENTER_BUTTON_OVERHANG = 26;

// Extra room so the last item can scroll fully above the raised center button and its glow.
export const TAB_BAR_CLEARANCE =
  TAB_BAR_HEIGHT + TAB_BAR_BOTTOM_MARGIN + CENTER_BUTTON_OVERHANG + 64; // 190

export function tabBarScrollPadding(bottomInset: number) {
  return TAB_BAR_CLEARANCE + bottomInset;
}
