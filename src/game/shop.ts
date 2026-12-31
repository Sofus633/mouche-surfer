export type HatId =
  | 'none'
  | 'velvet_tophat'
  | 'crown'
  | 'mushroom_cap'
  | 'explorer'
  | 'wizard'
  | 'pirate'
  | 'halo';

export type PlayerSpeciesId = 'fly' | 'bee' | 'ladybug' | 'butterfly' | 'dragonfly';
export type ChaserSpeciesId = 'tarantula' | 'frog' | 'fox' | 'owl';

export interface ShopItem<T extends string> {
  id: T;
  name: string;
  description: string;
  price: number;
  icon: string;
  accent: string;
  skillBadge?: string;
  skillDescription?: string;
}

export interface HatSkill {
  title: string;
  shortBadge: string;
  description: string;
  currencyMultiplier: number;
  bonusLootChance: number;
  nearMissCurrency: number;
  speedMultiplier: number;
  radarRange: number;
  passiveMagnetRadius: number;
  powerupDurationMult: number;
  immortalityBonusSec: number;
  webCostMultiplier: number;
  immuneNatureTraps: boolean;
  autoShieldInterval: number;
}

export const HAT_SKILLS: Record<HatId, HatSkill> = {
  none: {
    title: 'Aucune compétence',
    shortBadge: '',
    description: 'Aucune compétence active.',
    currencyMultiplier: 1,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1,
    immortalityBonusSec: 0,
    webCostMultiplier: 1,
    immuneNatureTraps: false,
    autoShieldInterval: 0,
  },
  velvet_tophat: {
    title: 'Charme de Soie',
    shortBadge: '🎩 -40% toiles',
    description: '-40% coût pour sortir des toiles & +15% score esquive',
    currencyMultiplier: 1,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1,
    immortalityBonusSec: 0,
    webCostMultiplier: 0.6,
    immuneNatureTraps: false,
    autoShieldInterval: 0,
  },
  crown: {
    title: 'Récolte Royale',
    shortBadge: '👑 ×2 Trésors',
    description: 'Double tous les Trésors récoltés (×2 Pollen, Sable, Flocons...)',
    currencyMultiplier: 2,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1,
    immortalityBonusSec: 0,
    webCostMultiplier: 1,
    immuneNatureTraps: false,
    autoShieldInterval: 0,
  },
  mushroom_cap: {
    title: 'Immunité Forêt',
    shortBadge: '🍄 Anti-Spores & Ronces',
    description: 'Traverse ronces & spores toxiques (+40 pts & +1 Trésor) · +15% durée bonus',
    currencyMultiplier: 1,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1.15,
    immortalityBonusSec: 0,
    webCostMultiplier: 1,
    immuneNatureTraps: true,
    autoShieldInterval: 0,
  },
  explorer: {
    title: "Boussole d'Aventurier",
    shortBadge: '🧭 +18% Vitesse · Radar XL',
    description: '+18% vitesse de croisière & portée du radar étendue à 80 m',
    currencyMultiplier: 1,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1.18,
    radarRange: 80,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1,
    immortalityBonusSec: 0,
    webCostMultiplier: 1,
    immuneNatureTraps: false,
    autoShieldInterval: 0,
  },
  wizard: {
    title: 'Aura Magnétique',
    shortBadge: '🧙 Aimant passif · +40% fioles',
    description: 'Attire automatiquement les Trésors proches (11 m) & +40% durée des fioles',
    currencyMultiplier: 1,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 11,
    powerupDurationMult: 1.4,
    immortalityBonusSec: 0,
    webCostMultiplier: 1,
    immuneNatureTraps: false,
    autoShieldInterval: 0,
  },
  pirate: {
    title: 'Butin de Corsaire',
    shortBadge: '🏴‍☠️ +50% butin · +1/esquive',
    description: '50% de chance de +1 Trésor bonus & +1 Trésor par esquive/destruction',
    currencyMultiplier: 1,
    bonusLootChance: 0.5,
    nearMissCurrency: 1,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1,
    immortalityBonusSec: 0,
    webCostMultiplier: 1,
    immuneNatureTraps: false,
    autoShieldInterval: 0,
  },
  halo: {
    title: 'Grâce Céleste',
    shortBadge: '😇 Bouclier auto · +3s Immort.',
    description: 'Bouclier au départ, régénéré toutes les 35 s & +3 s d’Immortalité',
    currencyMultiplier: 1,
    bonusLootChance: 0,
    nearMissCurrency: 0,
    speedMultiplier: 1,
    radarRange: 55,
    passiveMagnetRadius: 0,
    powerupDurationMult: 1,
    immortalityBonusSec: 3,
    webCostMultiplier: 1,
    immuneNatureTraps: false,
    autoShieldInterval: 35,
  },
};

