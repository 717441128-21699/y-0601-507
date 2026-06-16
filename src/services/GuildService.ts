import { v4 as uuidv4 } from 'uuid';
import { Guild, GuildRole, WeddingApproval, ApprovalStatus, Player } from '../types';
import { DataStore } from './DataStore';
import { GUILD_HALL_UPGRADE_COSTS, GUILD_HALL_LUXURY_BONUSES, GUILD_HALL_DUNGEON_BONUSES } from '../data/gameData';

export class GuildService {
  private dataStore: DataStore;
  
  constructor() {
    this.dataStore = DataStore.getInstance();
  }
  
  public createGuild(name: string, leaderId: string): { success: boolean; guild?: Guild; message?: string } {
    const leader = this.dataStore.getPlayer(leaderId);
    
    if (!leader) {
      return { success: false, message: '玩家不存在' };
    }
    
    if (leader.guildId) {
      return { success: false, message: '您已加入公会' };
    }
    
    const existingGuild = Array.from(this.dataStore.getAllGuilds()).find(g => g.name === name);
    if (existingGuild) {
      return { success: false, message: '公会名称已存在' };
    }
    
    const createCost = 10000;
    if (leader.gold < createCost) {
      return { success: false, message: '金币不足' };
    }
    
    const guild: Guild = {
      id: uuidv4(),
      name,
      leaderId,
      viceLeaders: [],
      members: [leaderId],
      level: 1,
      exp: 0,
      weddingHall: {
        level: 1,
        luxuryBonus: GUILD_HALL_LUXURY_BONUSES[1],
        dungeonBonus: GUILD_HALL_DUNGEON_BONUSES[1],
        maxCapacity: 20,
        upgradeProgress: 0,
        upgradeRequired: GUILD_HALL_UPGRADE_COSTS[1]
      },
      totalContribution: 0,
      weeklyContribution: 0,
      weddingCount: 0,
      createdAt: Date.now()
    };
    
    leader.gold -= createCost;
    leader.guildId = guild.id;
    leader.guildRole = GuildRole.LEADER;
    
    this.dataStore.addGuild(guild);
    
    return { success: true, guild, message: '公会创建成功' };
  }
  
  public joinGuild(guildId: string, playerId: string): { success: boolean; message?: string } {
    const guild = this.dataStore.getGuild(guildId);
    const player = this.dataStore.getPlayer(playerId);
    
    if (!guild) {
      return { success: false, message: '公会不存在' };
    }
    
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }
    
    if (player.guildId) {
      return { success: false, message: '您已加入公会' };
    }
    
    if (guild.members.length >= guild.weddingHall.maxCapacity) {
      return { success: false, message: '公会人数已满' };
    }
    
    guild.members.push(playerId);
    player.guildId = guildId;
    player.guildRole = GuildRole.MEMBER;
    
