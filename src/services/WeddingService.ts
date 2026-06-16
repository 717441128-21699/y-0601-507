import { v4 as uuidv4 } from 'uuid';
import { Wedding, WeddingStyle, WeddingStatus, Blessing, ServerAnnouncement, AnnouncementType, Player } from '../types';
import { DataStore } from './DataStore';
import { WEDDING_STYLES, DECORATION_ITEMS } from '../data/gameData';

export class WeddingService {
  private dataStore: DataStore;
  
  constructor() {
    this.dataStore = DataStore.getInstance();
  }
  
  public calculateLuxuryScore(style: WeddingStyle, decorations: string[], guildLuxuryBonus: number = 0): number {
    const styleData = WEDDING_STYLES[style];
    let luxuryScore = styleData.baseLuxury;
    
    decorations.forEach(decId => {
      const decoration = DECORATION_ITEMS[decId];
      if (decoration) {
        luxuryScore += decoration.luxuryBonus;
        const styleBonus = decoration.styleBonus[style] || 0;
        luxuryScore += styleBonus;
      }
    });
    
    luxuryScore += guildLuxuryBonus;
    
    return Math.floor(luxuryScore);
  }
  
  public calculateTotalCost(style: WeddingStyle, decorations: string[]): number {
    const styleData = WEDDING_STYLES[style];
    let totalCost = styleData.basePrice;
    
    decorations.forEach(decId => {
      const decoration = DECORATION_ITEMS[decId];
      if (decoration) {
        totalCost += decoration.price;
      }
    });
    
    return totalCost;
  }
  
  public calculateGuestGift(luxuryScore: number, guestCount: number = 0): number {
    const baseGift = Math.floor(luxuryScore * 2);
    const guestBonus = guestCount * 50;
    return baseGift + guestBonus;
  }
  
  public createWedding(
    player1Id: string,
    player2Id: string,
    style: WeddingStyle,
    decorations: string[],
    isGuildWedding: boolean = false,
    guildId?: string
  ): { success: boolean; wedding?: Wedding; message?: string } {
    const player1 = this.dataStore.getPlayer(player1Id);
    const player2 = this.dataStore.getPlayer(player2Id);
    
    if (!player1 || !player2) {
      return { success: false, message: '玩家不存在' };
    }
    
    if (player1.spouseId || player2.spouseId) {
      return { success: false, message: '双方或一方已有伴侣' };
    }
    
    let guildLuxuryBonus = 0;
    if (isGuildWedding && guildId) {
      const guild = this.dataStore.getGuild(guildId);
      if (guild) {
        guildLuxuryBonus = guild.weddingHall.luxuryBonus;
      }
    }
    
    const luxuryScore = this.calculateLuxuryScore(style, decorations, guildLuxuryBonus);
    const totalCost = this.calculateTotalCost(style, decorations);
    
    if (player1.gold < totalCost) {
      return { success: false, message: '金币不足' };
    }
    
    const guestGift = this.calculateGuestGift(luxuryScore);
    
    const now = Date.now();
    const countdownTime = 5 * 60 * 1000;
    
    const wedding: Wedding = {
      id: uuidv4(),
      player1Id,
      player2Id,
      style,
      decorations,
      luxuryScore,
      guestGift,
      totalGift: 0,
      blessings: [],
      blessingPoints: 0,
      countdownStartTime: now,
      weddingStartTime: now + countdownTime,
      status: WeddingStatus.PLANNING,
      interactionData: {
        totalViews: 0,
        chatMessages: 0,
        fireworkCount: 0,
        flowerRainCount: 0,
        cheerCount: 0
      },
      guildId,
      isGuildWedding,
      createdAt: now
    };
    
    player1.gold -= totalCost;
    
    this.dataStore.addWedding(wedding);
    
    return { success: true, wedding, message: '婚礼筹备完成' };
  }
  
  public startCountdown(weddingId: string): { success: boolean; message?: string } {
    const wedding = this.dataStore.getWedding(weddingId);
    
    if (!wedding) {
      return { success: false, message: '婚礼不存在' };
    }
    
    if (wedding.status !== WeddingStatus.PLANNING) {
      return { success: false, message: '婚礼状态不正确' };
    }
    
    const now = Date.now();
    const countdownTime = 5 * 60 * 1000;
    
    wedding.status = WeddingStatus.COUNTDOWN;
    wedding.countdownStartTime = now;
    wedding.weddingStartTime = now + countdownTime;
    
    const player1 = this.dataStore.getPlayer(wedding.player1Id);
    const player2 = this.dataStore.getPlayer(wedding.player2Id);
    
    const announcement: ServerAnnouncement = {
      id: uuidv4(),
      type: AnnouncementType.WEDDING_COUNTDOWN,
      title: '婚礼倒计时开始！',
      content: `恭喜${player1?.name || '???'}和${player2?.name || '???'}的婚礼即将开始！还有5分钟，让我们共同见证这美好时刻！`,
      priority: 3,
      timestamp: now,
      data: { weddingId, weddingStyle: wedding.style, luxuryScore: wedding.luxuryScore }
    };
    
    this.dataStore.addAnnouncement(announcement);
    
    return { success: true, message: '婚礼倒计时已开始' };
  }
  
