/**
 * Local static assets exported from the SoulKindred Figma prototype.
 * All assets live locally under assets/figma/ — no temporary Figma URLs are referenced at runtime.
 */

export const HOME_IMAGES = {
  brandMark: require('../../../assets/figma/home/brand-mark.png'),
  companionAvatar: require('../../../assets/figma/home/companion-avatar.png'),
  sanctuaryCabin: require('../../../assets/figma/home/sanctuary-cabin.png'),
  worldReflectionLake: require('../../../assets/figma/home/world-reflection-lake.png'),
  worldWorryFire: require('../../../assets/figma/home/world-worry-fire.png'),
  worldSandyBeach: require('../../../assets/figma/home/world-sandy-beach.png'),
} as const;

export const HOME_EMOJIS = {
  bell: require('../../../assets/figma/home/emoji-bell.png'),
  checkin: require('../../../assets/figma/home/emoji-checkin.png'),
  map: require('../../../assets/figma/home/emoji-map.png'),
  tea: require('../../../assets/figma/home/emoji-tea.png'),
  spark: require('../../../assets/figma/home/icon-spark.png'),
} as const;

/** Crisp 40×40 3D sculpted vector icons from the Figma Design System. */
export const ICONS_3D = {
  home: require('../../../assets/figma/icons/icon-3d-home.svg'),
  journal: require('../../../assets/figma/icons/icon-3d-journal.svg'),
  chat: require('../../../assets/figma/icons/icon-3d-chat.svg'),
  wellness: require('../../../assets/figma/icons/icon-3d-wellness.svg'),
  kindreds: require('../../../assets/figma/icons/icon-3d-kindreds.svg'),
  creator: require('../../../assets/figma/icons/icon-3d-creator.svg'),
  worlds: require('../../../assets/figma/icons/icon-3d-worlds.svg'),
  passport: require('../../../assets/figma/icons/icon-3d-passport.svg'),
  rewards: require('../../../assets/figma/icons/icon-3d-rewards.svg'),
  boutique: require('../../../assets/figma/icons/icon-3d-boutique.svg'),
  notifications: require('../../../assets/figma/icons/icon-3d-notifications.svg'),
  subscription: require('../../../assets/figma/icons/icon-3d-subscription.svg'),
  profile: require('../../../assets/figma/icons/icon-3d-profile.svg'),
  settings: require('../../../assets/figma/icons/icon-3d-settings.svg'),
  help: require('../../../assets/figma/icons/icon-3d-help.svg'),
  themeDark: require('../../../assets/figma/icons/icon-3d-theme-dark.svg'),
  themeLight: require('../../../assets/figma/icons/icon-3d-theme-light.svg'),
  themeSystem: require('../../../assets/figma/icons/icon-3d-theme-system.svg'),
} as const;

export const NAV_3D_ICONS = {
  home: ICONS_3D.home,
  journal: ICONS_3D.journal,
  chat: ICONS_3D.chat,
  wellness: ICONS_3D.wellness,
} as const;

/** Custom 120×120 vector mood & wellness icons from the Figma Design System. */
export const WELLNESS_EMOJIS = {
  low: require('../../../assets/figma/emojis/emoji-low.svg'),
  uneasy: require('../../../assets/figma/emojis/emoji-uneasy.svg'),
  okay: require('../../../assets/figma/emojis/emoji-okay.svg'),
  good: require('../../../assets/figma/emojis/emoji-good.svg'),
  bright: require('../../../assets/figma/emojis/emoji-bright.svg'),
  breathing: require('../../../assets/figma/emojis/emoji-breathing.svg'),
  relaxation: require('../../../assets/figma/emojis/emoji-relaxation.svg'),
  grounding: require('../../../assets/figma/emojis/emoji-grounding.svg'),
  windDown: require('../../../assets/figma/emojis/emoji-wind-down.svg'),
  worryFire: require('../../../assets/figma/emojis/emoji-worry-fire.svg'),
  quietTime: require('../../../assets/figma/emojis/emoji-quiet-time.svg'),
  gratitude: require('../../../assets/figma/emojis/emoji-gratitude.svg'),
  favorite: require('../../../assets/figma/emojis/emoji-favorite.svg'),
  nature: require('../../../assets/figma/emojis/emoji-nature.svg'),
  peaceful: require('../../../assets/figma/emojis/emoji-peaceful.svg'),
  sparks: require('../../../assets/figma/emojis/emoji-sparks.svg'),
  notifications: require('../../../assets/figma/emojis/emoji-notifications.svg'),
  map: require('../../../assets/figma/emojis/emoji-map.svg'),
} as const;

export const HOME_SVG_ICONS = {
  menu: { source: require('../../../assets/figma/home/icon-menu.svg'), width: 24, height: 24 },
  moon: { source: require('../../../assets/figma/home/icon-moon.svg'), width: 22, height: 22 },
  calendar: { source: require('../../../assets/figma/home/icon-calendar.svg'), width: 24, height: 24 },
  expand: { source: require('../../../assets/figma/home/icon-expand.svg'), width: 24, height: 24 },
  mic: { source: require('../../../assets/figma/home/icon-mic.svg'), width: 24, height: 24 },
  ambienceOff: { source: require('../../../assets/figma/home/icon-ambience-off.svg'), width: 24, height: 24 },
  heart: { source: require('../../../assets/figma/home/icon-heart.svg'), width: 22, height: 22 },
  arrowWhite: { source: require('../../../assets/figma/home/icon-arrow-white.svg'), width: 22, height: 22 },
  talkMic: { source: require('../../../assets/figma/home/icon-talk-mic.svg'), width: 24, height: 24 },
  chevronRight: { source: require('../../../assets/figma/home/icon-chevron-right.svg'), width: 21, height: 21 },
  chevronDown: { source: require('../../../assets/figma/home/icon-chevron-down.svg'), width: 9, height: 16 },
  arrowCyan: { source: require('../../../assets/figma/home/icon-arrow-cyan.svg'), width: 21, height: 21 },
  arrowCircle: { source: require('../../../assets/figma/home/icon-arrow-circle.svg'), width: 21, height: 21 },
  stardustArc: { source: require('../../../assets/figma/home/stardust-arc.svg'), width: 82, height: 47 },
} as const;
