import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import path from 'path';
import { ProposalService } from '../services/ProposalService';
import { WeddingService } from '../services/WeddingService';
import { MarriageService } from '../services/MarriageService';
import { GuildService } from '../services/GuildService';
import { ReportService } from '../services/ReportService';
import { RankingService } from '../services/RankingService';
import { DataStore } from '../services/DataStore';
import { ITEMS } from '../data/gameData';
import { RankingType, WeddingStyle, ApiResponse, WeddingStatus } from '../types';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../../public')));

const dataStore = DataStore.getInstance();
const proposalService = new ProposalService();
const weddingService = new WeddingService();
const marriageService = new MarriageService();
const guildService = new GuildService();
const reportService = new ReportService();
const rankingService = new RankingService();

// 中间件：设置当前玩家（简化版，实际应使用token验证）
app.use((req, res, next) => {
  const playerId = req.headers['x-player-id'] as string;
  (req as any).playerId = playerId;
  next();
});

// 玩家相关API
app.get('/api/players', (req, res) => {
  const players = dataStore.getAllPlayers();
  const result = players.map(p => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    level: p.level,
    spouseId: p.spouseId,
    guildId: p.guildId,
    guildRole: p.guildRole,
    marriageCount: p.marriageCount
  }));
  res.json({ success: true, data: result } as ApiResponse);
});

app.get('/api/players/:id', (req, res) => {
  const player = dataStore.getPlayer(req.params.id);
  if (!player) {
    return res.json({ success: false, error: '玩家不存在' } as ApiResponse);
  }
  
  const spouse = player.spouseId ? dataStore.getPlayer(player.spouseId) : null;
  const marriage = marriageService.getMarriageByPlayer(player.id);
  const guild = player.guildId ? guildService.getGuild(player.guildId) : null;
  
  res.json({
    success: true,
    data: {
      ...player,
      spouseName: spouse?.name,
      spouseAvatar: spouse?.avatar,
      marriage: marriage ? {
        id: marriage.id,
        loveValue: marriage.loveValue,
        maxLoveValue: marriage.maxLoveValue,
        marriageDays: marriage.marriageDays,
        coupleSkills: marriage.coupleSkills,
        dailyEvent: marriage.dailyEvent
      } : null,
      guild: guild ? {
        id: guild.id,
        name: guild.name,
        role: player.guildRole,
        level: guild.level
      } : null
    }
  } as ApiResponse);
});

app.get('/api/players/:id/intimacy', (req, res) => {
  const player = dataStore.getPlayer(req.params.id);
  if (!player) {
    return res.json({ success: false, error: '玩家不存在' } as ApiResponse);
  }
  
  const intimacyList = Object.entries(player.intimacy).map(([otherId, value]) => {
    const other = dataStore.getPlayer(otherId);
    return {
      playerId: otherId,
      playerName: other?.name || '???',
      playerAvatar: other?.avatar || '❓',
      value
    };
  }).sort((a, b) => b.value - a.value);
  
  res.json({ success: true, data: intimacyList } as ApiResponse);
});

// 物品相关API
app.get('/api/items/tokens', (req, res) => {
  const tokens = Object.values(ITEMS);
  res.json({ success: true, data: tokens } as ApiResponse);
});

app.get('/api/players/:id/inventory', (req, res) => {
  const player = dataStore.getPlayer(req.params.id);
  if (!player) {
    return res.json({ success: false, error: '玩家不存在' } as ApiResponse);
  }
  
  const inventory = player.inventory.map(inv => ({
    ...inv,
    item: ITEMS[inv.itemId]
  })).filter(inv => inv.item && inv.quantity > 0);
  
  res.json({ success: true, data: inventory } as ApiResponse);
});

// 求婚相关API
app.post('/api/proposals', (req, res) => {
  const { proposerId, targetId, tokenItemId } = req.body;
  const result = proposalService.createProposal(proposerId, targetId, tokenItemId);
  
  if (result.success && result.proposal) {
    io.emit('proposal:new', result.proposal);
  }
  
  res.json(result as ApiResponse);
});

app.get('/api/proposals/player/:playerId', (req, res) => {
  const proposals = proposalService.getPlayerProposals(req.params.playerId);
  const enriched = proposals.map(p => {
    const proposer = dataStore.getPlayer(p.proposerId);
    const target = dataStore.getPlayer(p.targetId);
    return {
      ...p,
      proposerName: proposer?.name,
      proposerAvatar: proposer?.avatar,
      targetName: target?.name,
      targetAvatar: target?.avatar
    };
  });
  res.json({ success: true, data: enriched } as ApiResponse);
});

