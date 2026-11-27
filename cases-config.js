const CASE_PRICE = 100;
const SELL_RATE = 0.7;

const RARITIES = {
  rare: {
    id: 'rare',
    label: 'Редкая',
    chance: 75,
    color: '#2d7dff',
    glow: 'rgba(45, 125, 255, 0.45)',
    secretMark: false,
    upgradeTo: 'epic',
    upgradeChance: 65,
    upgradeCost: 60
  },
  epic: {
    id: 'epic',
    label: 'Эпическая',
    chance: 15,
    color: '#9b4dff',
    glow: 'rgba(155, 77, 255, 0.45)',
    secretMark: false,
    upgradeTo: 'legendary',
    upgradeChance: 45,
    upgradeCost: 140
  },
  legendary: {
    id: 'legendary',
    label: 'Легендарная',
    chance: 5,
    color: '#ff9914',
    glow: 'rgba(255, 153, 20, 0.5)',
    secretMark: false,
    upgradeTo: 'mythic',
    upgradeChance: 28,
    upgradeCost: 300
  },
  mythic: {
    id: 'mythic',
    label: 'Мифическая',
    chance: 3,
    color: '#a81c3a',
    glow: 'rgba(168, 28, 58, 0.55)',
    secretMark: false,
    upgradeTo: 'secret',
    upgradeChance: 15,
    upgradeCost: 650
  },
  secret: {
    id: 'secret',
    label: 'Секретная',
    chance: 2,
    color: '#f2f4f8',
    glow: 'rgba(255, 255, 255, 0.45)',
    secretMark: true,
    upgradeTo: null,
    upgradeChance: 0,
    upgradeCost: 0
  }
};

const SYMBOL_GLYPHS = ['◈', '❖', '✦', '⟁', '⬡', '✧', '⌬', '⚚', '✵'];

const ARMOR_SLOTS = {
  helmet: { id: 'helmet', label: 'Шлем', icon: '⚚' },
  chest: { id: 'chest', label: 'Нагрудник', icon: '⬡' },
  legs: { id: 'legs', label: 'Поножи', icon: '⟁' },
  boots: { id: 'boots', label: 'Ботинки', icon: '✦' }
};

