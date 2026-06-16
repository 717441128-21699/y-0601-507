import { v4 as uuidv4 } from 'uuid';
import { Player, Proposal, Wedding, Marriage, Guild, WeddingApproval, WeeklyLoveReport, RankingType, RankingEntry, ServerAnnouncement } from '../types';
import { ITEMS } from '../data/gameData';

export class DataStore {
  private static instance: DataStore;
  
  public players: Map<string, Player> = new Map();
  public proposals: Map<string, Proposal> = new Map();
  public weddings: Map<string, Wedding> = new Map();
  public marriages: Map<string, Marriage> = new Map();
  public guilds: Map<string, Guild> = new Map();
  public weddingApprovals: Map<string, WeddingApproval> = new Map();
  public weeklyReports: WeeklyLoveReport[] = [];
  public announcements: ServerAnnouncement[] = [];
  
  private constructor() {
    this.initializeMockData();
  }
  
  public static getInstance(): DataStore {
    if (!DataStore.instance) {
      DataStore.instance = new DataStore();
    }
    return DataStore.instance;
  }
  
  private initializeMockData(): void {
    const mockPlayers = [
      { name: '剑圣追风', avatar: '⚔️', level: 85, gold: 50000 },
      { name: '魔法少女小樱', avatar: '🔮', level: 78, gold: 35000 },
      { name: '暗夜刺客', avatar: '🗡️', level: 92, gold: 80000 },
      { name: '圣光牧师', avatar: '✨', level: 70, gold: 25000 },
      { name: '烈焰法师', avatar: '🔥', level: 88, gold: 60000 },
      { name: '冰霜女王', avatar: '❄️', level: 95, gold: 90000 },
      { name: '森林精灵', avatar: '🌿', level: 65, gold: 20000 },
      { name: '雷霆战士', avatar: '⚡', level: 82, gold: 45000 }
    ];
    
    mockPlayers.forEach((p, index) => {
      const player: Player = {
        id: uuidv4(),
        name: p.name,
        avatar: p.avatar,
        level: p.level,
        gold: p.gold,
        guildId: null,
        guildRole: null,
        spouseId: null,
        intimacy: {},
        inventory: [
          { itemId: 'rose_ring', quantity: 3 },
          { itemId: 'crystal_necklace', quantity: 1 }
        ],
        skills: [],
        titles: [],
        achievements: [],
        marriageCount: 0,
        totalWeddingLuxury: 0,
        createdAt: Date.now() - Math.random() * 10000000000,
        lastLoginAt: Date.now()
      };
      
      mockPlayers.forEach((p2, j) => {
        if (index !== j) {
          player.intimacy[Object.keys(this.players)[j] || 'temp_' + j] = Math.floor(Math.random() * 100);
        }
      });
      
      this.players.set(player.id, player);
    });
    
    const playerArray = Array.from(this.players.values());
    playerArray.forEach((player, i) => {
      playerArray.forEach((other, j) => {
        if (i !== j) {
          player.intimacy[other.id] = Math.floor(Math.random() * 80) + 20;
        }
      });
    });
    
    const mockGuilds = [
      { name: '星辰联盟', leaderIdx: 0 },
      { name: '烈焰军团', leaderIdx: 2 }
    ];
    
    mockGuilds.forEach((g) => {
      const leader = playerArray[g.leaderIdx];
      const guild: Guild = {
        id: uuidv4(),
        name: g.name,
        leaderId: leader.id,
        viceLeaders: [],
        members: [leader.id],
        level: 3,
        exp: 5000,
        weddingHall: {
          level: 2,
          luxuryBonus: 25,
          dungeonBonus: 10,
          maxCapacity: 50,
          upgradeProgress: 500,
          upgradeRequired: 3000
        },
        totalContribution: 15000,
        weeklyContribution: 3000,
        weddingCount: 5,
        createdAt: Date.now() - 5000000000
      };
      
      leader.guildId = guild.id;
      leader.guildRole = 'leader' as any;
      
      for (let i = 0; i < 3; i++) {
        const member = playerArray[(g.leaderIdx + i + 1) % playerArray.length];
        if (!member.guildId) {
          guild.members.push(member.id);
          member.guildId = guild.id;
          member.guildRole = 'member' as any;
        }
      }
      
      this.guilds.set(guild.id, guild);
    });
  }
  
  public getPlayer(id: string): Player | undefined {
    return this.players.get(id);
  }
  
  public getPlayerByName(name: string): Player | undefined {
    return Array.from(this.players.values()).find(p => p.name === name);
  }
  