export function getHatSkill(id: HatId): HatSkill {
  return HAT_SKILLS[id] ?? HAT_SKILLS.none;
}

export interface ShopState {
  bankPollen: number;
  unlockedHats: HatId[];
  unlockedPlayerSpecies: PlayerSpeciesId[];
  unlockedChaserSpecies: ChaserSpeciesId[];
  equippedPlayerHat: HatId;
  equippedChaserHat: HatId;
  equippedPlayerSpecies: PlayerSpeciesId;
  equippedChaserSpecies: ChaserSpeciesId;
}

export interface ShopActionResult {
  ok: boolean;
  bought: boolean;
  message: string;
}

export const HAT_CATALOG: readonly ShopItem<HatId>[] = [
  {
    id: 'none',
    name: 'Aucun',
    description: 'Tête nue pour voler plus léger.',
    price: 0,
    icon: '🚫',
    accent: '#8da8a0',
    skillBadge: '',
    skillDescription: 'Aucune compétence active.',
  },
  {
    id: 'velvet_tophat',
    name: 'Haut-de-Forme Velours',
    description: 'Le classique chic bordeaux avec ruban doré et plume.',
    price: 0,
    icon: '🎩',
    accent: '#d9538f',
    skillBadge: HAT_SKILLS.velvet_tophat.shortBadge,
    skillDescription: HAT_SKILLS.velvet_tophat.description,
  },
  {
    id: 'crown',
    name: 'Couronne Royale',
    description: 'Or étincelant serti de rubis et d’émeraudes.',
    price: 20,
    icon: '👑',
    accent: '#ffd86b',
    skillBadge: HAT_SKILLS.crown.shortBadge,
    skillDescription: HAT_SKILLS.crown.description,
  },
  {
    id: 'mushroom_cap',
    name: 'Chapeau Amanite',
    description: 'Chapeau champignon rouge à pois blancs de la forêt.',
    price: 25,
    icon: '🍄',
    accent: '#ff6b6b',
    skillBadge: HAT_SKILLS.mushroom_cap.shortBadge,
    skillDescription: HAT_SKILLS.mushroom_cap.description,
  },
  {
    id: 'explorer',
    name: 'Bob Explorateur',
    description: 'Chapeau kaki d’aventurier avec lunettes en laiton.',
    price: 30,
    icon: '🧭',
    accent: '#d4b483',
    skillBadge: HAT_SKILLS.explorer.shortBadge,
    skillDescription: HAT_SKILLS.explorer.description,
  },
  {
    id: 'wizard',
    name: 'Chapeau de Sorcier',
    description: 'Cône indigo magique constellé d’étoiles dorées.',
    price: 35,
    icon: '🧙',
    accent: '#9f7aea',
    skillBadge: HAT_SKILLS.wizard.shortBadge,
    skillDescription: HAT_SKILLS.wizard.description,
  },
  {
    id: 'pirate',
    name: 'Chapeau de Pirate',
    description: 'Bicorne noir et or des corsaires des bois.',
    price: 40,
    icon: '🏴‍☠️',
    accent: '#f0b84e',
    skillBadge: HAT_SKILLS.pirate.shortBadge,
    skillDescription: HAT_SKILLS.pirate.description,
  },
  {
    id: 'halo',
    name: 'Auréole Dorée',
    description: 'Anneau céleste flottant entouré d’étincelles.',
    price: 50,
    icon: '😇',
    accent: '#fff3a1',
    skillBadge: HAT_SKILLS.halo.shortBadge,
    skillDescription: HAT_SKILLS.halo.description,
  },
];

