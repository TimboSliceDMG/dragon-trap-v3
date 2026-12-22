import { useCallback, useState } from 'react';
import { KNIGHT_SKINS, PLAYER_HEROES, type HeroId, type SkinId } from '../data/playerProfiles';

export interface PlayerProfile {
  name: string;
  heroId: HeroId;
  skinId: SkinId;
}

const PROFILE_STORAGE_KEY = 'dragon_trap_player_profile_v2';
const MAX_NAME_LENGTH = 18;

const DEFAULT_PROFILE: PlayerProfile = {
  name: '',
  heroId: 'stoneguard_knight',
  skinId: 'ironbound_classic',
};

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const name =
      typeof parsed.name === 'string' ? parsed.name.slice(0, MAX_NAME_LENGTH) : DEFAULT_PROFILE.name;
    const validHero = PLAYER_HEROES.some((h) => h.id === parsed.heroId && h.available)
      ? (parsed.heroId as HeroId)
      : DEFAULT_PROFILE.heroId;
    const validSkin = KNIGHT_SKINS.some((s) => s.id === parsed.skinId && s.available)
      ? (parsed.skinId as SkinId)
      : DEFAULT_PROFILE.skinId;
    return { name, heroId: validHero, skinId: validSkin };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function usePlayerProfile() {
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);

  const persist = useCallback((next: PlayerProfile) => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setPlayerName = useCallback(
    (rawName: string) => {
      const cleaned = rawName.slice(0, MAX_NAME_LENGTH);
      setProfile((prev) => {
        const next = { ...prev, name: cleaned };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const selectHero = useCallback(
    (heroId: HeroId) => {
      const hero = PLAYER_HEROES.find((h) => h.id === heroId);
      if (!hero || !hero.available) return;
      setProfile((prev) => {
        const next = { ...prev, heroId };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const selectSkin = useCallback(
    (skinId: SkinId) => {
      const skin = KNIGHT_SKINS.find((s) => s.id === skinId);
      if (!skin || !skin.available) return;
      setProfile((prev) => {
        const next = { ...prev, skinId };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  return {
    profile,
    displayName: profile.name.trim() || 'Stoneguard Knight',
    setPlayerName,
    selectHero,
    selectSkin,
  };
}
