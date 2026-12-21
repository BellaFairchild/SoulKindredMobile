import type { ImageSource } from "expo-image";

type ArtworkVariants = { readonly hero: ImageSource; readonly desktop: ImageSource; readonly mobile: ImageSource; readonly description: string };

// Static asset references keep every variant available offline in Expo.
export const SANCTUARY_ARTWORK = {
    "companion-cabin": {
        hero: require("../../assets/images/sanctuaries/artwork/companion-cabin-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/companion-cabin-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/companion-cabin-mobile.jpg"),
        description: "Aria holds a mug beside a glowing stove in a timber cabin overlooking a mountain lake at twilight.",
    },
    "worry-fire": {
        hero: require("../../assets/images/sanctuaries/artwork/worry-fire-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/worry-fire-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/worry-fire-mobile.jpg"),
        description: "A small campfire glows in a blue-hour pine clearing beside Aria and a canvas tent.",
    },
    "reflection-lake": {
        hero: require("../../assets/images/sanctuaries/artwork/reflection-lake-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/reflection-lake-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/reflection-lake-mobile.jpg"),
        description: "A cedar chair faces the sunset over a still lake at the end of a wooden dock.",
    },
    "moonflower-nook": {
        hero: require("../../assets/images/sanctuaries/artwork/moonflower-nook-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/moonflower-nook-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/moonflower-nook-mobile.jpg"),
        description: "A moonlit porch swing with an indigo quilt hangs by a warm lantern and white flowers.",
    },
    "rainlight-study": {
        hero: require("../../assets/images/sanctuaries/artwork/rainlight-study-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/rainlight-study-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/rainlight-study-mobile.jpg"),
        description: "A black office chair sits beside a lamplit desk; Aria reads in a moss-green beanbag by the rainy window.",
    },
    "beach-bungalow": {
        hero: require("../../assets/images/sanctuaries/artwork/beach-bungalow-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/beach-bungalow-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/beach-bungalow-mobile.jpg"),
        description: "A quiet timber beach veranda and sun-faded fabric look toward pale sand and calm evening surf.",
    },
    "lake-cabin": {
        hero: require("../../assets/images/sanctuaries/artwork/lake-cabin-hero.jpg"),
        desktop: require("../../assets/images/sanctuaries/artwork/lake-cabin-desktop.jpg"),
        mobile: require("../../assets/images/sanctuaries/artwork/lake-cabin-mobile.jpg"),
        description: "A warmly lit log cabin porch overlooks a misty mountain lake in the early morning.",
    },
} as const satisfies Record<string, ArtworkVariants>;

export type SanctuaryArtworkId = keyof typeof SANCTUARY_ARTWORK;

export const ARTWORK_ONLY_WORLDS = [
    { id: "moonflower-nook", title: "Moonflower Nook", category: "Nature", subtitle: "A quiet porch swing under moonlight." },
    { id: "rainlight-study", title: "Rainlight Study", category: "Sanctuary", subtitle: "A lamplit desk and quiet rain against the window." },
    { id: "beach-bungalow", title: "Beach Bungalow", category: "Water", subtitle: "A sheltered veranda looking out to the ocean." },
    { id: "lake-cabin", title: "Lake Cabin", category: "Water", subtitle: "A cedar porch overlooking a misty lake." },
] as const satisfies readonly { id: SanctuaryArtworkId; title: string; category: string; subtitle: string }[];