app.get('/api/proposals/:id', (req, res) => {
  const proposal = proposalService.getProposal(req.params.id);
  if (!proposal) {
    return res.json({ success: false, error: '求婚不存在' } as ApiResponse);
  }
  res.json({ success: true, data: proposal } as ApiResponse);
});

app.post('/api/proposals/:id/respond', (req, res) => {
  const { accept, playerId } = req.body;
  const result = proposalService.respondToProposal(req.params.id, playerId, accept);
  
  if (result.success && result.proposal) {
    io.emit('proposal:updated', result.proposal);
  }
  
  res.json(result as ApiResponse);
});

// 婚礼相关API
app.get('/api/weddings/styles', (req, res) => {
  const styles = weddingService.getWeddingStyles();
  res.json({ success: true, data: styles } as ApiResponse);
});

app.get('/api/weddings/decorations', (req, res) => {
  const decorations = weddingService.getDecorations();
  res.json({ success: true, data: decorations } as ApiResponse);
});

app.post('/api/weddings/calculate', (req, res) => {
  const { style, decorations, isGuildWedding, guildId } = req.body;
  
  let guildLuxuryBonus = 0;
  if (isGuildWedding && guildId) {
    const guild = guildService.getGuild(guildId);
    if (guild) {
      guildLuxuryBonus = guild.weddingHall.luxuryBonus;
    }
  }
  
  const luxuryScore = weddingService.calculateLuxuryScore(style as WeddingStyle, decorations, guildLuxuryBonus);
  const totalCost = weddingService.calculateTotalCost(style as WeddingStyle, decorations);
  const guestGift = weddingService.calculateGuestGift(luxuryScore);
  
  res.json({
    success: true,
    data: { luxuryScore, totalCost, guestGift }
  } as ApiResponse);
});

app.post('/api/weddings', (req, res) => {
  const { player1Id, player2Id, style, decorations, isGuildWedding, guildId } = req.body;
  const result = weddingService.createWedding(player1Id, player2Id, style, decorations, isGuildWedding, guildId);
  
  if (result.success && result.wedding) {
    const marriage = marriageService.createMarriage(player1Id, player2Id, result.wedding.id, result.wedding.luxuryScore);
    
    io.emit('wedding:created', {
      wedding: result.wedding,
      marriage
    });
  }
  
  res.json(result as ApiResponse);
});

app.get('/api/weddings/active', (req, res) => {
  const weddings = weddingService.getActiveWeddings();
  const enriched = weddings.map(w => {
    const p1 = dataStore.getPlayer(w.player1Id);
    const p2 = dataStore.getPlayer(w.player2Id);
    return {
      ...w,
      player1Name: p1?.name,
      player1Avatar: p1?.avatar,
      player2Name: p2?.name,
      player2Avatar: p2?.avatar
    };
  });
  res.json({ success: true, data: enriched } as ApiResponse);
});

app.get('/api/weddings/:id', (req, res) => {
  const wedding = weddingService.getWedding(req.params.id);
  if (!wedding) {
    return res.json({ success: false, error: '婚礼不存在' } as ApiResponse);
  }
  
  const p1 = dataStore.getPlayer(wedding.player1Id);
  const p2 = dataStore.getPlayer(wedding.player2Id);
  
  res.json({
    success: true,
    data: {
      ...wedding,
      player1Name: p1?.name,
      player1Avatar: p1?.avatar,
      player2Name: p2?.name,
      player2Avatar: p2?.avatar
    }
  } as ApiResponse);
});

app.post('/api/weddings/:id/countdown', (req, res) => {
  const result = weddingService.startCountdown(req.params.id);
  
  if (result.success) {
    const wedding = weddingService.getWedding(req.params.id);
    if (wedding) {
      io.emit('wedding:countdown', wedding);
    }
  }
  
  res.json(result as ApiResponse);
});

app.post('/api/weddings/:id/start', (req, res) => {
  const result = weddingService.startWedding(req.params.id);
  
  if (result.success) {
    const wedding = weddingService.getWedding(req.params.id);
    if (wedding) {
      io.emit('wedding:started', wedding);
    }
  }
  
  res.json(result as ApiResponse);
});