  public startWedding(weddingId: string): { success: boolean; message?: string } {
    const wedding = this.dataStore.getWedding(weddingId);
    
    if (!wedding) {
      return { success: false, message: '婚礼不存在' };
    }
    
    if (wedding.status !== WeddingStatus.COUNTDOWN) {
      return { success: false, message: '婚礼状态不正确' };
    }
    
    wedding.status = WeddingStatus.ONGOING;
    
    const player1 = this.dataStore.getPlayer(wedding.player1Id);
    const player2 = this.dataStore.getPlayer(wedding.player2Id);
    
    const announcement: ServerAnnouncement = {
      id: uuidv4(),
      type: AnnouncementType.WEDDING_START,
      title: '婚礼开始！',
      content: `${player1?.name || '???'}和${player2?.name || '???'}的婚礼正式开始！让我们为新人送上最真挚的祝福！`,
      priority: 3,
      timestamp: Date.now(),
      data: { weddingId }
    };
    
    this.dataStore.addAnnouncement(announcement);
    
    return { success: true, message: '婚礼已开始' };
  }
  
  public completeWedding(weddingId: string): { success: boolean; message?: string } {
    const wedding = this.dataStore.getWedding(weddingId);
    
    if (!wedding) {
      return { success: false, message: '婚礼不存在' };
    }
    
    if (wedding.status !== WeddingStatus.ONGOING) {
      return { success: false, message: '婚礼状态不正确' };
    }
    
    wedding.status = WeddingStatus.COMPLETED;
    wedding.completedAt = Date.now();
    
    const player1 = this.dataStore.getPlayer(wedding.player1Id);
    const player2 = this.dataStore.getPlayer(wedding.player2Id);
    
    if (player1 && player2) {
      player1.spouseId = player2.id;
      player2.spouseId = player1.id;
      
      player1.marriageCount += 1;
      player2.marriageCount += 1;
      
      player1.totalWeddingLuxury += wedding.luxuryScore;
      player2.totalWeddingLuxury += wedding.luxuryScore;
      
      const giftSplit = Math.floor(wedding.totalGift / 2);
      player1.gold += giftSplit;
      player2.gold += giftSplit;
    }
    
    if (wedding.guildId) {
      const guild = this.dataStore.getGuild(wedding.guildId);
      if (guild) {
        guild.weddingCount += 1;
        guild.totalContribution += Math.floor(wedding.luxuryScore * 0.5);
        guild.weeklyContribution += Math.floor(wedding.luxuryScore * 0.5);
      }
    }
    
    const announcement: ServerAnnouncement = {
      id: uuidv4(),
      type: AnnouncementType.WEDDING_COMPLETE,
      title: '婚礼圆满完成！',
      content: `恭喜${player1?.name || '???'}和${player2?.name || '???'}喜结良缘！愿他们的爱情天长地久！`,
      priority: 3,
      timestamp: Date.now(),
      data: { weddingId, luxuryScore: wedding.luxuryScore, totalGift: wedding.totalGift }
    };
    
    this.dataStore.addAnnouncement(announcement);
    
    return { success: true, message: '婚礼已完成' };
  }
  
  public addBlessing(weddingId: string, playerId: string, message: string, giftAmount: number): { success: boolean; blessing?: Blessing; message?: string } {
    const wedding = this.dataStore.getWedding(weddingId);
    const player = this.dataStore.getPlayer(playerId);
    
    if (!wedding) {
      return { success: false, message: '婚礼不存在' };
    }
    
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }
    
    if (wedding.status !== WeddingStatus.COUNTDOWN && wedding.status !== WeddingStatus.ONGOING) {
      return { success: false, message: '婚礼已结束，无法祝福' };
    }
    
    if (player.gold < giftAmount) {
      return { success: false, message: '金币不足' };
    }
    
    if (giftAmount < 10) {
      return { success: false, message: '礼金最少10金币' };
    }
    
    player.gold -= giftAmount;
    wedding.totalGift += giftAmount;
    
    const blessingPoints = Math.floor(giftAmount / 10);
    wedding.blessingPoints += blessingPoints;
    
    const blessing: Blessing = {
      playerId,
      playerName: player.name,
      message,
      giftAmount,
      timestamp: Date.now()
    };
    
    wedding.blessings.push(blessing);
    
    return { success: true, blessing, message: '祝福已送达' };
  }
  
  public interactWithWedding(weddingId: string, interactionType: 'view' | 'firework' | 'flowerRain' | 'cheer'): { success: boolean; message?: string } {
    const wedding = this.dataStore.getWedding(weddingId);
    
    if (!wedding) {
      return { success: false, message: '婚礼不存在' };
    }
    
    if (wedding.status !== WeddingStatus.COUNTDOWN && wedding.status !== WeddingStatus.ONGOING) {
      return { success: false, message: '婚礼已结束' };
    }
    
    switch (interactionType) {
      case 'view':
        wedding.interactionData.totalViews += 1;
        break;
      case 'firework':
        wedding.interactionData.fireworkCount += 1;
        wedding.blessingPoints += 2;
        break;
      case 'flowerRain':
        wedding.interactionData.flowerRainCount += 1;
        wedding.blessingPoints += 3;
        break;
      case 'cheer':
        wedding.interactionData.cheerCount += 1;
        wedding.blessingPoints += 1;
        break;
    }
    
    return { success: true };
  }
  
  public getWedding(weddingId: string): Wedding | undefined {
    return this.dataStore.getWedding(weddingId);
  }
  
  public getActiveWeddings(): Wedding[] {
    return this.dataStore.getActiveWeddings();
  }
  
  public getWeddingStyles(): { id: WeddingStyle; name: string; description: string; icon: string; baseLuxury: number; basePrice: number }[] {
    return Object.entries(WEDDING_STYLES).map(([id, data]) => ({
      id: id as WeddingStyle,
      ...data
    }));
  }
  
  public getDecorations(): { id: string; name: string; category: string; luxuryBonus: number; price: number; icon: string }[] {
    return Object.values(DECORATION_ITEMS);
  }
}