export const PLAYER_SPECIES_CATALOG: readonly ShopItem<PlayerSpeciesId>[] = [
  {
    id: 'fly',
    name: 'Mouche Émeraude',
    description: 'Agile, irisée et rapide comme l’éclair.',
    price: 0,
    icon: '🪰',
    accent: '#49d6b3',
  },
  {
    id: 'bee',
    name: 'Abeille Dorée',
    description: '★ Vedette ! Dodue, rayée ambre & noir avec paniers à pollen.',
    price: 15,
    icon: '🐝',
    accent: '#ffcc33',
  },
  {
    id: 'ladybug',
    name: 'Coccinelle Rubis',
    description: 'Carapace rouge brillante à pois noirs porte-bonheur.',
    price: 40,
    icon: '🐞',
    accent: '#ff4d5a',
  },
  {
    id: 'butterfly',
    name: 'Papillon Morpho',
    description: 'Quatre grandes ailes bleu électrique chatoyantes.',
    price: 45,
    icon: '🦋',
    accent: '#4fb8ff',
  },
  {
    id: 'dragonfly',
    name: 'Libellule Saphir',
    description: 'Queue allongée métallique et double paire d’ailes fines.',
    price: 65,
    icon: '𓆧',
    accent: '#3ef7ff',
  },
];

export const CHASER_SPECIES_CATALOG: readonly ShopItem<ChaserSpeciesId>[] = [
  {
    id: 'tarantula',
    name: 'Bébé Mygale Géant',
    description: 'Tout doux, 8 pattes bondissantes et grands yeux brillants.',
    price: 0,
    icon: '🕷️',
    accent: '#e88b52',
  },
  {
    id: 'frog',
    name: 'Grenouille Géante',
    description: 'Bonds joyeux et grands yeux malicieux sur la tête.',
    price: 35,
    icon: '🐸',
    accent: '#5ee86e',
  },
  {
    id: 'fox',
    name: 'Bébé Renard Géant',
    description: 'Oreilles pointues, pelage roux et queue touffue blanche.',
    price: 55,
    icon: '🦊',
    accent: '#ff8a3d',
  },
  {
    id: 'owl',
    name: 'Bébé Hibou Géant',
    description: 'Plumes veloutées, yeux dorés géants et ailes battantes.',
    price: 70,
    icon: '🦉',
    accent: '#d6b48a',
  },
];

const STORAGE_KEY = 'mouche_surfer_shop_v1';

function createDefaultState(): ShopState {
  return {
    bankPollen: 0,
    unlockedHats: ['none', 'velvet_tophat'],
    unlockedPlayerSpecies: ['fly'],
    unlockedChaserSpecies: ['tarantula'],
    equippedPlayerHat: 'none',
    equippedChaserHat: 'velvet_tophat',
    equippedPlayerSpecies: 'fly',
    equippedChaserSpecies: 'tarantula',
  };
}

export class ShopManager {
  private state: ShopState;

  constructor() {
    this.state = this.load();
  }