app.post('/api/weddings/:id/complete', (req, res) => {
  const result = weddingService.completeWedding(req.params.id);
  
  if (result.success) {
    const wedding = weddingService.getWedding(req.params.id);
    if (wedding) {
      io.emit('wedding:completed', wedding);
    }
  }
  
  res.json(result as ApiResponse);
});

app.post('/api/weddings/:id/bless', (req, res) => {
  const { playerId, message, giftAmount } = req.body;
  const result = weddingService.addBlessing(req.params.id, playerId, message, giftAmount);
  
  if (result.success && result.blessing) {
    io.emit('wedding:blessing', {
      weddingId: req.params.id,
      blessing: result.blessing
    });
  }
  
  res.json(result as ApiResponse);
});

app.post('/api/weddings/:id/interact', (req, res) => {
  const { type } = req.body;
  const result = weddingService.interactWithWedding(req.params.id, type);
  
  if (result.success) {
    io.emit('wedding:interaction', {
      weddingId: req.params.id,
      type
    });
  }
  
  res.json(result as ApiResponse);
});

// 婚姻相关API
app.get('/api/marriages/player/:playerId', (req, res) => {
  const marriage = marriageService.getMarriageByPlayer(req.params.playerId);
  if (!marriage) {
    return res.json({ success: true, data: null } as ApiResponse);
  }
  
  const spouse = marriageService.getSpouse(req.params.playerId);
  const wedding = weddingService.getWedding(marriage.weddingId);
  const skills = marriageService.getCoupleSkills(marriage.id);
  const dungeons = marriageService.getAvailableDungeons(marriage.id);
  
  res.json({
    success: true,
    data: {
      ...marriage,
      spouse: spouse ? {
        id: spouse.id,
        name: spouse.name,
        avatar: spouse.avatar,
        level: spouse.level
      } : null,
      wedding: wedding ? {
        id: wedding.id,
        style: wedding.style,
        luxuryScore: wedding.luxuryScore
      } : null,
      skills,
      dungeons
    }
  } as ApiResponse);
});

app.post('/api/marriages/:id/daily-event', (req, res) => {
  const event = marriageService.generateDailyEvent(req.params.id);
  res.json({ success: true, data: event } as ApiResponse);
});

app.post('/api/marriages/:id/dungeons/:dungeonId/complete', (req, res) => {
  const marriage = marriageService.getMarriage(req.params.id);
  let guildBonus = 0;
  
  if (marriage) {
    const player = dataStore.getPlayer(marriage.player1Id);
    if (player?.guildId) {
      const guild = guildService.getGuild(player.guildId);
      if (guild) {
        guildBonus = guild.weddingHall.dungeonBonus;
      }
    }
  }
  
  const result = marriageService.completeDungeon(req.params.id, req.params.dungeonId, guildBonus);
  res.json(result as ApiResponse);
});

app.post('/api/marriages/:id/resolve-coldwar', (req, res) => {
  const result = marriageService.resolveColdWar(req.params.id);
  res.json(result as ApiResponse);
});

// 公会相关API
app.get('/api/guilds', (req, res) => {
  const guilds = guildService.getAllGuilds();
  const result = guilds.map(g => ({
    id: g.id,
    name: g.name,
    level: g.level,
    memberCount: g.members.length,
    weddingHallLevel: g.weddingHall.level,
    totalContribution: g.totalContribution,
    weddingCount: g.weddingCount
  }));
  res.json({ success: true, data: result } as ApiResponse);
});

app.get('/api/guilds/:id', (req, res) => {
  const guild = guildService.getGuild(req.params.id);
  if (!guild) {
    return res.json({ success: false, error: '公会不存在' } as ApiResponse);
  }
  
  const members = guildService.getGuildMembers(req.params.id);
  const leader = dataStore.getPlayer(guild.leaderId);
  
  res.json({
    success: true,
    data: {
      ...guild,
      leaderName: leader?.name,
      leaderAvatar: leader?.avatar,
      members: members.map(m => ({
        id: m.id,
        name: m.name,
        avatar: m.avatar,
        level: m.level,
        role: m.guildRole
      }))
    }
  } as ApiResponse);
});

app.post('/api/guilds', (req, res) => {
  const { name, leaderId } = req.body;
  const result = guildService.createGuild(name, leaderId);
  
  if (result.success && result.guild) {
    io.emit('guild:created', result.guild);
  }
  
  res.json(result as ApiResponse);
});

app.post('/api/guilds/:id/join', (req, res) => {
  const { playerId } = req.body;
  const result = guildService.joinGuild(req.params.id, playerId);
  res.json(result as ApiResponse);
});