  public getAllPlayers(): Player[] {
    return Array.from(this.players.values());
  }
  
  public addPlayer(player: Player): void {
    this.players.set(player.id, player);
  }
  
  public getProposal(id: string): Proposal | undefined {
    return this.proposals.get(id);
  }
  
  public addProposal(proposal: Proposal): void {
    this.proposals.set(proposal.id, proposal);
  }
  
  public getPendingProposalsForPlayer(playerId: string): Proposal[] {
    return Array.from(this.proposals.values()).filter(
      p => p.status === 'pending' && (p.proposerId === playerId || p.targetId === playerId)
    );
  }
  
  public getWedding(id: string): Wedding | undefined {
    return this.weddings.get(id);
  }
  
  public addWedding(wedding: Wedding): void {
    this.weddings.set(wedding.id, wedding);
  }
  
  public getActiveWeddings(): Wedding[] {
    return Array.from(this.weddings.values()).filter(
      w => w.status === 'countdown' || w.status === 'ongoing'
    );
  }
  
  public getCompletedWeddings(): Wedding[] {
    return Array.from(this.weddings.values()).filter(w => w.status === 'completed');
  }
  
  public getMarriage(id: string): Marriage | undefined {
    return this.marriages.get(id);
  }
  
  public getMarriageByPlayer(playerId: string): Marriage | undefined {
    return Array.from(this.marriages.values()).find(
      m => m.player1Id === playerId || m.player2Id === playerId
    );
  }
  
  public addMarriage(marriage: Marriage): void {
    this.marriages.set(marriage.id, marriage);
  }
  
  public getAllMarriages(): Marriage[] {
    return Array.from(this.marriages.values());
  }
  
  public getGuild(id: string): Guild | undefined {
    return this.guilds.get(id);
  }
  
  public getAllGuilds(): Guild[] {
    return Array.from(this.guilds.values());
  }
  
  public addGuild(guild: Guild): void {
    this.guilds.set(guild.id, guild);
  }
  
  public getWeddingApproval(id: string): WeddingApproval | undefined {
    return this.weddingApprovals.get(id);
  }
  
  public getPendingApprovalsForGuild(guildId: string): WeddingApproval[] {
    return Array.from(this.weddingApprovals.values()).filter(
      a => a.guildId === guildId && a.status === 'pending'
    );
  }
  
  public addWeddingApproval(approval: WeddingApproval): void {
    this.weddingApprovals.set(approval.id, approval);
  }
  
  public addAnnouncement(announcement: ServerAnnouncement): void {
    this.announcements.unshift(announcement);
    if (this.announcements.length > 50) {
      this.announcements.pop();
    }
  }
  
  public getRecentAnnouncements(limit: number = 20): ServerAnnouncement[] {
    return this.announcements.slice(0, limit);
  }
  
  public getRankings(type: RankingType, limit: number = 10): RankingEntry[] {
    let entries: RankingEntry[] = [];
    
    switch (type) {
      case RankingType.LOVE_VALUE: {
        const marriages = this.getAllMarriages().sort((a, b) => b.loveValue - a.loveValue);
        entries = marriages.slice(0, limit).map((m, idx) => {
          const p1 = this.getPlayer(m.player1Id);
          const p2 = this.getPlayer(m.player2Id);
          return {
            rank: idx + 1,
            id: m.id,
            name: `${p1?.name || '???'} & ${p2?.name || '???'}`,
            value: m.loveValue,
            extra: {
              player1Name: p1?.name,
              player2Name: p2?.name,
              marriageDays: m.marriageDays
            }
          };
        });
        break;
      }
      case RankingType.WEDDING_COUNT: {
        const players = this.getAllPlayers()
          .filter(p => p.marriageCount > 0)
          .sort((a, b) => b.marriageCount - a.marriageCount);
        entries = players.slice(0, limit).map((p, idx) => ({
          rank: idx + 1,
          id: p.id,
          name: p.name,
          value: p.marriageCount,
          extra: {
            avatar: p.avatar,
            totalLuxury: p.totalWeddingLuxury
          }
        }));
        break;
      }
      case RankingType.GUILD_CONTRIBUTION: {
        const guilds = this.getAllGuilds().sort((a, b) => b.totalContribution - a.totalContribution);
        entries = guilds.slice(0, limit).map((g, idx) => ({
          rank: idx + 1,
          id: g.id,
          name: g.name,
          value: g.totalContribution,
          extra: {
            level: g.level,
            memberCount: g.members.length,
            weddingCount: g.weddingCount
          }
        }));
        break;
      }
    }
    
    return entries;
  }
}
