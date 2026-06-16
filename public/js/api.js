const API = {
  baseUrl: '',
  
  async request(endpoint, options = {}) {
    const url = this.baseUrl + endpoint;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };
    
    try {
      const response = await fetch(url, config);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API请求失败:', error);
      return { success: false, error: error.message };
    }
  },
  
  // 玩家相关
  getPlayers() {
    return this.request('/api/players');
  },
  
  getPlayer(id) {
    return this.request(`/api/players/${id}`);
  },
  
  getPlayerIntimacy(id) {
    return this.request(`/api/players/${id}/intimacy`);
  },
  
  getPlayerInventory(id) {
    return this.request(`/api/players/${id}/inventory`);
  },
  
  // 物品相关
  getTokens() {
    return this.request('/api/items/tokens');
  },
  
  // 求婚相关
  createProposal(proposerId, targetId, tokenItemId) {
    return this.request('/api/proposals', {
      method: 'POST',
      body: JSON.stringify({ proposerId, targetId, tokenItemId })
    });
  },
  
  getPlayerProposals(playerId) {
    return this.request(`/api/proposals/player/${playerId}`);
  },
  
  getProposal(id) {
    return this.request(`/api/proposals/${id}`);
  },
  
  respondToProposal(id, playerId, accept) {
    return this.request(`/api/proposals/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ playerId, accept })
    });
  },
  
  // 婚礼相关
  getWeddingStyles() {
    return this.request('/api/weddings/styles');
  },
  
  getDecorations() {
    return this.request('/api/weddings/decorations');
  },
  
  calculateWedding(style, decorations, isGuildWedding = false, guildId = null) {
    return this.request('/api/weddings/calculate', {
      method: 'POST',
      body: JSON.stringify({ style, decorations, isGuildWedding, guildId })
    });
  },
  
  createWedding(player1Id, player2Id, style, decorations, isGuildWedding = false, guildId = null) {
    return this.request('/api/weddings', {
      method: 'POST',
      body: JSON.stringify({ player1Id, player2Id, style, decorations, isGuildWedding, guildId })
    });
  },
  
  getActiveWeddings() {
    return this.request('/api/weddings/active');
  },
  
  getWedding(id) {
    return this.request(`/api/weddings/${id}`);
  },
  
  startCountdown(weddingId) {
    return this.request(`/api/weddings/${weddingId}/countdown`, {
      method: 'POST'
    });
  },
  
  startWedding(weddingId) {
    return this.request(`/api/weddings/${weddingId}/start`, {
      method: 'POST'
    });
  },
  
  completeWedding(weddingId) {
    return this.request(`/api/weddings/${weddingId}/complete`, {
      method: 'POST'
    });
  },
  
  addBlessing(weddingId, playerId, message, giftAmount) {
    return this.request(`/api/weddings/${weddingId}/bless`, {
      method: 'POST',
      body: JSON.stringify({ playerId, message, giftAmount })
    });
  },
  
  interactWithWedding(weddingId, type) {
    return this.request(`/api/weddings/${weddingId}/interact`, {
      method: 'POST',
      body: JSON.stringify({ type })
    });
  },
  
  // 婚姻相关
  getMarriageByPlayer(playerId) {
    return this.request(`/api/marriages/player/${playerId}`);
  },
  
  generateDailyEvent(marriageId) {
    return this.request(`/api/marriages/${marriageId}/daily-event`, {
      method: 'POST'
    });
  },
  
  completeDungeon(marriageId, dungeonId) {
    return this.request(`/api/marriages/${marriageId}/dungeons/${dungeonId}/complete`, {
      method: 'POST'
    });
  },
  
  resolveColdWar(marriageId) {
    return this.request(`/api/marriages/${marriageId}/resolve-coldwar`, {
      method: 'POST'
    });
  },
  
  // 公会相关
  getGuilds() {
    return this.request('/api/guilds');
  },
  
  getGuild(id) {
    return this.request(`/api/guilds/${id}`);
  },
  
  createGuild(name, leaderId) {
    return this.request('/api/guilds', {
      method: 'POST',
      body: JSON.stringify({ name, leaderId })
    });
  },
  
  joinGuild(guildId, playerId) {
    return this.request(`/api/guilds/${guildId}/join`, {
      method: 'POST',
      body: JSON.stringify({ playerId })
    });
  },
  
  leaveGuild(guildId, playerId) {
    return this.request(`/api/guilds/${guildId}/leave`, {
      method: 'POST',
      body: JSON.stringify({ playerId })
    });
  },
  
  contributeToGuild(guildId, playerId, amount) {
    return this.request(`/api/guilds/${guildId}/contribute`, {
      method: 'POST',
      body: JSON.stringify({ playerId, amount })
    });
  },
  
  requestGuildWedding(guildId, playerId, partnerId) {
    return this.request(`/api/guilds/${guildId}/wedding-request`, {
      method: 'POST',
      body: JSON.stringify({ playerId, partnerId })
    });
  },
  
  getGuildApprovals(guildId) {
    return this.request(`/api/guilds/${guildId}/approvals`);
  },
  
  respondApproval(approvalId, approverId, approved) {
    return this.request(`/api/guild-approvals/${approvalId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ approverId, approved })
    });
  },
  
  // 排行榜相关
  getAllRankings(limit = 10) {
    return this.request(`/api/rankings?limit=${limit}`);
  },
  
  getRankings(type, limit = 10) {
    return this.request(`/api/rankings/${type}?limit=${limit}`);
  },
  
  // 报告相关
  getLatestReport() {
    return this.request('/api/reports/latest');
  },
  
  getRadarData(marriageId = null) {
    const url = marriageId 
      ? `/api/reports/radar-data?marriageId=${marriageId}`
      : '/api/reports/radar-data';
    return this.request(url);
  },
  
  getTrendData() {
    return this.request('/api/reports/trend-data');
  },
  
  // 公告相关
  getAnnouncements(limit = 20) {
    return this.request(`/api/announcements?limit=${limit}`);
  }
};
