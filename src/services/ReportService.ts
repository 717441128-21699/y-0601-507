import { WeeklyLoveReport, WeddingStyle, LoveValueDataPoint, TransactionDataPoint, TopCoupleData, TopGuildData } from '../types';
import { DataStore } from './DataStore';
import { WEDDING_STYLES } from '../data/gameData';

export class ReportService {
  private dataStore: DataStore;
  
  constructor() {
    this.dataStore = DataStore.getInstance();
  }
  
  public generateWeeklyReport(): WeeklyLoveReport {
    const now = Date.now();
    const weekStart = now - 7 * 24 * 60 * 60 * 1000;
    
    const weddings = this.dataStore.getCompletedWeddings();
    const recentWeddings = weddings.filter(w => w.createdAt >= weekStart);
    
    const weddingStyleHeatmap: Record<WeddingStyle, number> = {
      [WeddingStyle.MAGICAL_FOREST]: 0,
      [WeddingStyle.CRYSTAL_PALACE]: 0,
      [WeddingStyle.FIRE_FESTIVAL]: 0,
      [WeddingStyle.OCEAN_DEPTHS]: 0,
      [WeddingStyle.STARRY_SKY]: 0,
      [WeddingStyle.ANCIENT_TEMPLE]: 0
    };
    
    let totalLoveValue = 0;
    let totalTransactions = 0;
    let totalGold = 0;
    let totalLuxury = 0;
    
    recentWeddings.forEach(wedding => {
      weddingStyleHeatmap[wedding.style] = (weddingStyleHeatmap[wedding.style] || 0) + 1;
      totalLuxury += wedding.luxuryScore;
      totalGold += wedding.totalGift;
      totalTransactions += wedding.blessings.length;
    });
    
    const marriages = this.dataStore.getAllMarriages();
    marriages.forEach(m => {
      totalLoveValue += m.loveValue;
    });
    
    const loveValueCurve: LoveValueDataPoint[] = [];
    const transactionTrend: TransactionDataPoint[] = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayWeddings = recentWeddings.filter(w => {
        const wDate = new Date(w.createdAt);
        return wDate.toISOString().split('T')[0] === dateStr;
      });
      
      const dayMarriages = marriages.filter(m => {
        const mDate = new Date(m.marriedAt);
        return mDate.toISOString().split('T')[0] <= dateStr;
      });
      
      const dayLoveValue = dayMarriages.reduce((sum, m) => sum + m.loveValue, 0);
      const avgLove = dayMarriages.length > 0 ? dayLoveValue / dayMarriages.length : 0;
      const maxLove = dayMarriages.length > 0 ? Math.max(...dayMarriages.map(m => m.loveValue)) : 0;
      const minLove = dayMarriages.length > 0 ? Math.min(...dayMarriages.map(m => m.loveValue)) : 0;
      
      loveValueCurve.push({
        date: dateStr,
        averageLove: Math.floor(avgLove),
        maxLove,
        minLove
      });
      
      const dayGold = dayWeddings.reduce((sum, w) => sum + w.totalGift, 0);
      const dayTransactions = dayWeddings.reduce((sum, w) => sum + w.blessings.length, 0);
      
      transactionTrend.push({
        date: dateStr,
        totalGold: dayGold,
        transactionCount: dayTransactions
      });
    }
    
    const topCouples: TopCoupleData[] = marriages
      .sort((a, b) => b.loveValue - a.loveValue)
      .slice(0, 10)
      .map(m => {
        const p1 = this.dataStore.getPlayer(m.player1Id);
        const p2 = this.dataStore.getPlayer(m.player2Id);
        const wedding = this.dataStore.getWedding(m.weddingId);
        return {
          player1Name: p1?.name || '???',
          player2Name: p2?.name || '???',
          loveValue: m.loveValue,
          weddingLuxury: wedding?.luxuryScore || 0
        };
      });
    
    const topGuilds: TopGuildData[] = this.dataStore.getAllGuilds()
      .sort((a, b) => b.totalContribution - a.totalContribution)
      .slice(0, 5)
      .map(g => ({
        guildName: g.name,
        weddingCount: g.weddingCount,
        totalLuxury: g.weddingHall.luxuryBonus * g.weddingCount,
        contribution: g.totalContribution
      }));
    