    return { success: true, message: '加入公会成功' };
  }
  
  public leaveGuild(playerId: string): { success: boolean; message?: string } {
    const player = this.dataStore.getPlayer(playerId);
    
    if (!player || !player.guildId) {
      return { success: false, message: '您未加入任何公会' };
    }
    
    const guild = this.dataStore.getGuild(player.guildId);
    if (!guild) {
      return { success: false, message: '公会不存在' };
    }
    
    if (player.guildRole === GuildRole.LEADER) {
      return { success: false, message: '会长不能离开公会，请先转让会长' };
    }
    
    guild.members = guild.members.filter(m => m !== playerId);
    
    if (player.guildRole === GuildRole.VICE_LEADER) {
      guild.viceLeaders = guild.viceLeaders.filter(v => v !== playerId);
    }
    
    player.guildId = null;
    player.guildRole = null;
    
    return { success: true, message: '已离开公会' };
  }
  
  public setViceLeader(guildId: string, leaderId: string, playerId: string): { success: boolean; message?: string } {
    const guild = this.dataStore.getGuild(guildId);
    const leader = this.dataStore.getPlayer(leaderId);
    const player = this.dataStore.getPlayer(playerId);
    
    if (!guild || !leader || !player) {
      return { success: false, message: '参数错误' };
    }
    
    if (guild.leaderId !== leaderId) {
      return { success: false, message: '只有会长可以设置副会长' };
    }
    
    if (!guild.members.includes(playerId)) {
      return { success: false, message: '该玩家不在公会中' };
    }
    
    if (guild.viceLeaders.length >= 3) {
      return { success: false, message: '副会长数量已达上限' };
    }
    
    if (guild.viceLeaders.includes(playerId)) {
      return { success: false, message: '该玩家已是副会长' };
    }
    
    guild.viceLeaders.push(playerId);
    player.guildRole = GuildRole.VICE_LEADER;
    
    return { success: true, message: '设置成功' };
  }
  
  public contributeToWeddingHall(guildId: string, playerId: string, amount: number): { success: boolean; message?: string } {
    const guild = this.dataStore.getGuild(guildId);
    const player = this.dataStore.getPlayer(playerId);
    
    if (!guild || !player) {
      return { success: false, message: '参数错误' };
    }
    
    if (!guild.members.includes(playerId)) {
      return { success: false, message: '您不是公会成员' };
    }
    
    if (amount < 100) {
      return { success: false, message: '贡献金额最少100金币' };
    }
    
    if (player.gold < amount) {
      return { success: false, message: '金币不足' };
    }
    
    player.gold -= amount;
    guild.weddingHall.upgradeProgress += amount;
    guild.totalContribution += amount;
    guild.weeklyContribution += amount;
    
    if (guild.weddingHall.upgradeProgress >= guild.weddingHall.upgradeRequired) {
      if (guild.weddingHall.level < 5) {
        guild.weddingHall.level += 1;
        guild.weddingHall.luxuryBonus = GUILD_HALL_LUXURY_BONUSES[guild.weddingHall.level];
        guild.weddingHall.dungeonBonus = GUILD_HALL_DUNGEON_BONUSES[guild.weddingHall.level];
        guild.weddingHall.maxCapacity = 20 + guild.weddingHall.level * 10;
        guild.weddingHall.upgradeProgress = 0;
        guild.weddingHall.upgradeRequired = GUILD_HALL_UPGRADE_COSTS[guild.weddingHall.level];
      } else {
        guild.weddingHall.upgradeProgress = guild.weddingHall.upgradeRequired;
      }
    }
    
    return { success: true, message: '贡献成功' };
  }
  
  public requestGuildWedding(guildId: string, playerId: string, partnerId: string): { success: boolean; approval?: WeddingApproval; message?: string } {
    const guild = this.dataStore.getGuild(guildId);
    const player = this.dataStore.getPlayer(playerId);
    const partner = this.dataStore.getPlayer(partnerId);
    
    if (!guild || !player || !partner) {
      return { success: false, message: '参数错误' };
    }
    
    if (!guild.members.includes(playerId)) {
      return { success: false, message: '您不是公会成员' };
    }
    
    if (player.spouseId || partner.spouseId) {
      return { success: false, message: '双方或一方已有伴侣' };
    }
    
    const existingApprovals = this.dataStore.getPendingApprovalsForGuild(guildId);
    if (existingApprovals.length >= 5) {
      return { success: false, message: '待审批婚礼过多，请稍后再试' };
    }
    
    const approval: WeddingApproval = {
      id: uuidv4(),
      guildId,
      weddingId: '',
      requesterId: playerId,
      partnerId,
      status: ApprovalStatus.PENDING,
      createdAt: Date.now()
    };
    
    this.dataStore.addWeddingApproval(approval);
    
    return { success: true, approval, message: '申请已提交' };
  }
  
  public approveGuildWedding(approvalId: string, approverId: string, approved: boolean): { success: boolean; message?: string } {
    const approval = this.dataStore.getWeddingApproval(approvalId);
    
    if (!approval) {
      return { success: false, message: '审批不存在' };
    }
    
    const guild = this.dataStore.getGuild(approval.guildId);
    const approver = this.dataStore.getPlayer(approverId);
    
    if (!guild || !approver) {
      return { success: false, message: '参数错误' };
    }
    
    if (approver.guildRole !== GuildRole.LEADER && approver.guildRole !== GuildRole.VICE_LEADER) {
      return { success: false, message: '您没有审批权限' };
    }
    
    if (approval.status !== ApprovalStatus.PENDING) {
      return { success: false, message: '审批已处理' };
    }
    
    approval.status = approved ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED;
    approval.approvedBy = approverId;
    approval.reviewedAt = Date.now();
    
    return { success: true, message: approved ? '审批通过' : '已拒绝' };
  }
  
  public getGuild(guildId: string): Guild | undefined {
    return this.dataStore.getGuild(guildId);
  }
  
  public getGuildByPlayer(playerId: string): Guild | undefined {
    const player = this.dataStore.getPlayer(playerId);
    if (!player || !player.guildId) return undefined;
    return this.dataStore.getGuild(player.guildId);
  }
  
  public getAllGuilds(): Guild[] {
    return this.dataStore.getAllGuilds();
  }
  
  public getGuildMembers(guildId: string): Player[] {
    const guild = this.dataStore.getGuild(guildId);
    if (!guild) return [];
    
    return guild.members
      .map(id => this.dataStore.getPlayer(id))
      .filter(p => p !== undefined) as Player[];
  }
  
  public getPendingApprovals(guildId: string): WeddingApproval[] {
    return this.dataStore.getPendingApprovalsForGuild(guildId);
  }
}
