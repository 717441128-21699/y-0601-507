export enum ItemQuality {
  COMMON = 'common',
  UNCOMMON = 'uncommon',
  RARE = 'rare',
  EPIC = 'epic',
  LEGENDARY = 'legendary'
}

export interface Item {
  id: string;
  name: string;
  quality: ItemQuality;
  icon: string;
  description: string;
  power: number;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  level: number;
  gold: number;
  guildId: string | null;
  guildRole: GuildRole | null;
  spouseId: string | null;
  intimacy: Record<string, number>;
  inventory: InventoryItem[];
  skills: Skill[];
  titles: string[];
  achievements: string[];
  marriageCount: number;
  totalWeddingLuxury: number;
  createdAt: number;
  lastLoginAt: number;
}

export interface InventoryItem {
  itemId: string;
  quantity: number;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: SkillType;
  cooldown: number;
  power: number;
  isCoupleSkill: boolean;
  unlockedAt?: number;
}

export enum SkillType {
  ATTACK = 'attack',
  DEFENSE = 'defense',
  SUPPORT = 'support',
  HEAL = 'heal',
  UTILITY = 'utility'
}

export enum ProposalStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  FAILED = 'failed'
}

export enum ProposalEventType {
  NONE = 'none',
  LOVE_CALAMITY = 'love_calamity',
  HEAVENLY_BLESSING = 'heavenly_blessing'
}

export interface Proposal {
  id: string;
  proposerId: string;
  targetId: string;
  tokenItemId: string;
  tokenItemName: string;
  tokenQuality: ItemQuality;
  baseSuccessRate: number;
  finalSuccessRate: number;
  eventType: ProposalEventType;
  eventDescription: string;
  status: ProposalStatus;
  intimacy: number;
  createdAt: number;
  resolvedAt?: number;
}

export enum WeddingStyle {
  MAGICAL_FOREST = 'magical_forest',
  CRYSTAL_PALACE = 'crystal_palace',
  FIRE_FESTIVAL = 'fire_festival',
  OCEAN_DEPTHS = 'ocean_depths',
  STARRY_SKY = 'starry_sky',
  ANCIENT_TEMPLE = 'ancient_temple'
}

export enum DecorationCategory {
  FLOWERS = 'flowers',
  LIGHTS = 'lights',
  CARPET = 'carpet',
  ALTAR = 'altar',
  MUSIC = 'music',
  FOOD = 'food'
}

export interface DecorationItem {
  id: string;
  name: string;
  category: DecorationCategory;
  luxuryBonus: number;
  price: number;
  icon: string;
  styleBonus: Record<WeddingStyle, number>;
}

export interface Wedding {
  id: string;
  player1Id: string;
  player2Id: string;
  style: WeddingStyle;
  decorations: string[];
  luxuryScore: number;
  guestGift: number;
  totalGift: number;
  blessings: Blessing[];
  blessingPoints: number;
  countdownStartTime: number;
  weddingStartTime: number;
  status: WeddingStatus;
  interactionData: WeddingInteractionData;
  guildId?: string;
  isGuildWedding: boolean;
  createdAt: number;
  completedAt?: number;
}

export enum WeddingStatus {
  PLANNING = 'planning',
  COUNTDOWN = 'countdown',
  ONGOING = 'ongoing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface Blessing {
  playerId: string;
  playerName: string;
  message: string;
  giftAmount: number;
  timestamp: number;
}

export interface WeddingInteractionData {
  totalViews: number;
  chatMessages: number;
  fireworkCount: number;
  flowerRainCount: number;
  cheerCount: number;
}

export interface Marriage {
  id: string;
  player1Id: string;
  player2Id: string;
  weddingId: string;
  loveValue: number;
  maxLoveValue: number;
  coupleSkills: string[];
  coupleDungeonProgress: number;
  dailyEvent: DailyCoupleEvent | null;
  dailyEventDate?: string;
  marriageDays: number;
  marriedAt: number;
  lastDailyUpdate: number;
}

export enum DailyEventType {
  NONE = 'none',
  SWEET = 'sweet',
  COLD_WAR = 'cold_war'
}

export interface DailyCoupleEvent {
  type: DailyEventType;
  title: string;
  description: string;
  effect: number;
  duration: number;
  startedAt: number;
}

export interface CoupleDungeon {
  id: string;
  name: string;
  description: string;
  difficulty: number;
  requiredLoveValue: number;
  rewards: DungeonReward[];
  unlocked: boolean;
}

export interface DungeonReward {
  type: 'gold' | 'item' | 'exp' | 'love';
  amount: number;
  itemId?: string;
}

export enum GuildRole {
  LEADER = 'leader',
  VICE_LEADER = 'vice_leader',
  MEMBER = 'member'
}

export interface Guild {
  id: string;
  name: string;
  leaderId: string;
  viceLeaders: string[];
  members: string[];
  level: number;
  exp: number;
  weddingHall: GuildWeddingHall;
  totalContribution: number;
  weeklyContribution: number;
  weddingCount: number;
  createdAt: number;
}

export interface GuildWeddingHall {
  level: number;
  luxuryBonus: number;
  dungeonBonus: number;
  maxCapacity: number;
  upgradeProgress: number;
  upgradeRequired: number;
}

export interface WeddingApproval {
  id: string;
  guildId: string;
  weddingId: string;
  requesterId: string;
  partnerId: string;
  status: ApprovalStatus;
  approvedBy?: string;
  createdAt: number;
  reviewedAt?: number;
}

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

export interface WeeklyLoveReport {
  weekStart: number;
  weekEnd: number;
  weddingStyleHeatmap: Record<WeddingStyle, number>;
  loveValueCurve: LoveValueDataPoint[];
  transactionTrend: TransactionDataPoint[];
  totalWeddings: number;
  totalLoveValue: number;
  totalTransactions: number;
  averageLuxury: number;
  topCouples: TopCoupleData[];
  topGuilds: TopGuildData[];
}

export interface LoveValueDataPoint {
  date: string;
  averageLove: number;
  maxLove: number;
  minLove: number;
}

export interface TransactionDataPoint {
  date: string;
  totalGold: number;
  transactionCount: number;
}

export interface TopCoupleData {
  player1Name: string;
  player2Name: string;
  loveValue: number;
  weddingLuxury: number;
}

export interface TopGuildData {
  guildName: string;
  weddingCount: number;
  totalLuxury: number;
  contribution: number;
}

export interface RankingEntry {
  rank: number;
  id: string;
  name: string;
  value: number;
  extra?: any;
}

export enum RankingType {
  LOVE_VALUE = 'love_value',
  WEDDING_COUNT = 'wedding_count',
  GUILD_CONTRIBUTION = 'guild_contribution'
}

export interface ServerAnnouncement {
  id: string;
  type: AnnouncementType;
  title: string;
  content: string;
  priority: number;
  timestamp: number;
  data?: any;
}

export enum AnnouncementType {
  WEDDING_COUNTDOWN = 'wedding_countdown',
  WEDDING_START = 'wedding_start',
  WEDDING_COMPLETE = 'wedding_complete',
  HEAVENLY_BLESSING = 'heavenly_blessing',
  LOVE_CALAMITY = 'love_calamity',
  GUILD_EVENT = 'guild_event',
  SYSTEM = 'system'
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