    const report: WeeklyLoveReport = {
      weekStart,
      weekEnd: now,
      weddingStyleHeatmap,
      loveValueCurve,
      transactionTrend,
      totalWeddings: recentWeddings.length,
      totalLoveValue,
      totalTransactions,
      averageLuxury: recentWeddings.length > 0 ? Math.floor(totalLuxury / recentWeddings.length) : 0,
      topCouples,
      topGuilds
    };
    
    this.dataStore.weeklyReports.push(report);
    if (this.dataStore.weeklyReports.length > 12) {
      this.dataStore.weeklyReports.shift();
    }
    
    return report;
  }
  
  public getLatestReport(): WeeklyLoveReport | null {
    if (this.dataStore.weeklyReports.length === 0) {
      return this.generateWeeklyReport();
    }
    return this.dataStore.weeklyReports[this.dataStore.weeklyReports.length - 1];
  }
  
  public getAllReports(): WeeklyLoveReport[] {
    return this.dataStore.weeklyReports;
  }
  
  public generateRadarChartData(coupleMarriageId?: string): {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      backgroundColor: string;
      borderColor: string;
    }[];
  } {
    const labels = ['恩爱值', '婚礼豪华度', '技能数量', '副本进度', '亲密度', '结婚天数'];
    
    if (coupleMarriageId) {
      const marriage = this.dataStore.getMarriage(coupleMarriageId);
      if (marriage) {
        const wedding = this.dataStore.getWedding(marriage.weddingId);
        const p1 = this.dataStore.getPlayer(marriage.player1Id);
        const intimacy = p1?.intimacy[marriage.player2Id] || 0;
        
        return {
          labels,
          datasets: [{
            label: '当前数据',
            data: [
              Math.min(marriage.loveValue / 100, 100),
              Math.min((wedding?.luxuryScore || 0) / 5, 100),
              Math.min(marriage.coupleSkills.length * 20, 100),
              Math.min(marriage.coupleDungeonProgress * 10, 100),
              Math.min(intimacy, 100),
              Math.min(marriage.marriageDays, 100)
            ],
            backgroundColor: 'rgba(255, 99, 132, 0.2)',
            borderColor: 'rgba(255, 99, 132, 1)'
          }]
        };
      }
    }
    
    const avgMarriage = this.dataStore.getAllMarriages();
    const avgLove = avgMarriage.length > 0 ? avgMarriage.reduce((s, m) => s + m.loveValue, 0) / avgMarriage.length : 0;
    const avgSkills = avgMarriage.length > 0 ? avgMarriage.reduce((s, m) => s + m.coupleSkills.length, 0) / avgMarriage.length : 0;
    const avgDays = avgMarriage.length > 0 ? avgMarriage.reduce((s, m) => s + m.marriageDays, 0) / avgMarriage.length : 0;
    
    return {
      labels,
      datasets: [{
        label: '全服平均',
        data: [
          Math.min(avgLove / 100, 100),
          60,
          Math.min(avgSkills * 20, 100),
          30,
          70,
          Math.min(avgDays, 100)
        ],
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        borderColor: 'rgba(54, 162, 235, 1)'
      }]
    };
  }
  
  public generateTrendChartData(): {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      borderColor: string;
      fill: boolean;
    }[];
  } {
    const report = this.getLatestReport();
    if (!report) {
      return { labels: [], datasets: [] };
    }
    
    return {
      labels: report.loveValueCurve.map(d => d.date.slice(5)),
      datasets: [
        {
          label: '平均恩爱值',
          data: report.loveValueCurve.map(d => d.averageLove),
          borderColor: 'rgba(255, 99, 132, 1)',
          fill: false
        },
        {
          label: '最高恩爱值',
          data: report.loveValueCurve.map(d => d.maxLove),
          borderColor: 'rgba(54, 162, 235, 1)',
          fill: false
        }
      ]
    };
  }
}
