import { Item, ItemQuality, DecorationItem, WeddingStyle, DecorationCategory, CoupleDungeon, Skill, SkillType } from '../types';

export const ITEMS: Record<string, Item> = {
  rose_ring: {
    id: 'rose_ring',
    name: '玫瑰誓约戒指',
    quality: ItemQuality.COMMON,
    icon: '💍',
    description: '普通的定情戒指，蕴含着真挚的爱意',
    power: 10
  },
  crystal_necklace: {
    id: 'crystal_necklace',
    name: '水晶之恋项链',
    quality: ItemQuality.UNCOMMON,
    icon: '📿',
    description: '闪耀的水晶项链，象征纯洁的爱情',
    power: 25
  },
  star_bracelet: {
    id: 'star_bracelet',
    name: '星辰守护手链',
    quality: ItemQuality.RARE,
    icon: '⭐',
    description: '蕴含星辰之力的手链，守护永恒的爱情',
    power: 50
  },
  dragon_phoenix_ring: {
    id: 'dragon_phoenix_ring',
    name: '龙凤呈祥戒指',
    quality: ItemQuality.EPIC,
    icon: '🐉',
    description: '传说中的龙凤戒指，象征吉祥如意',
    power: 100
  },
  eternity_heart: {
    id: 'eternity_heart',
    name: '永恒之心',
    quality: ItemQuality.LEGENDARY,
    icon: '💎',
    description: '传说中的神器，拥有它的情侣将获得永恒的祝福',
    power: 200
  }
};

export const WEDDING_STYLES: Record<WeddingStyle, { name: string; description: string; icon: string; baseLuxury: number; basePrice: number }> = {
  [WeddingStyle.MAGICAL_FOREST]: {
    name: '梦幻森林',
    description: '在神秘的魔法森林中举办婚礼，精灵与花朵为你祝福',
    icon: '🌲',
    baseLuxury: 100,
    basePrice: 1000
  },
  [WeddingStyle.CRYSTAL_PALACE]: {
    name: '水晶宫殿',
    description: '在璀璨的水晶宫殿中许下誓言，闪耀着永恒的光芒',
    icon: '🏰',
    baseLuxury: 150,
    basePrice: 2000
  },
  [WeddingStyle.FIRE_FESTIVAL]: {
    name: '烈焰盛典',
    description: '热情似火的婚礼仪式，凤凰涅槃般的爱情',
    icon: '🔥',
    baseLuxury: 120,
    basePrice: 1500
  },
  [WeddingStyle.OCEAN_DEPTHS]: {
    name: '深海之恋',
    description: '在神秘的海底世界举办婚礼，人鱼为你歌唱',
    icon: '🌊',
    baseLuxury: 130,
    basePrice: 1800
  },
  [WeddingStyle.STARRY_SKY]: {
    name: '星空之约',
    description: '在浩瀚星空下许下诺言，见证永恒的爱情',
    icon: '🌌',
    baseLuxury: 180,
    basePrice: 3000
  },
  [WeddingStyle.ANCIENT_TEMPLE]: {
    name: '远古神殿',
    description: '在古老的神殿中举行仪式，获得神明的祝福',
    icon: '⛩️',
    baseLuxury: 200,
    basePrice: 5000
  }
};

