import { v4 as uuidv4 } from 'uuid';
import { Proposal, ProposalStatus, ProposalEventType, ItemQuality, Player, ServerAnnouncement, AnnouncementType } from '../types';
import { DataStore } from './DataStore';
import { ITEMS, QUALITY_POWER_MAP } from '../data/gameData';

export class ProposalService {
  private dataStore: DataStore;
  
  constructor() {
    this.dataStore = DataStore.getInstance();
  }
  
  public calculateSuccessRate(intimacy: number, tokenQuality: ItemQuality): number {
    const intimacyBonus = Math.min(intimacy / 100 * 50, 50);
    const qualityPower = QUALITY_POWER_MAP[tokenQuality] || 10;
    const qualityBonus = Math.min(qualityPower / 2, 40);
    
    let baseRate = 20 + intimacyBonus + qualityBonus;
    return Math.min(baseRate, 95);
  }
  
  public rollForEvent(): { type: ProposalEventType; description: string } {
    const roll = Math.random() * 100;
    
    if (roll < 5) {
      return {
        type: ProposalEventType.LOVE_CALAMITY,
        description: '天降情劫！乌云密布，雷声阵阵，似乎有不祥之兆...'
      };
    } else if (roll > 95) {
      return {
        type: ProposalEventType.HEAVENLY_BLESSING,
        description: '天降祥瑞！彩虹当空，百花齐放，这是美好的预兆！'
      };
    }
    
    return {
      type: ProposalEventType.NONE,
      description: ''
    };
  }
  
  public applyEventEffect(baseRate: number, eventType: ProposalEventType): number {
    switch (eventType) {
      case ProposalEventType.LOVE_CALAMITY:
        return Math.max(baseRate - 30, 5);
      case ProposalEventType.HEAVENLY_BLESSING:
        return Math.min(baseRate + 25, 100);
      default:
        return baseRate;
    }
  }
  
  public createProposal(proposerId: string, targetId: string, tokenItemId: string): { success: boolean; proposal?: Proposal; message?: string } {
    const proposer = this.dataStore.getPlayer(proposerId);
    const target = this.dataStore.getPlayer(targetId);
    
    if (!proposer || !target) {
      return { success: false, message: '玩家不存在' };
    }
    
    if (proposer.spouseId || target.spouseId) {
      return { success: false, message: '双方或一方已有伴侣' };
    }
    
    const inventoryItem = proposer.inventory.find(i => i.itemId === tokenItemId);
    if (!inventoryItem || inventoryItem.quantity < 1) {
      return { success: false, message: '定情信物不足' };
    }
    
    const tokenItem = ITEMS[tokenItemId];
    if (!tokenItem) {
      return { success: false, message: '信物不存在' };
    }
    
    const pendingProposals = this.dataStore.getPendingProposalsForPlayer(proposerId);
    if (pendingProposals.length > 0) {
      return { success: false, message: '已有待处理的求婚' };
    }
    
    const intimacy = proposer.intimacy[targetId] || 0;
    
    const baseSuccessRate = this.calculateSuccessRate(intimacy, tokenItem.quality);
    const eventResult = this.rollForEvent();
    const finalSuccessRate = this.applyEventEffect(baseSuccessRate, eventResult.type);
    
    const proposal: Proposal = {
      id: uuidv4(),
      proposerId,
      targetId,
      tokenItemId,
      tokenItemName: tokenItem.name,
      tokenQuality: tokenItem.quality,
      baseSuccessRate,
      finalSuccessRate,
      eventType: eventResult.type,
      eventDescription: eventResult.description,
      status: ProposalStatus.PENDING,
      intimacy,
      createdAt: Date.now()
    };
    
    inventoryItem.quantity -= 1;
    if (inventoryItem.quantity <= 0) {
      proposer.inventory = proposer.inventory.filter(i => i.itemId !== tokenItemId);
    }
    
    this.dataStore.addProposal(proposal);
    
    if (eventResult.type === ProposalEventType.HEAVENLY_BLESSING) {
      const announcement: ServerAnnouncement = {
        id: uuidv4(),
        type: AnnouncementType.HEAVENLY_BLESSING,
        title: '天降祥瑞！',
        content: `${proposer.name}向${target.name}求婚时天降祥瑞，百花齐放！愿有情人终成眷属！`,
        priority: 2,
        timestamp: Date.now(),
        data: { proposalId: proposal.id }
      };
      this.dataStore.addAnnouncement(announcement);
    } else if (eventResult.type === ProposalEventType.LOVE_CALAMITY) {
      const announcement: ServerAnnouncement = {
        id: uuidv4(),
        type: AnnouncementType.LOVE_CALAMITY,
        title: '情劫降临！',
        content: `${proposer.name}向${target.name}求婚时遭遇情劫，不知能否度过此劫...`,
        priority: 2,
        timestamp: Date.now(),
        data: { proposalId: proposal.id }
      };
      this.dataStore.addAnnouncement(announcement);
    }
    
    return { success: true, proposal, message: '求婚已发送' };
  }
  
  public respondToProposal(proposalId: string, targetId: string, accept: boolean): { success: boolean; proposal?: Proposal; message?: string } {
    const proposal = this.dataStore.getProposal(proposalId);
    
    if (!proposal) {
      return { success: false, message: '求婚不存在' };
    }
    
    if (proposal.targetId !== targetId) {
      return { success: false, message: '无权处理此求婚' };
    }
    
    if (proposal.status !== ProposalStatus.PENDING) {
      return { success: false, message: '求婚已处理' };
    }
    
    const proposer = this.dataStore.getPlayer(proposal.proposerId);
    const target = this.dataStore.getPlayer(proposal.targetId);
    
    if (!proposer || !target) {
      return { success: false, message: '玩家不存在' };
    }
    
    if (accept) {
      const successRoll = Math.random() * 100;
      const isSuccess = successRoll < proposal.finalSuccessRate;
      
      if (isSuccess) {
        proposal.status = ProposalStatus.ACCEPTED;
        
        const intimacyIncrease = Math.floor(20 + Math.random() * 30);
        proposer.intimacy[targetId] = Math.min((proposer.intimacy[targetId] || 0) + intimacyIncrease, 200);
        target.intimacy[proposal.proposerId] = Math.min((target.intimacy[proposal.proposerId] || 0) + intimacyIncrease, 200);
      } else {
        proposal.status = ProposalStatus.FAILED;
        
        const intimacyDecrease = Math.floor(5 + Math.random() * 10);
        proposer.intimacy[targetId] = Math.max((proposer.intimacy[targetId] || 0) - intimacyDecrease, 0);
        target.intimacy[proposal.proposerId] = Math.max((target.intimacy[proposal.proposerId] || 0) - intimacyDecrease, 0);
      }
    } else {
      proposal.status = ProposalStatus.REJECTED;
    }
    
    proposal.resolvedAt = Date.now();
    
    return { success: true, proposal, message: accept ? '已接受求婚' : '已拒绝求婚' };
  }
  
  public getPlayerProposals(playerId: string): Proposal[] {
    return this.dataStore.getPendingProposalsForPlayer(playerId);
  }
  
  public getProposal(proposalId: string): Proposal | undefined {
    return this.dataStore.getProposal(proposalId);
  }
}