const CASES = [
  {
    id: 'case-spark',
    name: 'Кейс Искры',
    subtitle: 'Молниеносные удары, цепи и дешёвый эликсир',
    symbol: '✦',
    price: CASE_PRICE,
    cards: {
      rare: [
        { id: 'sp-r1', name: 'Руна Искры', cost: 2, atk: 16, hp: 65, value: 45, ability: 'Разряд: +10 урона при розыгрыше' },
        { id: 'sp-r2', name: 'Клинок Ветра', cost: 2, atk: 20, hp: 55, value: 55, ability: 'Порыв: +12 урона при розыгрыше' },
        { id: 'sp-r3', name: 'Малый Конденсатор', cost: 1, atk: 10, hp: 45, value: 40, ability: 'Заряд: даёт +2 эликсира сразу' }
      ],
      epic: [
        { id: 'sp-e1', name: 'Дух Грозы', cost: 4, atk: 32, hp: 90, value: 180, ability: 'Цепная дуга: наносит +18 урона и даёт +8 щита' },
        { id: 'sp-e2', name: 'Гвардеец Света', cost: 4, atk: 24, hp: 115, value: 195, ability: 'Световой барьер: даёт +24 щита' },
        { id: 'sp-e3', name: 'Импульс Маны', cost: 3, atk: 22, hp: 80, value: 185, ability: 'Перезарядка: даёт +3 эликсира при розыгрыше' }
      ],
      legendary: [
        { id: 'sp-l1', name: 'Владыка Молний', cost: 6, atk: 46, hp: 130, value: 520, ability: 'Грозовой удар: бьёт на +26 урона и лечит 15 HP' },
        { id: 'sp-l2', name: 'Астральный Странник', cost: 5, atk: 38, hp: 120, value: 540, ability: 'Скачок: даёт +20 щита и +2 эликсира' }
      ],
      mythic: [
        { id: 'sp-m1', name: 'Алый Проводник', cost: 7, atk: 60, hp: 160, value: 1250, ability: 'Кровавая дуга: +30 урона и вампиризм +25 HP' }
      ],
      secret: [
        { id: 'sp-s1', name: 'Нулевой Вектор', cost: 8, atk: 78, hp: 185, value: 3200, ability: 'Сингулярность: +45 урона и +35 щита' }
      ]
    }
  },
  {
    id: 'case-abyss',
    name: 'Кейс Бездны',
    subtitle: 'Вампиризм, проклятия и тёмная энергия',
    symbol: '⟁',
    price: CASE_PRICE,
    cards: {
      rare: [
        { id: 'ab-r1', name: 'Тень Глубин', cost: 2, atk: 18, hp: 70, value: 50, ability: 'Мрак: лечит +10 HP при розыгрыше' },
        { id: 'ab-r2', name: 'Печать Бездны', cost: 3, atk: 22, hp: 75, value: 55, ability: 'Проклятие: +14 урона и +6 щита' },
        { id: 'ab-r3', name: 'Ловец Осколков', cost: 2, atk: 15, hp: 65, value: 48, ability: 'Жатва: +8 урона и +8 HP' }
      ],
      epic: [
        { id: 'ab-e1', name: 'Жнец Осколков', cost: 4, atk: 34, hp: 95, value: 190, ability: 'Кровавый серп: +20 урона и лечит +16 HP' },
        { id: 'ab-e2', name: 'Страж Пустоты', cost: 4, atk: 26, hp: 120, value: 205, ability: 'Поглощение: даёт +26 щита' },
        { id: 'ab-e3', name: 'Оракул Теней', cost: 3, atk: 24, hp: 85, value: 195, ability: 'Тёмный ритуал: лечит +18 HP и даёт +2 эликсира' }
      ],
      legendary: [
        { id: 'ab-l1', name: 'Князь Омута', cost: 6, atk: 48, hp: 140, value: 560, ability: 'Водоворот: +28 урона и лечит +26 HP' },
        { id: 'ab-l2', name: 'Мастер Ритуалов', cost: 5, atk: 36, hp: 125, value: 575, ability: 'Жертва: +22 урона, +18 щита и +2 эликсира' }
      ],
      mythic: [
        { id: 'ab-m1', name: 'Багровый Разлом', cost: 7, atk: 62, hp: 165, value: 1350, ability: 'Разлом: +36 урона и лечит +32 HP' }
      ],
      secret: [
        { id: 'ab-s1', name: 'Абсолютная Тень', cost: 8, atk: 80, hp: 190, value: 3450, ability: 'Затмение: +50 урона и лечит +45 HP' }
      ]
    }
  },
  {
    id: 'case-titans',
    name: 'Кейс Титанов',
    subtitle: 'Тяжёлые карты, прочные щиты и сокрушение',
    symbol: '⬡',
    price: CASE_PRICE,
    cards: {
      rare: [
        { id: 'ti-r1', name: 'Каменный Знак', cost: 2, atk: 14, hp: 90, value: 55, ability: 'Монолит: даёт +16 щита при розыгрыше' },
        { id: 'ti-r2', name: 'Молот Стали', cost: 3, atk: 23, hp: 75, value: 60, ability: 'Удар: +15 урона при розыгрыше' },
        { id: 'ti-r3', name: 'Бастион Руин', cost: 3, atk: 16, hp: 95, value: 58, ability: 'Стена: +14 щита и +8 HP' }
      ],
      epic: [
        { id: 'ti-e1', name: 'Колосс Руин', cost: 5, atk: 35, hp: 135, value: 215, ability: 'Сейсмик: +22 урона и +18 щита' },
        { id: 'ti-e2', name: 'Эгида Древних', cost: 4, atk: 24, hp: 145, value: 225, ability: 'Бастион: даёт +32 щита и лечит +10 HP' },
        { id: 'ti-e3', name: 'Кузнец Символов', cost: 4, atk: 28, hp: 110, value: 210, ability: 'Ковка: даёт +24 щита и +2 эликсира' }
      ],
      legendary: [
        { id: 'ti-l1', name: 'Титан Эпох', cost: 6, atk: 50, hp: 170, value: 620, ability: 'Несокрушимость: +30 урона и +35 щита' },
        { id: 'ti-l2', name: 'Колосс Предела', cost: 7, atk: 56, hp: 185, value: 650, ability: 'Предел: +38 урона и +25 щита' }
      ],
      mythic: [
        { id: 'ti-m1', name: 'Император Пепла', cost: 7, atk: 65, hp: 195, value: 1480, ability: 'Ярость титана: +42 урона и +35 щита' }
      ],
      secret: [
        { id: 'ti-s1', name: 'Архитектор Символов', cost: 9, atk: 85, hp: 215, value: 3800, ability: 'Перезапись: +55 урона, +50 щита и +30 HP' }
      ]
    }
  },
  {
    id: 'case-armor',
    name: 'Кейс Брони',
    subtitle: 'Шлем, нагрудник, поножи и ботинки с пассивными баффами',
    symbol: '❖',
    price: CASE_PRICE,
    cards: {
      rare: [
        {
          id: 'ar-r1',
          name: 'Кованый Шлем Искры',
          itemType: 'armor',
          slot: 'helmet',
          value: 50,
          ability: '+25 HP · +4% защиты',
          passives: { bonusHp: 25, defensePct: 4, shieldStart: 0, parryChance: 0, lifestealPct: 0 }
        },
        {
          id: 'ar-r2',
          name: 'Пластинчатый Нагрудник',
          itemType: 'armor',
          slot: 'chest',
          value: 60,
          ability: '+40 HP · +6% защиты',
          passives: { bonusHp: 40, defensePct: 6, shieldStart: 10, parryChance: 0, lifestealPct: 0 }
        },
        {
          id: 'ar-r3',
          name: 'Укреплённые Поножи',
          itemType: 'armor',
          slot: 'legs',
          value: 50,
          ability: '+30 HP · +8% парирования',
          passives: { bonusHp: 30, defensePct: 3, shieldStart: 0, parryChance: 8, lifestealPct: 0 }
        },
        {
          id: 'ar-r4',
          name: 'Лёгкие Ботинки Шага',
          itemType: 'armor',
          slot: 'boots',
          value: 45,
          ability: '+20 HP · +10% парирования',
          passives: { bonusHp: 20, defensePct: 2, shieldStart: 5, parryChance: 10, lifestealPct: 0 }
        }
      ],
      epic: [
        {
          id: 'ar-e1',
          name: 'Шлем Грозового Дозора',
          itemType: 'armor',
          slot: 'helmet',
          value: 195,
          ability: '+55 HP · +9% защиты · +15 щита',
          passives: { bonusHp: 55, defensePct: 9, shieldStart: 15, parryChance: 5, lifestealPct: 0 }
        },
        {
          id: 'ar-e2',
          name: 'Нагрудник Стража Бездны',
          itemType: 'armor',
          slot: 'chest',
          value: 220,
          ability: '+85 HP · +12% защиты · +25 щита',
          passives: { bonusHp: 85, defensePct: 12, shieldStart: 25, parryChance: 0, lifestealPct: 4 }
        },
        {
          id: 'ar-e3',
          name: 'Поножи Теневого Клинка',
          itemType: 'armor',
          slot: 'legs',
          value: 205,
          ability: '+60 HP · +15% парирования · +6% вампиризма',
          passives: { bonusHp: 60, defensePct: 6, shieldStart: 10, parryChance: 15, lifestealPct: 6 }
        },
        {
          id: 'ar-e4',
          name: 'Сапоги Вихря',
          itemType: 'armor',
          slot: 'boots',
          value: 190,
          ability: '+45 HP · +16% парирования · +10 щита',
          passives: { bonusHp: 45, defensePct: 5, shieldStart: 10, parryChance: 16, lifestealPct: 3 }
        }
      ],
      legendary: [
        {
          id: 'ar-l1',
          name: 'Корона Владыки Руин',
          itemType: 'armor',
          slot: 'helmet',
          value: 560,
          ability: '+100 HP · +15% защиты · +30 щита',
          passives: { bonusHp: 100, defensePct: 15, shieldStart: 30, parryChance: 8, lifestealPct: 5 }
        },
        {
          id: 'ar-l2',
          name: 'Кираса Титана Эпох',
          itemType: 'armor',
          slot: 'chest',
          value: 630,
          ability: '+140 HP · +18% защиты · +45 щита',
          passives: { bonusHp: 140, defensePct: 18, shieldStart: 45, parryChance: 6, lifestealPct: 7 }
        },
        {
          id: 'ar-l3',
          name: 'Набедренники Охотника',
          itemType: 'armor',
          slot: 'legs',
          value: 580,
          ability: '+95 HP · +10% защиты · +22% парирования · +10% вампиризма',
          passives: { bonusHp: 95, defensePct: 10, shieldStart: 20, parryChance: 22, lifestealPct: 10 }
        },
        {
          id: 'ar-l4',
          name: 'Ботфорты Сверхзвука',
          itemType: 'armor',
          slot: 'boots',
          value: 550,
          ability: '+80 HP · +8% защиты · +24% парирования · +8% вампиризма',
          passives: { bonusHp: 80, defensePct: 8, shieldStart: 18, parryChance: 24, lifestealPct: 8 }
        }
      ],
      mythic: [
        {
          id: 'ar-m1',
          name: 'Мифический Шлем Разлома',
          itemType: 'armor',
          slot: 'helmet',
          value: 1380,
          ability: '+160 HP · +22% защиты · +55 щита · +12% вампиризма',
          passives: { bonusHp: 160, defensePct: 22, shieldStart: 55, parryChance: 12, lifestealPct: 12 }
        },
        {
          id: 'ar-m2',
          name: 'Мифический Нагрудник Крови',
          itemType: 'armor',
          slot: 'chest',
          value: 1520,
          ability: '+220 HP · +25% защиты · +75 щита · +15% вампиризма',
          passives: { bonusHp: 220, defensePct: 25, shieldStart: 75, parryChance: 10, lifestealPct: 15 }
        }
      ],
      secret: [
        {
          id: 'ar-s1',
          name: 'Секретный Шлем Архитектора',
          itemType: 'armor',
          slot: 'helmet',
          value: 3500,
          ability: '+260 HP · +30% защиты · +100 щита · +20% парирования · +20% вампиризма',
          passives: { bonusHp: 260, defensePct: 30, shieldStart: 100, parryChance: 20, lifestealPct: 20 }
        },
        {
          id: 'ar-s2',
          name: 'Секретный Нагрудник Матрицы',
          itemType: 'armor',
          slot: 'chest',
          value: 3850,
          ability: '+340 HP · +35% защиты · +130 щита · +18% парирования · +25% вампиризма',
          passives: { bonusHp: 340, defensePct: 35, shieldStart: 130, parryChance: 18, lifestealPct: 25 }
        }
      ]
    }
  }
];