export const DECORATION_ITEMS: Record<string, DecorationItem> = {
  rose_arch: {
    id: 'rose_arch',
    name: '玫瑰拱门',
    category: DecorationCategory.FLOWERS,
    luxuryBonus: 20,
    price: 200,
    icon: '🌹',
    styleBonus: {
      [WeddingStyle.MAGICAL_FOREST]: 30,
      [WeddingStyle.CRYSTAL_PALACE]: 10,
      [WeddingStyle.FIRE_FESTIVAL]: 5,
      [WeddingStyle.OCEAN_DEPTHS]: 10,
      [WeddingStyle.STARRY_SKY]: 15,
      [WeddingStyle.ANCIENT_TEMPLE]: 10
    }
  },
  fairy_lights: {
    id: 'fairy_lights',
    name: '精灵灯饰',
    category: DecorationCategory.LIGHTS,
    luxuryBonus: 25,
    price: 300,
    icon: '✨',
    styleBonus: {
      [WeddingStyle.MAGICAL_FOREST]: 35,
      [WeddingStyle.CRYSTAL_PALACE]: 25,
      [WeddingStyle.FIRE_FESTIVAL]: 15,
      [WeddingStyle.OCEAN_DEPTHS]: 20,
      [WeddingStyle.STARRY_SKY]: 40,
      [WeddingStyle.ANCIENT_TEMPLE]: 15
    }
  },
  red_carpet: {
    id: 'red_carpet',
    name: '皇家红毯',
    category: DecorationCategory.CARPET,
    luxuryBonus: 15,
    price: 150,
    icon: '🟥',
    styleBonus: {
      [WeddingStyle.MAGICAL_FOREST]: 5,
      [WeddingStyle.CRYSTAL_PALACE]: 25,
      [WeddingStyle.FIRE_FESTIVAL]: 20,
      [WeddingStyle.OCEAN_DEPTHS]: 10,
      [WeddingStyle.STARRY_SKY]: 15,
      [WeddingStyle.ANCIENT_TEMPLE]: 30
    }
  },
  crystal_altar: {
    id: 'crystal_altar',
    name: '水晶圣坛',
    category: DecorationCategory.ALTAR,
    luxuryBonus: 50,
    price: 800,
    icon: '💠',
    styleBonus: {
      [WeddingStyle.MAGICAL_FOREST]: 20,
      [WeddingStyle.CRYSTAL_PALACE]: 60,
      [WeddingStyle.FIRE_FESTIVAL]: 25,
      [WeddingStyle.OCEAN_DEPTHS]: 30,
      [WeddingStyle.STARRY_SKY]: 40,
      [WeddingStyle.ANCIENT_TEMPLE]: 45
    }
  },
  orchid_symphony: {
    id: 'orchid_symphony',
    name: '兰花交响曲',
    category: DecorationCategory.MUSIC,
    luxuryBonus: 30,
    price: 400,
    icon: '🎵',
    styleBonus: {
      [WeddingStyle.MAGICAL_FOREST]: 25,
      [WeddingStyle.CRYSTAL_PALACE]: 35,
      [WeddingStyle.FIRE_FESTIVAL]: 20,
      [WeddingStyle.OCEAN_DEPTHS]: 25,
      [WeddingStyle.STARRY_SKY]: 30,
      [WeddingStyle.ANCIENT_TEMPLE]: 20
    }
  },
  celestial_feast: {
    id: 'celestial_feast',
    name: '天宫盛宴',
    category: DecorationCategory.FOOD,
    luxuryBonus: 40,
    price: 600,
    icon: '🍰',
    styleBonus: {
      [WeddingStyle.MAGICAL_FOREST]: 25,
      [WeddingStyle.CRYSTAL_PALACE]: 35,
      [WeddingStyle.FIRE_FESTIVAL]: 30,
      [WeddingStyle.OCEAN_DEPTHS]: 25,
      [WeddingStyle.STARRY_SKY]: 30,
      [WeddingStyle.ANCIENT_TEMPLE]: 40
    }
  }
};

export const COUPLE_SKILLS: Record<string, Skill> = {
  heart_link: {
    id: 'heart_link',
    name: '心心相印',
    description: '夫妻双方心意相通，互相传送生命值',
    icon: '💗',
    type: SkillType.HEAL,
    cooldown: 60,
    power: 500,
    isCoupleSkill: true
  },
  love_shield: {
    id: 'love_shield',
    name: '爱情护盾',
    description: '召唤爱情护盾，为夫妻双方提供防护',
    icon: '🛡️',
    type: SkillType.DEFENSE,
    cooldown: 90,
    power: 1000,
    isCoupleSkill: true
  },
  twin_blades: {
    id: 'twin_blades',
    name: '比翼双刃',
    description: '夫妻合力发动双刃斩击，造成巨大伤害',
    icon: '⚔️',
    type: SkillType.ATTACK,
    cooldown: 120,
    power: 2000,
    isCoupleSkill: true
  },
  love_burst: {
    id: 'love_burst',
    name: '爱情爆发',
    description: '激发爱情力量，大幅提升双方属性',
    icon: '💥',
    type: SkillType.SUPPORT,
    cooldown: 180,
    power: 30,
    isCoupleSkill: true
  },
  eternity_blessing: {
    id: 'eternity_blessing',
    name: '永恒祝福',
    description: '获得永恒的祝福，复活倒下的伴侣',
    icon: '🌟',
    type: SkillType.HEAL,
    cooldown: 600,
    power: 100,
    isCoupleSkill: true
  }
};

