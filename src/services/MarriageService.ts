import { v4 as uuidv4 } from 'uuid';
import { Marriage, DailyCoupleEvent, DailyEventType, CoupleDungeon, Skill, Player } from '../types';
import { DataStore } from './DataStore';
import { COUPLE_SKILLS, COUPLE_DUNGEONS, SWEET_EVENTS, COLD_WAR_EVENTS } from '../data/gameData';

export class MarriageService {
  private dataStore: DataStore;
  
  constructor() {
    this.dataStore = DataStore.getInstance();
  }
  
  public createMarriage(player1Id: string, player2Id: string, weddingId: string, initialLuxury: number): Marriage {
    const initialLoveValue = 100 + Math.floor(initialLuxury * 0.5);
    
    const marriage: Marriage = {
      id: uuidv4(),
      player1Id,
      player2Id,
      weddingId,
      loveValue: initialLoveValue,
      maxLoveValue: 9999,
      coupleSkills: [],
      coupleDungeonProgress: 0,
      dailyEvent: null,
      marriageDays: 0,
      marriedAt: Date.now(),
      lastDailyUpdate: Date.now()
    };
    
    this.dataStore.addMarriage(marriage);
    this.unlockInitialSkills(marriage.id);
    
    return marriage;
  }
  
  public unlockInitialSkills(marriageId: string): void {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return;
    
    const initialSkillIds = ['heart_link', 'love_shield'];
    marriage.coupleSkills = [...initialSkillIds];
    
    const p1 = this.dataStore.getPlayer(marriage.player1Id);
    const p2 = this.dataStore.getPlayer(marriage.player2Id);
    
    initialSkillIds.forEach(skillId => {
      const skill = COUPLE_SKILLS[skillId];
      if (skill) {
        if (p1 && !p1.skills.find(s => s.id === skillId)) {
          p1.skills.push({ ...skill, unlockedAt: Date.now() });
        }
        if (p2 && !p2.skills.find(s => s.id === skillId)) {
          p2.skills.push({ ...skill, unlockedAt: Date.now() });
        }
      }
    });
  }
  
  public checkSkillUnlock(marriageId: string): string[] {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return [];
    
    const newlyUnlocked: string[] = [];
    const loveValue = marriage.loveValue;
    
    const unlockRequirements: Record<string, number> = {
      'heart_link': 0,
      'love_shield': 0,
      'twin_blades': 500,
      'love_burst': 1000,
      'eternity_blessing': 2000
    };
    
    Object.entries(unlockRequirements).forEach(([skillId, requiredLove]) => {
      if (loveValue >= requiredLove && !marriage.coupleSkills.includes(skillId)) {
        marriage.coupleSkills.push(skillId);
        newlyUnlocked.push(skillId);
        
        const skill = COUPLE_SKILLS[skillId];
        if (skill) {
          const p1 = this.dataStore.getPlayer(marriage.player1Id);
          const p2 = this.dataStore.getPlayer(marriage.player2Id);
          
          if (p1 && !p1.skills.find(s => s.id === skillId)) {
            p1.skills.push({ ...skill, unlockedAt: Date.now() });
          }
          if (p2 && !p2.skills.find(s => s.id === skillId)) {
            p2.skills.push({ ...skill, unlockedAt: Date.now() });
          }
        }
      }
    });
    
    return newlyUnlocked;
  }
  
  public generateDailyEvent(marriageId: string): DailyCoupleEvent | null {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return null;
    
    const today = new Date().toDateString();
    if (marriage.dailyEventDate === today && marriage.dailyEvent) {
      return marriage.dailyEvent;
    }
    
    const roll = Math.random() * 100;
    let event: DailyCoupleEvent;
    
    if (roll < 35) {
      const sweetEvent = SWEET_EVENTS[Math.floor(Math.random() * SWEET_EVENTS.length)];
      event = {
        type: DailyEventType.SWEET,
        title: sweetEvent.title,
        description: sweetEvent.description,
        effect: sweetEvent.effect,
        duration: 24 * 60 * 60 * 1000,
        startedAt: Date.now()
      };
    } else if (roll < 55) {
      const coldWarEvent = COLD_WAR_EVENTS[Math.floor(Math.random() * COLD_WAR_EVENTS.length)];
      event = {
        type: DailyEventType.COLD_WAR,
        title: coldWarEvent.title,
        description: coldWarEvent.description,
        effect: coldWarEvent.effect,
        duration: 12 * 60 * 60 * 1000,
        startedAt: Date.now()
      };
    } else {
      event = {
        type: DailyEventType.NONE,
        title: '平静的一天',
        description: '今天是平静的一天，没有特别的事情发生',
        effect: 0,
        duration: 0,
        startedAt: Date.now()
      };
    }
    
    marriage.dailyEvent = event;
    marriage.dailyEventDate = today;
    marriage.lastDailyUpdate = Date.now();
    
    if (event.effect !== 0) {
      marriage.loveValue = Math.max(0, Math.min(marriage.maxLoveValue, marriage.loveValue + event.effect));
      this.checkSkillUnlock(marriageId);
    }
    
    return event;
  }
  