app.post('/api/guilds/:id/leave', (req, res) => {
  const { playerId } = req.body;
  const result = guildService.leaveGuild(playerId);
  res.json(result as ApiResponse);
});

app.post('/api/guilds/:id/contribute', (req, res) => {
  const { playerId, amount } = req.body;
  const result = guildService.contributeToWeddingHall(req.params.id, playerId, amount);
  
  if (result.success) {
    io.emit('guild:updated', { guildId: req.params.id });
  }
  
  res.json(result as ApiResponse);
});

app.post('/api/guilds/:id/wedding-request', (req, res) => {
  const { playerId, partnerId } = req.body;
  const result = guildService.requestGuildWedding(req.params.id, playerId, partnerId);
  res.json(result as ApiResponse);
});

app.get('/api/guilds/:id/approvals', (req, res) => {
  const approvals = guildService.getPendingApprovals(req.params.id);
  const enriched = approvals.map(a => {
    const requester = dataStore.getPlayer(a.requesterId);
    const partner = dataStore.getPlayer(a.partnerId);
    return {
      ...a,
      requesterName: requester?.name,
      requesterAvatar: requester?.avatar,
      partnerName: partner?.name,
      partnerAvatar: partner?.avatar
    };
  });
  res.json({ success: true, data: enriched } as ApiResponse);
});

app.post('/api/guild-approvals/:id/respond', (req, res) => {
  const { approverId, approved } = req.body;
  const result = guildService.approveGuildWedding(req.params.id, approverId, approved);
  res.json(result as ApiResponse);
});

// 排行榜API
app.get('/api/rankings', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 10;
  const rankings = rankingService.getAllRankings(limit);
  res.json({ success: true, data: rankings } as ApiResponse);
});

app.get('/api/rankings/:type', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 10;
  const type = req.params.type as RankingType;
  const rankings = rankingService.getRankings(type, limit);
  res.json({ success: true, data: rankings } as ApiResponse);
});

// 报告API
app.get('/api/reports/latest', (req, res) => {
  const report = reportService.getLatestReport();
  res.json({ success: true, data: report } as ApiResponse);
});

app.get('/api/reports/radar-data', (req, res) => {
  const marriageId = req.query.marriageId as string | undefined;
  const data = reportService.generateRadarChartData(marriageId);
  res.json({ success: true, data } as ApiResponse);
});

app.get('/api/reports/trend-data', (req, res) => {
  const data = reportService.generateTrendChartData();
  res.json({ success: true, data } as ApiResponse);
});

// 公告API
app.get('/api/announcements', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 20;
  const announcements = dataStore.getRecentAnnouncements(limit);
  res.json({ success: true, data: announcements } as ApiResponse);
});

// Socket.IO 处理
io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);
  
  socket.on('wedding:subscribe', (weddingId: string) => {
    socket.join(`wedding:${weddingId}`);
  });
  
  socket.on('wedding:unsubscribe', (weddingId: string) => {
    socket.leave(`wedding:${weddingId}`);
  });
  
  socket.on('guild:subscribe', (guildId: string) => {
    socket.join(`guild:${guildId}`);
  });
  
  socket.on('guild:unsubscribe', (guildId: string) => {
    socket.leave(`guild:${guildId}`);
  });
  
  socket.on('disconnect', () => {
    console.log('用户断开:', socket.id);
  });
});

// 定时任务：模拟婚礼进度
setInterval(() => {
  const activeWeddings = dataStore.getActiveWeddings();
  const now = Date.now();
  
  activeWeddings.forEach(wedding => {
    if (wedding.status === WeddingStatus.COUNTDOWN && now >= wedding.weddingStartTime) {
      weddingService.startWedding(wedding.id);
      io.emit('wedding:started', wedding);
      
      setTimeout(() => {
        weddingService.completeWedding(wedding.id);
        io.emit('wedding:completed', wedding);
      }, 60 * 1000);
    }
    
    io.to(`wedding:${wedding.id}`).emit('wedding:update', wedding);
  });
}, 1000);

// 定时生成每日事件
setInterval(() => {
  const marriages = dataStore.getAllMarriages();
  marriages.forEach(marriage => {
    marriageService.generateDailyEvent(marriage.id);
  });
}, 60 * 60 * 1000);

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`魔法婚礼系统服务器运行在端口 ${PORT}`);
  console.log(`访问 http://localhost:${PORT} 查看前端界面`);
});