  private load(): ShopState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw) as Partial<ShopState>;
      const def = createDefaultState();
      return {
        bankPollen: Math.max(0, Math.floor(Number(parsed.bankPollen) || 0)),
        unlockedHats: Array.isArray(parsed.unlockedHats) && parsed.unlockedHats.length > 0
          ? Array.from(new Set([...def.unlockedHats, ...parsed.unlockedHats]))
          : def.unlockedHats,
        unlockedPlayerSpecies: Array.isArray(parsed.unlockedPlayerSpecies) && parsed.unlockedPlayerSpecies.length > 0
          ? Array.from(new Set([...def.unlockedPlayerSpecies, ...parsed.unlockedPlayerSpecies]))
          : def.unlockedPlayerSpecies,
        unlockedChaserSpecies: Array.isArray(parsed.unlockedChaserSpecies) && parsed.unlockedChaserSpecies.length > 0
          ? Array.from(new Set([...def.unlockedChaserSpecies, ...parsed.unlockedChaserSpecies]))
          : def.unlockedChaserSpecies,
        equippedPlayerHat: parsed.equippedPlayerHat ?? def.equippedPlayerHat,
        equippedChaserHat: parsed.equippedChaserHat ?? def.equippedChaserHat,
        equippedPlayerSpecies: parsed.equippedPlayerSpecies ?? def.equippedPlayerSpecies,
        equippedChaserSpecies: parsed.equippedChaserSpecies ?? def.equippedChaserSpecies,
      };
    } catch {
      return createDefaultState();
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
  }

  public getState(): ShopState {
    return {
      bankPollen: this.state.bankPollen,
      unlockedHats: [...this.state.unlockedHats],
      unlockedPlayerSpecies: [...this.state.unlockedPlayerSpecies],
      unlockedChaserSpecies: [...this.state.unlockedChaserSpecies],
      equippedPlayerHat: this.state.equippedPlayerHat,
      equippedChaserHat: this.state.equippedChaserHat,
      equippedPlayerSpecies: this.state.equippedPlayerSpecies,
      equippedChaserSpecies: this.state.equippedChaserSpecies,
    };
  }

  public addPollen(amount: number): void {
    if (amount <= 0) return;
    this.state.bankPollen += Math.floor(amount);
    this.save();
  }

  public spendPollen(amount: number): boolean {
    const cost = Math.max(0, Math.floor(amount));
    if (this.state.bankPollen < cost) return false;
    this.state.bankPollen -= cost;
    this.save();
    return true;
  }

  public selectOrBuyHat(id: HatId, target: 'player' | 'chaser'): ShopActionResult {
    const item = HAT_CATALOG.find((h) => h.id === id);
    if (!item) return { ok: false, bought: false, message: 'Chapeau introuvable.' };

    const alreadyOwned = this.state.unlockedHats.includes(id);
    if (!alreadyOwned) {
      if (this.state.bankPollen < item.price) {
        return {
          ok: false,
          bought: false,
          message: `Trésors insuffisants (${this.state.bankPollen}/${item.price}).`,
        };
      }
      this.state.bankPollen -= item.price;
      this.state.unlockedHats.push(id);
    }

    if (target === 'player') this.state.equippedPlayerHat = id;
    else this.state.equippedChaserHat = id;

    this.save();
    return {
      ok: true,
      bought: !alreadyOwned,
      message: alreadyOwned
        ? `${item.name} équipé !`
        : `${item.name} acheté et équipé ! (-${item.price} Trésors)`,
    };
  }

  public selectOrBuyPlayerSpecies(id: PlayerSpeciesId): ShopActionResult {
    const item = PLAYER_SPECIES_CATALOG.find((s) => s.id === id);
    if (!item) return { ok: false, bought: false, message: 'Espèce introuvable.' };

    const alreadyOwned = this.state.unlockedPlayerSpecies.includes(id);
    if (!alreadyOwned) {
      if (this.state.bankPollen < item.price) {
        return {
          ok: false,
          bought: false,
          message: `Trésors insuffisants (${this.state.bankPollen}/${item.price}).`,
        };
      }
      this.state.bankPollen -= item.price;
      this.state.unlockedPlayerSpecies.push(id);
    }

    this.state.equippedPlayerSpecies = id;
    this.save();
    return {
      ok: true,
      bought: !alreadyOwned,
      message: alreadyOwned
        ? `${item.name} sélectionnée !`
        : `${item.name} débloquée ! (-${item.price} Trésors)`,
    };
  }

  public selectOrBuyChaserSpecies(id: ChaserSpeciesId): ShopActionResult {
    const item = CHASER_SPECIES_CATALOG.find((s) => s.id === id);
    if (!item) return { ok: false, bought: false, message: 'Poursuivant introuvable.' };

    const alreadyOwned = this.state.unlockedChaserSpecies.includes(id);
    if (!alreadyOwned) {
      if (this.state.bankPollen < item.price) {
        return {
          ok: false,
          bought: false,
          message: `Trésors insuffisants (${this.state.bankPollen}/${item.price}).`,
        };
      }
      this.state.bankPollen -= item.price;
      this.state.unlockedChaserSpecies.push(id);
    }

    this.state.equippedChaserSpecies = id;
    this.save();
    return {
      ok: true,
      bought: !alreadyOwned,
      message: alreadyOwned
        ? `${item.name} sélectionné !`
        : `${item.name} débloqué ! (-${item.price} Trésors)`,
    };
  }
}