  public addLoveValue(marriageId: string, amount: number): number {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return 0;
    
    const dailyEvent = marriage.dailyEvent;
    let finalAmount = amount;
    
    if (dailyEvent) {
      if (dailyEvent.type === DailyEventType.SWEET) {
        finalAmount = Math.floor(amount * 1.2);
      } else if (dailyEvent.type === DailyEventType.COLD_WAR) {
        finalAmount = Math.floor(amount * 0.7);
      }
    }
    
    marriage.loveValue = Math.min(marriage.maxLoveValue, marriage.loveValue + finalAmount);
    this.checkSkillUnlock(marriageId);
    
    return marriage.loveValue;
  }
  
  public getAvailableDungeons(marriageId: string): CoupleDungeon[] {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return [];
    
    return COUPLE_DUNGEONS.map(dungeon => ({
      ...dungeon,
      unlocked: marriage.loveValue >= dungeon.requiredLoveValue
    }));
  }
  
  public completeDungeon(marriageId: string, dungeonId: string, guildBonus: number = 0): { success: boolean; rewards?: any; message?: string } {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return { success: false, message: '婚姻不存在' };
    
    const dungeon = COUPLE_DUNGEONS.find(d => d.id === dungeonId);
    if (!dungeon) return { success: false, message: '副本不存在' };
    
    if (marriage.loveValue < dungeon.requiredLoveValue) {
      return { success: false, message: '恩爱值不足' };
    }
    
    const dailyEvent = marriage.dailyEvent;
    let rewardMultiplier = 1;
    
    if (dailyEvent) {
      if (dailyEvent.type === DailyEventType.SWEET) {
        rewardMultiplier = 1.3;
      } else if (dailyEvent.type === DailyEventType.COLD_WAR) {
        rewardMultiplier = 0.8;
      }
    }
    
    rewardMultiplier *= (1 + guildBonus / 100);
    
    const rewards: any = {};
    
    dungeon.rewards.forEach(reward => {
      const amount = Math.floor(reward.amount * rewardMultiplier);
      
      switch (reward.type) {
        case 'gold':
          rewards.gold = amount;
          const p1 = this.dataStore.getPlayer(marriage.player1Id);
          const p2 = this.dataStore.getPlayer(marriage.player2Id);
          if (p1) p1.gold += Math.floor(amount / 2);
          if (p2) p2.gold += Math.floor(amount / 2);
          break;
        case 'love':
          rewards.love = amount;
          this.addLoveValue(marriageId, amount);
          break;
        case 'exp':
          rewards.exp = amount;
          break;
      }
    });
    
    marriage.coupleDungeonProgress += 1;
    
    return { success: true, rewards, message: '副本完成' };
  }
  
  public getMarriageByPlayer(playerId: string): Marriage | undefined {
    return this.dataStore.getMarriageByPlayer(playerId);
  }
  
  public getMarriage(marriageId: string): Marriage | undefined {
    return this.dataStore.getMarriage(marriageId);
  }
  
  public getCoupleSkills(marriageId: string): Skill[] {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return [];
    
    return marriage.coupleSkills
      .map(id => COUPLE_SKILLS[id])
      .filter(skill => skill !== undefined);
  }
  
  public getSpouse(playerId: string): Player | undefined {
    const marriage = this.dataStore.getMarriageByPlayer(playerId);
    if (!marriage) return undefined;
    
    const spouseId = marriage.player1Id === playerId ? marriage.player2Id : marriage.player1Id;
    return this.dataStore.getPlayer(spouseId);
  }
  
  public updateMarriageDays(): void {
    const marriages = this.dataStore.getAllMarriages();
    const now = Date.now();
    
    marriages.forEach(marriage => {
      const days = Math.floor((now - marriage.marriedAt) / (24 * 60 * 60 * 1000));
      marriage.marriageDays = days;
      
      this.addLoveValue(marriage.id, Math.floor(days * 2));
    });
  }
  
  public resolveColdWar(marriageId: string): { success: boolean; message?: string } {
    const marriage = this.dataStore.getMarriage(marriageId);
    if (!marriage) return { success: false, message: '婚姻不存在' };
    
    if (!marriage.dailyEvent || marriage.dailyEvent.type !== DailyEventType.COLD_WAR) {
      return { success: false, message: '当前没有冷战事件' };
    }
    
    marriage.dailyEvent = {
      type: DailyEventType.SWEET,
      title: '和好如初',
      description: '通过沟通，你们化解了误会，感情更加深厚了！',
      effect: 5,
      duration: 6 * 60 * 60 * 1000,
      startedAt: Date.now()
    };
    
    marriage.loveValue = Math.min(marriage.maxLoveValue, marriage.loveValue + 5);
    
    return { success: true, message: '已化解冷战' };
  }
}