function getCardPrice(card) {
  if (typeof card.value === 'number') return card.value;
  const fallback = { rare: 50, epic: 200, legendary: 550, mythic: 1300, secret: 3400 };
  return fallback[card.rarityId] || 50;
}

function getSellPrice(card) {
  return Math.max(1, Math.round(getCardPrice(card) * SELL_RATE));
}

function getUpgradeTargetCard(card) {
  const rarity = RARITIES[card.rarityId];
  if (!rarity || !rarity.upgradeTo) return null;
  const nextRarityId = rarity.upgradeTo;
  const caseObj = CASES.find((c) => c.id === card.caseId) || CASES[0];

  let pool = caseObj.cards[nextRarityId];
  if (card.itemType === 'armor' && card.slot) {
    const slotPool = (pool || []).filter((item) => item.slot === card.slot);
    if (slotPool.length) pool = slotPool;
  }
  if (!pool || !pool.length) {
    pool = CASES[0].cards[nextRarityId] || CASES[0].cards.rare;
  }

  const baseTarget = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...baseTarget,
    uid: `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    rarityId: nextRarityId,
    rarityLabel: RARITIES[nextRarityId].label,
    caseId: caseObj.id,
    caseName: caseObj.name
  };
}

function rollRarity() {
  const roll = Math.random() * 100;
  let cumulative = 0;
  for (const key of ['rare', 'epic', 'legendary', 'mythic', 'secret']) {
    cumulative += RARITIES[key].chance;
    if (roll < cumulative) {
      return RARITIES[key];
    }
  }
  return RARITIES.rare;
}

function rollCardFromCase(caseObj) {
  const rarity = rollRarity();
  const pool = caseObj.cards[rarity.id] || caseObj.cards.rare;
  const card = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...card,
    uid: `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    rarityId: rarity.id,
    rarityLabel: rarity.label,
    caseId: caseObj.id,
    caseName: caseObj.name
  };
}