export const COUPLE_DUNGEONS: CoupleDungeon[] = [
  {
    id: 'love_garden',
    name: '爱情花园',
    description: '传说中爱神居住的花园，充满了甜蜜的气息',
    difficulty: 1,
    requiredLoveValue: 100,
    rewards: [
      { type: 'gold', amount: 500 },
      { type: 'love', amount: 20 },
      { type: 'exp', amount: 100 }
    ],
    unlocked: false
  },
  {
    id: 'crystal_cave',
    name: '水晶洞窟',
    description: '闪耀着水晶光芒的神秘洞窟',
    difficulty: 2,
    requiredLoveValue: 500,
    rewards: [
      { type: 'gold', amount: 1000 },
      { type: 'love', amount: 50 },
      { type: 'exp', amount: 300 }
    ],
    unlocked: false
  },
  {
    id: 'dragon_nest',
    name: '龙巢秘境',
    description: '远古巨龙栖息之地，危险与宝藏并存',
    difficulty: 3,
    requiredLoveValue: 1000,
    rewards: [
      { type: 'gold', amount: 3000 },
      { type: 'love', amount: 100 },
      { type: 'exp', amount: 800 }
    ],
    unlocked: false
  },
  {
    id: 'starlight_temple',
    name: '星光神殿',
    description: '位于星空之上的神殿，蕴含着神秘力量',
    difficulty: 4,
    requiredLoveValue: 2000,
    rewards: [
      { type: 'gold', amount: 8000 },
      { type: 'love', amount: 200 },
      { type: 'exp', amount: 2000 }
    ],
    unlocked: false
  }
];

export const SWEET_EVENTS = [
  { title: '甜蜜早餐', description: '伴侣为你准备了爱心早餐，一整天都元气满满！', effect: 10 },
  { title: '意外惊喜', description: '伴侣送了你一份神秘礼物，心里暖暖的~', effect: 15 },
  { title: '月下散步', description: '与伴侣在月光下漫步，感情迅速升温！', effect: 20 },
  { title: '共同冒险', description: '与伴侣一起完成了一次精彩的冒险！', effect: 25 },
  { title: '生日惊喜', description: '伴侣为你策划了一场惊喜生日派对！', effect: 30 }
];

export const COLD_WAR_EVENTS = [
  { title: '小吵怡情', description: '因为小事拌了几句嘴，心情有点低落...', effect: -5 },
  { title: '误会重重', description: '产生了一些误会，需要好好沟通一下', effect: -10 },
  { title: '冷战爆发', description: '谁都不理谁，气氛有点尴尬...', effect: -15 },
  { title: '吃醋风波', description: '因为一些小事吃醋了，心里不是滋味', effect: -12 },
  { title: '意见分歧', description: '对某件事有不同看法，需要时间磨合', effect: -8 }
];

export const GUILD_HALL_UPGRADE_COSTS = [0, 1000, 3000, 8000, 20000, 50000];

export const GUILD_HALL_LUXURY_BONUSES = [0, 10, 25, 45, 70, 100];

export const GUILD_HALL_DUNGEON_BONUSES = [0, 5, 10, 18, 28, 40];

export const QUALITY_POWER_MAP: Record<ItemQuality, number> = {
  [ItemQuality.COMMON]: 10,
  [ItemQuality.UNCOMMON]: 25,
  [ItemQuality.RARE]: 50,
  [ItemQuality.EPIC]: 100,
  [ItemQuality.LEGENDARY]: 200
};
