export const CELL_SIZE = 12; // px
export const GRID_COLOR = "#16202d";
export const GRID_BOLD_COLOR = "#223247";

export const TYPES = {
  WATER: "water",
  PLANT1: "plant1",
  PLANT2: "plant2",
  HERB1: "herb1",
  HERB2: "herb2",
  PREDATOR: "predator",
};

export const COLORS = {
  [TYPES.WATER]: "#3fa3ff",
  [TYPES.PLANT1]: "#49d66c",
  [TYPES.PLANT2]: "#b6e156",
  [TYPES.HERB1]: "#f4c542",
  [TYPES.HERB2]: "#ff9f1a",
  [TYPES.PREDATOR]: "#ff5555",
};

// Kullanıcı tarafından UI ile değiştirilecek konfigürasyonlar
export const CONFIG = {
  // Başlangıç değerleri (0..100)
  init: {
    herb: { hunger: 100, thirst: 100, safety: 100 },
    predator: { hunger: 100, thirst: 100 },
  },
  // Her adımda değişimler
  steps: {
    herb: { hunger: 5, thirst: 5, safety_radius: 5, safety_step: 5, drink_adjacent: 10 },
    predator: { hunger: 5, thirst: 5, eat_gain: 10, drink_adjacent: 10 },
  },
  // Hızlar
  speed: { herb: 1, predator: 2 },
  // Bitki büyüme süreleri (tick)
  plants: {
    stage_time: 10,
    large_spread_wait: 20,
    // Otçul bitki yediğinde açlık artışı (kullanıcı ayarlı)
    eat_gain_small: 10,
    eat_gain_medium: 20,
    eat_gain_large: 30,
  },
  // Ömür
  life: {
    herb_lifespan: 500, // otçul ömrü (tick)
  }
};

export const WORLD = {
  initial: {
    water_pools: 60,
    plants1: 300,
    plants2: 300,
    herb1: 40,
    herb2: 40,
    predators: 18,
    radius: 80, // başlangıç bulutu yarıçapı (hücre)
  },
  regrow: {
    plant1_rate: 0.004, // bitki regrow olasılığı
    plant2_rate: 0.004,
    near_water_bonus: 0.01, // su yakınsa regrow bonusu
  },
  vis: {
    bold_every: 5, // kalın grid çizgisi aralığı
  }
};

export const SIM = {
  max_step_ms: 50,
  min_step_ms: 5,
  pred_speed: 2,
  herb_speed: 1,
  search_radius: 18,
  reproduce_prob: 0.02,
  death_threshold: 0.98, // açlık/susuzluk çok yüksekse ölüm
};