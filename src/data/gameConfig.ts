/**
 * Centralized game-feel, camera, post-processing, and accessibility configuration.
 * Tune feel parameters here instead of hunting through scene/engine components.
 */
export const GAME_CONFIG = {
  simulation: {
    /** Maximum frame delta (seconds) to prevent physics/logic tunneling on tab switches */
    maxDelta: 0.05,
    /** React HUD snapshot sync cadence (seconds) */
    hudSyncIntervalSec: 0.065,
  },
  hitstop: {
    /** Freeze-frame duration on heavy player hit / shield shatter (seconds) */
    heavyImpactSec: 0.065,
    /** Brief tactile freeze-frame on multi-block chain pushes (seconds) */
    chainPushSec: 0.035,
  },
  screenShake: {
    /** Trauma clamp ceiling */
    maxTrauma: 1.0,
    /** Trauma decay rate per second */
    decayPerSec: 1.0,
    /** Trauma impulses by gameplay event */
    heavyHit: 0.28,
    pushBase: 0.1,
    pushPerBlock: 0.04,
    pull: 0.11,
    dash: 0.1,
    dragonAttack: 0.18,
    dragonTrap: 0.26,
    iceCrack: 0.055,
    victory: 0.22,
    /** Camera offset amplitude (world units) at full trauma */
    positionAmplitude: 0.42,
    /** Noise oscillation frequency (Hz) for multi-octave trauma shake */
    noiseFrequency: 28,
  },
  camera: {
    /** Damping lambda for title screen hero orbit */
    titleDamp: 2.5,
    /** Damping lambda for active gameplay follow */
    playDamp: 6.5,
    /** Damping lambda for scroll zoom */
    zoomDamp: 10.0,
    /** Scroll zoom bounds */
    minZoom: 0.34,
    maxZoom: 1.22,
    /** Level-start swoop offset */
    introOffsetY: 8,
    introOffsetZ: 6,
    introDurationSec: 0.95,
  },
  postProcessing: {
    bloomIntensity: 0.26,
    bloomIntensityReduced: 0.12,
    bloomLuminanceThreshold: 1.35,
    bloomRadius: 0.42,
    bloomLevels: 4,
    vignetteOffset: 0.36,
    vignetteDarkness: 0.38,
    /** Peak chromatic aberration offset during heavy impacts / hitstop */
    chromaticAberrationMax: 0.0022,
  },
  accessibility: {
    storageKey: 'dragon_trap_accessibility_v2',
    defaultShakeIntensity: 1.0,
    defaultReduceFlashes: false,
  },
} as const;
