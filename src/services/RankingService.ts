import { RankingType, RankingEntry } from '../types';
import { DataStore } from './DataStore';

export class RankingService {
  private dataStore: DataStore;
  
  constructor() {
    this.dataStore = DataStore.getInstance();
  }
  
  public getRankings(type: RankingType, limit: number = 10): RankingEntry[] {
    return this.dataStore.getRankings(type, limit);
  }
  
  public getLoveValueRankings(limit: number = 10): RankingEntry[] {
    return this.dataStore.getRankings(RankingType.LOVE_VALUE, limit);
  }
  
  public getWeddingCountRankings(limit: number = 10): RankingEntry[] {
    return this.dataStore.getRankings(RankingType.WEDDING_COUNT, limit);
  }
  
  public getGuildContributionRankings(limit: number = 10): RankingEntry[] {
    return this.dataStore.getRankings(RankingType.GUILD_CONTRIBUTION, limit);
  }
  
  public getAllRankings(limit: number = 10): {
    loveValue: RankingEntry[];
    weddingCount: RankingEntry[];
    guildContribution: RankingEntry[];
  } {
    return {
      loveValue: this.getLoveValueRankings(limit),
      weddingCount: this.getWeddingCountRankings(limit),
      guildContribution: this.getGuildContributionRankings(limit)
    };
  }
  
  public getPlayerRank(playerId: string, type: RankingType): number {
    const rankings = this.dataStore.getRankings(type, 100);
    const rank = rankings.find(r => r.id === playerId || (r.extra && r.extra.player1Name));
    return rank ? rank.rank : -1;
  }
}
