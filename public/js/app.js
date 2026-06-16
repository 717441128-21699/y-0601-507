let currentPlayerId = null;
let socket = null;
let selectedStyle = null;
let selectedDecorations = [];
let selectedTokenId = null;
let currentRankingType = 'loveValue';
let charts = {};

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  setupTabs();
  setupRankingTabs();
  setupModal();
  loadPlayers();
  setupSocket();
  loadInitialData();
}

function setupSocket() {
  if (typeof io === 'undefined') {
    console.warn('Socket.IO 未加载，实时功能将不可用');
    return;
  }
  
  try {
    socket = io();
    
    socket.on('announcement:new', (announcement) => {
      showToast(announcement.title, 'info');
      updateAnnouncementBar(announcement);
    });
    
    socket.on('wedding:countdown', (wedding) => {
      showToast(`婚礼倒计时开始！`, 'info');
      loadActiveWeddings();
    });
    
    socket.on('wedding:started', (wedding) => {
      showToast(`婚礼开始啦！`, 'success');
      loadActiveWeddings();
    });
    
    socket.on('wedding:completed', (wedding) => {
      showToast(`恭喜！婚礼圆满完成！`, 'success');
      loadActiveWeddings();
      updateHomeStats();
    });
    
    socket.on('wedding:blessing', (data) => {
      if (data.weddingId) {
        updateWeddingBlessings(data.weddingId);
      }
    });
  } catch (e) {
    console.warn('Socket.IO 连接失败:', e);
  }
}

function setupTabs() {
  const navBtns = document.querySelectorAll('.nav-btn');
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      switchTab(tab);
    });
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.toggle('active', content.id === `tab-${tabName}`);
  });
  
  switch(tabName) {
    case 'home':
      loadHomeData();
      break;
    case 'proposal':
      loadProposalData();
      break;
    case 'wedding':
      loadWeddingData();
      break;
    case 'marriage':
      loadMarriageData();
      break;
    case 'guild':
      loadGuildData();
      break;
    case 'ranking':
      loadRankings();
      break;
    case 'report':
      loadReportData();
      break;
  }
}

function setupRankingTabs() {
  const rankingTabs = document.querySelectorAll('.ranking-tab');
  rankingTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      currentRankingType = tab.dataset.ranking;
      rankingTabs.forEach(t => t.classList.toggle('active', t === tab));
      loadRankings();
    });
  });
}

function setupModal() {
  const modal = document.getElementById('modal');
  const closeBtn = document.getElementById('modalClose');
  
  closeBtn.addEventListener('click', () => {
    modal.classList.remove('active');
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });
}

function showModal(content) {
  const modal = document.getElementById('modal');
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = content;
  modal.classList.add('active');
}

async function loadPlayers() {
  const result = await API.getPlayers();
  if (result.success && result.data) {
    const select = document.getElementById('playerSelect');
    select.innerHTML = '';
    
    result.data.forEach(player => {
      const option = document.createElement('option');
      option.value = player.id;
      option.textContent = `${player.avatar} ${player.name} (Lv.${player.level})`;
      select.appendChild(option);
    });
    
    if (result.data.length > 0) {
      currentPlayerId = result.data[0].id;
      select.value = currentPlayerId;
    }
    
    select.addEventListener('change', (e) => {
      currentPlayerId = e.target.value;
      refreshCurrentTab();
    });
  }
}

function refreshCurrentTab() {
  const activeTab = document.querySelector('.nav-btn.active');
  if (activeTab) {
    switchTab(activeTab.dataset.tab);
  }
}

async function loadInitialData() {
  loadHomeData();
}

async function loadHomeData() {
  updateHomeStats();
  loadActiveWeddings();
  loadAnnouncements();
}

async function updateHomeStats() {
  const playersResult = await API.getPlayers();
  const guildsResult = await API.getGuilds();
  const weddingsResult = await API.getActiveWeddings();
  const rankingsResult = await API.getRankings('love_value');
  
  if (playersResult.success) {
    document.getElementById('statPlayers').textContent = playersResult.data?.length || 0;
  }
  
  if (rankingsResult.success) {
    document.getElementById('statMarriages').textContent = rankingsResult.data?.length || 0;
  }
  
  if (weddingsResult.success) {
    document.getElementById('statWeddings').textContent = weddingsResult.data?.length || 0;
  }
  
  if (guildsResult.success) {
    document.getElementById('statGuilds').textContent = guildsResult.data?.length || 0;
  }
}

async function loadActiveWeddings() {
  const result = await API.getActiveWeddings();
  const container = document.getElementById('activeWeddings');
  
  if (!result.success || !result.data || result.data.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无正在进行的婚礼</p>';
    return;
  }
  
  container.innerHTML = result.data.map(wedding => `
    <div class="wedding-card-mini" onclick="viewWedding('${wedding.id}')">
      <div class="wedding-couple-mini">
        ${wedding.player1Avatar} ${wedding.player1Name} 
        <span style="color: #ff6b9d;">💒</span> 
        ${wedding.player2Avatar} ${wedding.player2Name}
      </div>
      <span class="wedding-status-badge ${wedding.status === 'countdown' ? 'status-countdown' : 'status-ongoing'}">
        ${wedding.status === 'countdown' ? '倒计时中' : '进行中'}
      </span>
    </div>
  `).join('');
}

async function loadAnnouncements() {
  const result = await API.getAnnouncements(10);
  const container = document.getElementById('announcementList');
  
  if (!result.success || !result.data || result.data.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无公告</p>';
    return;
  }
  
  container.innerHTML = result.data.map(ann => `
    <div class="announcement-item">
      <div class="announcement-title">${ann.title}</div>
      <div class="announcement-text">${ann.content}</div>
      <div class="announcement-time">${formatTime(ann.timestamp)}</div>
    </div>
  `).join('');
  
  if (result.data.length > 0) {
    updateAnnouncementBar(result.data[0]);
  }
}

function updateAnnouncementBar(announcement) {
  const bar = document.getElementById('announcementContent');
  if (bar) {
    bar.textContent = `${announcement.title}: ${announcement.content}`;
  }
}

async function loadProposalData() {
  loadProposalTargets();
  loadTokens();
  loadPendingProposals();
}

async function loadProposalTargets() {
  const result = await API.getPlayers();
  const select = document.getElementById('proposalTarget');
  
  if (!result.success || !result.data) return;
  
  const availablePlayers = result.data.filter(p => p.id !== currentPlayerId && !p.spouseId);
  
  select.innerHTML = '<option value="">请选择求婚对象</option>' + 
    availablePlayers.map(p => 
      `<option value="${p.id}">${p.avatar} ${p.name} (Lv.${p.level})</option>`
    ).join('');
  
  select.addEventListener('change', async (e) => {
    const targetId = e.target.value;
    if (targetId) {
      const intimacyResult = await API.getPlayerIntimacy(currentPlayerId);
      if (intimacyResult.success && intimacyResult.data) {
        const intimacyData = intimacyResult.data.find(i => i.playerId === targetId);
        const value = intimacyData?.value || 0;
        
        document.getElementById('intimacyFill').style.width = `${value}%`;
        document.getElementById('intimacyValue').textContent = value;
      }
    } else {
      document.getElementById('intimacyFill').style.width = '0%';
      document.getElementById('intimacyValue').textContent = '0';
    }
    updateSuccessRate();
  });
}

async function loadTokens() {
  const result = await API.getPlayerInventory(currentPlayerId);
  const container = document.getElementById('tokenGrid');
  
  if (!result.success || !result.data) {
    container.innerHTML = '<p class="empty-text">暂无定情信物</p>';
    return;
  }
  
  const tokens = result.data.filter(inv => inv.item);
  
  container.innerHTML = tokens.map(inv => `
    <div class="token-item ${selectedTokenId === inv.itemId ? 'selected' : ''} ${inv.quantity <= 0 ? 'disabled' : ''}"
         onclick="selectToken('${inv.itemId}')" data-token-id="${inv.itemId}">
      <div class="token-icon">${inv.item.icon}</div>
      <div class="token-name">${inv.item.name}</div>
      <div class="token-quality quality-${inv.item.quality}">${getQualityText(inv.item.quality)}</div>
      <div class="token-count">数量: ${inv.quantity}</div>
    </div>
  `).join('');
}

function selectToken(tokenId) {
  selectedTokenId = tokenId;
  document.querySelectorAll('.token-item').forEach(item => {
    item.classList.toggle('selected', item.dataset.tokenId === tokenId);
  });
  updateSuccessRate();
}

function updateSuccessRate() {
  const targetSelect = document.getElementById('proposalTarget');
  const targetId = targetSelect.value;
  
  if (!targetId || !selectedTokenId) {
    document.getElementById('successRate').textContent = '0%';
    return;
  }
  
  const intimacy = parseInt(document.getElementById('intimacyValue').textContent) || 0;
  
  const intimacyBonus = Math.min(intimacy / 100 * 50, 50);
  
  const qualityPowerMap = {
    common: 10,
    uncommon: 25,
    rare: 50,
    epic: 100,
    legendary: 200
  };
  
  const selectedItem = document.querySelector(`.token-item.selected`);
  let qualityPower = 10;
  if (selectedItem) {
    const qualityClass = selectedItem.querySelector('.token-quality').className;
    const quality = qualityClass.replace('token-quality quality-', '');
    qualityPower = qualityPowerMap[quality] || 10;
  }
  
  const qualityBonus = Math.min(qualityPower / 2, 40);
  const baseRate = Math.min(20 + intimacyBonus + qualityBonus, 95);
  
  document.getElementById('successRate').textContent = `${Math.floor(baseRate)}%`;
}

async function loadPendingProposals() {
  const result = await API.getPlayerProposals(currentPlayerId);
  const container = document.getElementById('proposalList');
  
  if (!result.success || !result.data || result.data.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无待处理的求婚</p>';
    return;
  }
  
  container.innerHTML = result.data.map(proposal => `
    <div class="proposal-card">
      <div class="proposal-header">
        <div class="proposal-avatar">${proposal.proposerId === currentPlayerId ? proposal.proposerAvatar : proposal.targetAvatar}</div>
        <div class="proposal-info">
          <h4>${proposal.proposerId === currentPlayerId ? '向 ' + proposal.targetName + ' 求婚' : proposal.proposerName + ' 向你求婚'}</h4>
          <p>定情信物: ${proposal.tokenItemName}</p>
        </div>
      </div>
      <div class="proposal-details">
        <div class="proposal-detail-item">
          <div class="proposal-detail-label">亲密度</div>
          <div class="proposal-detail-value">${proposal.intimacy}</div>
        </div>
        <div class="proposal-detail-item">
          <div class="proposal-detail-label">基础成功率</div>
          <div class="proposal-detail-value">${proposal.baseSuccessRate}%</div>
        </div>
        <div class="proposal-detail-item">
          <div class="proposal-detail-label">最终成功率</div>
          <div class="proposal-detail-value">${proposal.finalSuccessRate}%</div>
        </div>
      </div>
      ${proposal.eventType !== 'none' ? `
        <div class="proposal-event ${proposal.eventType === 'heavenly_blessing' ? 'event-blessing' : 'event-calamity'}">
          ${proposal.eventDescription}
        </div>
      ` : ''}
      ${proposal.targetId === currentPlayerId ? `
        <div class="proposal-actions">
          <button class="btn btn-success" onclick="respondProposal('${proposal.id}', true)">接受</button>
          <button class="btn btn-danger" onclick="respondProposal('${proposal.id}', false)">拒绝</button>
        </div>
      ` : `<p style="text-align: center; color: #888; font-size: 13px;">等待对方回应...</p>`}
    </div>
  `).join('');
}

async function respondProposal(proposalId, accept) {
  const result = await API.respondToProposal(proposalId, currentPlayerId, accept);
  
  if (result.success) {
    showToast(accept ? '已接受求婚！' : '已拒绝求婚', accept ? 'success' : 'info');
    loadPendingProposals();
    
    if (accept && result.proposal?.status === 'accepted') {
      showToast('求婚成功！快去筹备婚礼吧！', 'success');
    } else if (!accept) {
      
    }
  } else {
    showToast(result.message || '操作失败', 'error');
  }
}

document.addEventListener('click', (e) => {
  if (e.target.id === 'proposeBtn') {
    handlePropose();
  }
});

async function handlePropose() {
  const targetSelect = document.getElementById('proposalTarget');
  const targetId = targetSelect.value;
  
  if (!targetId) {
    showToast('请选择求婚对象', 'warning');
    return;
  }
  
  if (!selectedTokenId) {
    showToast('请选择定情信物', 'warning');
    return;
  }
  
  const result = await API.createProposal(currentPlayerId, targetId, selectedTokenId);
  
  if (result.success) {
    showToast('求婚已发送！', 'success');
    loadTokens();
    loadPendingProposals();
    
    if (result.proposal?.eventType !== 'none') {
      setTimeout(() => {
        showModal(`
          <h2 style="text-align: center; margin-bottom: 20px;">${result.proposal.eventType === 'heavenly_blessing' ? '🌟 天降祥瑞！' : '⚡ 情劫降临！'}</h2>
          <p style="text-align: center; font-size: 16px; line-height: 1.8;">${result.proposal.eventDescription}</p>
          <p style="text-align: center; margin-top: 20px; color: #ffd700;">
            成功率从 ${result.proposal.baseSuccessRate}% 变为 ${result.proposal.finalSuccessRate}%
          </p>
        `);
      }, 500);
    }
  } else {
    showToast(result.message || '求婚失败', 'error');
  }
}

async function loadWeddingData() {
  loadWeddingStyles();
  loadDecorations();
  loadMyWedding();
}

async function loadWeddingStyles() {
  const result = await API.getWeddingStyles();
  const container = document.getElementById('styleGrid');
  
  if (!result.success || !result.data) return;
  
  container.innerHTML = result.data.map(style => `
    <div class="style-item ${selectedStyle === style.id ? 'selected' : ''}" 
         onclick="selectStyle('${style.id}')" data-style-id="${style.id}">
      <div class="style-icon">${style.icon}</div>
      <div class="style-name">${style.name}</div>
      <div class="style-price">${style.basePrice} 金币</div>
    </div>
  `).join('');
}

function selectStyle(styleId) {
  selectedStyle = styleId;
  document.querySelectorAll('.style-item').forEach(item => {
    item.classList.toggle('selected', item.dataset.styleId === styleId);
  });
  updateWeddingSummary();
}

async function loadDecorations() {
  const result = await API.getDecorations();
  const container = document.getElementById('decorationGrid');
  
  if (!result.success || !result.data) return;
  
  container.innerHTML = result.data.map(dec => `
    <div class="decoration-item ${selectedDecorations.includes(dec.id) ? 'selected' : ''}"
         onclick="toggleDecoration('${dec.id}')" data-dec-id="${dec.id}">
      <div class="decoration-icon">${dec.icon}</div>
      <div class="decoration-info">
        <div class="decoration-name">${dec.name}</div>
        <div class="decoration-bonus">豪华度 +${dec.luxuryBonus}</div>
      </div>
      <div class="decoration-price">${dec.price}金</div>
    </div>
  `).join('');
}

function toggleDecoration(decId) {
  const index = selectedDecorations.indexOf(decId);
  if (index === -1) {
    selectedDecorations.push(decId);
  } else {
    selectedDecorations.splice(index, 1);
  }
  
  document.querySelectorAll('.decoration-item').forEach(item => {
    item.classList.toggle('selected', selectedDecorations.includes(item.dataset.decId));
  });
  
  updateWeddingSummary();
}

async function updateWeddingSummary() {
  if (!selectedStyle) {
    document.getElementById('luxuryScore').textContent = '0';
    document.getElementById('guestGift').textContent = '0 金币';
    document.getElementById('totalCost').textContent = '0 金币';
    return;
  }
  
  const player = await API.getPlayer(currentPlayerId);
  let guildId = null;
  let isGuildWedding = false;
  
  if (player.success && player.data?.guildId) {
    guildId = player.data.guildId;
    isGuildWedding = true;
  }
  
  const result = await API.calculateWedding(selectedStyle, selectedDecorations, isGuildWedding, guildId);
  
  if (result.success && result.data) {
    document.getElementById('luxuryScore').textContent = result.data.luxuryScore;
    document.getElementById('guestGift').textContent = `${result.data.guestGift} 金币`;
    document.getElementById('totalCost').textContent = `${result.data.totalCost} 金币`;
  }
}

document.addEventListener('click', (e) => {
  if (e.target.id === 'planWeddingBtn') {
    handlePlanWedding();
  }
});

async function handlePlanWedding() {
  if (!selectedStyle) {
    showToast('请选择婚礼风格', 'warning');
    return;
  }
  
  const player = await API.getPlayer(currentPlayerId);
  if (!player.success || !player.data) {
    showToast('获取玩家信息失败', 'error');
    return;
  }
  
  if (!player.data.spouseId) {
    showToast('你还没有结婚对象，先去求婚吧！', 'warning');
    return;
  }
  
  const result = await API.createWedding(
    currentPlayerId,
    player.data.spouseId,
    selectedStyle,
    selectedDecorations,
    !!player.data.guildId,
    player.data.guildId
  );
  
  if (result.success) {
    showToast('婚礼筹备完成！', 'success');
    
    const countdownResult = await API.startCountdown(result.wedding.id);
    if (countdownResult.success) {
      showToast('婚礼倒计时开始！', 'info');
    }
    
    loadMyWedding();
  } else {
    showToast(result.message || '筹备失败', 'error');
  }
}

async function loadMyWedding() {
  const result = await API.getActiveWeddings();
  const container = document.getElementById('weddingHall');
  
  if (!result.success || !result.data || result.data.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无正在进行的婚礼，去求婚并开始筹备吧！</p>';
    return;
  }
  
  const myWedding = result.data.find(w => w.player1Id === currentPlayerId || w.player2Id === currentPlayerId);
  const wedding = myWedding || result.data[0];
  
  renderWeddingHall(wedding);
}

function renderWeddingHall(wedding) {
  const container = document.getElementById('weddingHall');
  
  const now = Date.now();
  let timeDisplay = '';
  let isCountdown = wedding.status === 'countdown';
  let isOngoing = wedding.status === 'ongoing';
  
  if (isCountdown) {
    const remaining = Math.max(0, wedding.weddingStartTime - now);
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  } else if (isOngoing) {
    timeDisplay = '进行中 🎉';
  } else {
    timeDisplay = '已完成';
  }
  
  const styleInfo = {
    magical_forest: { name: '梦幻森林', icon: '🌲' },
    crystal_palace: { name: '水晶宫殿', icon: '🏰' },
    fire_festival: { name: '烈焰盛典', icon: '🔥' },
    ocean_depths: { name: '深海之恋', icon: '🌊' },
    starry_sky: { name: '星空之约', icon: '🌌' },
    ancient_temple: { name: '远古神殿', icon: '⛩️' }
  };
  
  const style = styleInfo[wedding.style] || { name: wedding.style, icon: '💒' };
  
  container.innerHTML = `
    <div class="wedding-detail" data-wedding-id="${wedding.id}">
      <div class="wedding-title">${style.icon} ${style.name}风格婚礼</div>
      
      <div class="wedding-couple">
        <div class="wedding-couple-player">
          <div class="wedding-couple-avatar">${wedding.player1Avatar}</div>
          <div class="wedding-couple-name">${wedding.player1Name}</div>
        </div>
        <div class="wedding-heart">💖</div>
        <div class="wedding-couple-player">
          <div class="wedding-couple-avatar">${wedding.player2Avatar}</div>
          <div class="wedding-couple-name">${wedding.player2Name}</div>
        </div>
      </div>
      
      <div class="wedding-countdown">${timeDisplay}</div>
      
      <div class="wedding-stats">
        <div class="wedding-stat">
          <div class="wedding-stat-value">${wedding.luxuryScore}</div>
          <div class="wedding-stat-label">豪华度</div>
        </div>
        <div class="wedding-stat">
          <div class="wedding-stat-value">${wedding.blessingPoints}</div>
          <div class="wedding-stat-label">祝福积分</div>
        </div>
        <div class="wedding-stat">
          <div class="wedding-stat-value">${wedding.totalGift}</div>
          <div class="wedding-stat-label">礼金总额</div>
        </div>
        <div class="wedding-stat">
          <div class="wedding-stat-value">${wedding.blessings?.length || 0}</div>
          <div class="wedding-stat-label">祝福人数</div>
        </div>
      </div>
      
      ${(wedding.player1Id === currentPlayerId || wedding.player2Id === currentPlayerId) && isCountdown ? `
        <div class="wedding-actions">
          <button class="btn btn-primary" onclick="startWeddingNow('${wedding.id}')">立即开始婚礼</button>
        </div>
      ` : ''}
      
      <div class="wedding-blessings">
        <h4>💝 送上祝福</h4>
        <div class="blessing-input">
          <input type="text" id="blessingMessage" placeholder="写下你的祝福...">
          <select id="blessingAmount">
            <option value="10">10金</option>
            <option value="50">50金</option>
            <option value="100">100金</option>
            <option value="500">500金</option>
            <option value="1000">1000金</option>
          </select>
          <button class="btn btn-primary" onclick="sendBlessing('${wedding.id}')">发送</button>
        </div>
        
        <div class="blessings-list" id="blessingsList">
          ${(wedding.blessings || []).slice(-10).map(b => `
            <div class="blessing-item">
              <div class="blessing-player">${b.playerName}</div>
              <div class="blessing-message">${b.message}</div>
              <div class="blessing-gift">礼金: ${b.giftAmount} 金币</div>
            </div>
          `).join('') || '<p class="empty-text">暂无祝福，快来送上第一个祝福吧！</p>'}
        </div>
      </div>
    </div>
  `;
  
  if (isCountdown) {
    startWeddingCountdown(wedding.id, wedding.weddingStartTime);
  }
}

let countdownInterval = null;

function startWeddingCountdown(weddingId, endTime) {
  if (countdownInterval) clearInterval(countdownInterval);
  
  countdownInterval = setInterval(() => {
    const now = Date.now();
    const remaining = Math.max(0, endTime - now);
    
    const countdownEl = document.querySelector('.wedding-countdown');
    if (countdownEl && remaining > 0) {
      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      countdownEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    } else if (remaining <= 0) {
      clearInterval(countdownInterval);
      loadMyWedding();
    }
  }, 1000);
}

async function sendBlessing(weddingId) {
  const message = document.getElementById('blessingMessage').value;
  const amount = parseInt(document.getElementById('blessingAmount').value);
  
  if (!message.trim()) {
    showToast('请输入祝福语', 'warning');
    return;
  }
  
  const result = await API.addBlessing(weddingId, currentPlayerId, message, amount);
  
  if (result.success) {
    showToast('祝福已送达！', 'success');
    document.getElementById('blessingMessage').value = '';
    loadMyWedding();
  } else {
    showToast(result.message || '发送失败', 'error');
  }
}

async function startWeddingNow(weddingId) {
  const result = await API.startWedding(weddingId);
  if (result.success) {
    showToast('婚礼开始！', 'success');
    loadMyWedding();
  } else {
    showToast(result.message || '操作失败', 'error');
  }
}

function viewWedding(weddingId) {
  switchTab('wedding');
  API.getWedding(weddingId).then(result => {
    if (result.success && result.data) {
      renderWeddingHall(result.data);
    }
  });
}

async function updateWeddingBlessings(weddingId) {
  const weddingDetail = document.querySelector('.wedding-detail');
  if (weddingDetail && weddingDetail.dataset.weddingId === weddingId) {
    const result = await API.getWedding(weddingId);
    if (result.success && result.data) {
      renderWeddingHall(result.data);
    }
  }
}

async function loadMarriageData() {
  const result = await API.getMarriageByPlayer(currentPlayerId);
  const container = document.getElementById('marriageContent');
  
  if (!result.success || !result.data) {
    container.innerHTML = '<p class="empty-text">你还没有结婚，快去寻找你的另一半吧！</p>';
    return;
  }
  
  const marriage = result.data;
  
  container.innerHTML = `
    <div class="marriage-info">
      <div class="marriage-couple">
        <div class="marriage-player">
          <div class="marriage-player-avatar">${marriage.spouse?.avatar || '👤'}</div>
          <div class="marriage-player-name">${marriage.spouse?.name || '???'}</div>
          <div class="marriage-player-level">Lv.${marriage.spouse?.level || 1}</div>
        </div>
        <div class="marriage-heart">💕</div>
        <div class="marriage-player">
          <div class="marriage-player-avatar">👤</div>
          <div class="marriage-player-name">你</div>
          <div class="marriage-player-level">Lv.???</div>
        </div>
      </div>
      
      <div class="love-value-section">
        <h3>💗 恩爱值</h3>
        <div class="love-value-bar">
          <div class="love-value-fill" style="width: ${(marriage.loveValue / marriage.maxLoveValue * 100)}%"></div>
        </div>
        <div class="love-value-text">
          <strong>${marriage.loveValue}</strong> / ${marriage.maxLoveValue}
          &nbsp;&nbsp;|&nbsp;&nbsp;
          结婚 ${marriage.marriageDays} 天
        </div>
      </div>
      
      <div class="daily-event-section">
        <h3>📅 今日事件</h3>
        ${marriage.dailyEvent ? `
          <div class="daily-event ${marriage.dailyEvent.type === 'sweet' ? 'sweet' : marriage.dailyEvent.type === 'cold_war' ? 'coldwar' : ''}">
            <div class="daily-event-icon">
              ${marriage.dailyEvent.type === 'sweet' ? '💕' : marriage.dailyEvent.type === 'cold_war' ? '💔' : '☀️'}
            </div>
            <div class="daily-event-info">
              <div class="daily-event-title">${marriage.dailyEvent.title}</div>
              <div class="daily-event-desc">${marriage.dailyEvent.description}</div>
            </div>
            <div class="daily-event-effect">
              ${marriage.dailyEvent.effect > 0 ? '+' : ''}${marriage.dailyEvent.effect} 恩爱值
            </div>
          </div>
          ${marriage.dailyEvent.type === 'cold_war' ? `
            <button class="btn btn-success btn-small" style="margin-top: 10px;" onclick="handleResolveColdWar('${marriage.id}')">
              💝 化解冷战
            </button>
          ` : ''}
        ` : `
          <button class="btn btn-primary" onclick="generateDailyEvent('${marriage.id}')">抽取今日事件</button>
        `}
      </div>
    </div>
    
    <div class="marriage-sections">
      <div class="marriage-section">
        <h3>⚔️ 双人技能</h3>
        <div class="skills-list">
          ${renderSkills(marriage.skills || [])}
        </div>
      </div>
      
      <div class="marriage-section">
        <h3>🏰 专属副本</h3>
        <div class="dungeons-list">
          ${renderDungeons(marriage.dungeons || [], marriage.loveValue)}
        </div>
      </div>
    </div>
  `;
}

function renderSkills(skills) {
  const allSkills = [
    { id: 'heart_link', name: '心心相印', icon: '💗', desc: '互相传送生命值', requiredLove: 0 },
    { id: 'love_shield', name: '爱情护盾', icon: '🛡️', desc: '提供防护护盾', requiredLove: 0 },
    { id: 'twin_blades', name: '比翼双刃', icon: '⚔️', desc: '合力斩击敌人', requiredLove: 500 },
    { id: 'love_burst', name: '爱情爆发', icon: '💥', desc: '提升双方属性', requiredLove: 1000 },
    { id: 'eternity_blessing', name: '永恒祝福', icon: '🌟', desc: '复活倒下的伴侣', requiredLove: 2000 }
  ];
  
  return allSkills.map(skill => {
    const unlocked = skills.some(s => s.id === skill.id);
    return `
      <div class="skill-item ${unlocked ? '' : 'locked'}">
        <div class="skill-icon">${skill.icon}</div>
        <div class="skill-info">
          <div class="skill-name">${skill.name}</div>
          <div class="skill-desc">${skill.desc}</div>
          <div class="skill-desc" style="color: ${unlocked ? '#4ade80' : '#f87171'};">
            ${unlocked ? '✓ 已解锁' : `🔒 需要 ${skill.requiredLove} 恩爱值`}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderDungeons(dungeons, loveValue) {
  return dungeons.map(dungeon => `
    <div class="dungeon-item ${dungeon.unlocked ? '' : 'locked'}">
      <div class="dungeon-header">
        <span class="dungeon-name">${dungeon.name}</span>
        <span class="dungeon-difficulty">难度 ${dungeon.difficulty}</span>
      </div>
      <div class="dungeon-desc">${dungeon.description}</div>
      <div class="dungeon-rewards">
        奖励: ${dungeon.rewards?.map(r => {
          const icons = { gold: '💰', love: '💕', exp: '⭐', item: '🎁' };
          return `${icons[r.type] || ''}${r.amount}`;
        }).join(' ')}
      </div>
      <div class="dungeon-requirement">
        需要恩爱值: ${dungeon.requiredLoveValue}
      </div>
      ${dungeon.unlocked ? `
        <button class="btn btn-primary btn-small" onclick="challengeDungeon('${dungeon.id}')">挑战副本</button>
      ` : ''}
    </div>
  `).join('');
}

async function generateDailyEvent(marriageId) {
  const result = await API.generateDailyEvent(marriageId);
  
  if (result.success) {
    showToast('事件已生成！', 'success');
    loadMarriageData();
  } else {
    showToast(result.message || '操作失败', 'error');
  }
}

async function handleResolveColdWar(marriageId) {
  const result = await API.resolveColdWar(marriageId);
  
  if (result.success) {
    showToast('冷战已化解！', 'success');
    loadMarriageData();
  } else {
    showToast(result.message || '操作失败', 'error');
  }
}

async function challengeDungeon(dungeonId) {
  const marriageResult = await API.getMarriageByPlayer(currentPlayerId);
  if (!marriageResult.success || !marriageResult.data) {
    showToast('获取婚姻信息失败', 'error');
    return;
  }
  
  const result = await API.completeDungeon(marriageResult.data.id, dungeonId);
  
  if (result.success) {
    let rewardText = '挑战成功！获得奖励：\n';
    if (result.rewards) {
      if (result.rewards.gold) rewardText += `💰 ${result.rewards.gold} 金币\n`;
      if (result.rewards.love) rewardText += `💕 ${result.rewards.love} 恩爱值\n`;
      if (result.rewards.exp) rewardText += `⭐ ${result.rewards.exp} 经验\n`;
    }
    
    showModal(`
      <h2 style="text-align: center; margin-bottom: 20px; color: #4ade80;">🎉 挑战成功！</h2>
      <pre style="text-align: center; font-size: 16px; line-height: 2; white-space: pre-wrap;">${rewardText}</pre>
    `);
    
    loadMarriageData();
  } else {
    showToast(result.message || '挑战失败', 'error');
  }
}

async function loadGuildData() {
  const playerResult = await API.getPlayer(currentPlayerId);
  
  if (playerResult.success && playerResult.data?.guildId) {
    loadMyGuild(playerResult.data.guildId);
  } else {
    loadGuildList();
  }
}

async function loadMyGuild(guildId) {
  const result = await API.getGuild(guildId);
  const container = document.getElementById('guildContent');
  
  if (!result.success || !result.data) {
    loadGuildList();
    return;
  }
  
  const guild = result.data;
  
  container.innerHTML = `
    <div class="my-guild-section">
      <div class="my-guild-header">
        <div class="my-guild-name">🏰 ${guild.name}</div>
        <div class="my-guild-role">${getRoleText(guild.leaderId === currentPlayerId ? 'leader' : playerResult.data.guildRole)}</div>
      </div>
      
      <div class="guild-stats">
        <div class="guild-stat">
          <div class="guild-stat-value">${guild.level}</div>
          <div class="guild-stat-label">公会等级</div>
        </div>
        <div class="guild-stat">
          <div class="guild-stat-value">${guild.memberCount || guild.members?.length || 0}</div>
          <div class="guild-stat-label">成员数量</div>
        </div>
        <div class="guild-stat">
          <div class="guild-stat-value">${guild.weddingCount || 0}</div>
          <div class="guild-stat-label">举办婚礼</div>
        </div>
        <div class="guild-stat">
          <div class="guild-stat-value">${guild.totalContribution || 0}</div>
          <div class="guild-stat-label">总贡献</div>
        </div>
      </div>
      
      <div class="wedding-hall-section-guild">
        <h4>💒 联合婚庆堂 Lv.${guild.weddingHall?.level || 1}</h4>
        <p style="font-size: 13px; color: #888; margin-bottom: 10px;">
          豪华度加成: +${guild.weddingHall?.luxuryBonus || 0}% | 
          副本收益加成: +${guild.weddingHall?.dungeonBonus || 0}%
        </p>
        <div class="hall-upgrade-bar">
          <span>升级进度</span>
          <div class="intimacy-bar">
            <div class="intimacy-fill" style="width: ${((guild.weddingHall?.upgradeProgress || 0) / (guild.weddingHall?.upgradeRequired || 1)) * 100}%"></div>
          </div>
          <span>${guild.weddingHall?.upgradeProgress || 0} / ${guild.weddingHall?.upgradeRequired || 0}</span>
        </div>
        <div class="contribute-section">
          <input type="number" id="contributeAmount" placeholder="贡献金币数量" value="100" min="100">
          <button class="btn btn-primary" onclick="handleContribute('${guild.id}')">贡献</button>
        </div>
      </div>
      
      <div class="guild-members-section">
        <h4>👥 公会成员</h4>
        <div class="members-list">
          ${(guild.members || []).map(member => `
            <div class="member-item">
              <div class="member-avatar">${member.avatar || '👤'}</div>
              <div class="member-info">
                <div class="member-name">${member.name || '???'}</div>
                <div class="member-role">${getRoleText(member.role || 'member')}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <button class="btn btn-secondary" style="margin-top: 20px; width: 100%;" onclick="handleLeaveGuild('${guild.id}')">
        退出公会
      </button>
    </div>
    
    <div class="guild-list-section">
      <h3>🏰 其他公会</h3>
      <div class="guild-list" id="otherGuildsList">加载中...</div>
    </div>
  `;
  
  loadOtherGuilds(guildId);
}

async function loadOtherGuilds(excludeGuildId) {
  const result = await API.getGuilds();
  const container = document.getElementById('otherGuildsList');
  
  if (!result.success || !result.data) {
    container.innerHTML = '<p class="empty-text">暂无其他公会</p>';
    return;
  }
  
  const otherGuilds = result.data.filter(g => g.id !== excludeGuildId);
  
  if (otherGuilds.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无其他公会</p>';
    return;
  }
  
  container.innerHTML = otherGuilds.map(guild => `
    <div class="guild-card">
      <div class="guild-name">${guild.name}</div>
      <div class="guild-info">
        <span class="guild-info-item">等级: <span>${guild.level}</span></span>
        <span class="guild-info-item">成员: <span>${guild.memberCount}</span></span>
      </div>
      <div class="guild-hall-info">
        婚庆堂 Lv.${guild.weddingHallLevel} | 婚礼: ${guild.weddingCount}场
      </div>
    </div>
  `).join('');
}

async function loadGuildList() {
  const result = await API.getGuilds();
  const container = document.getElementById('guildContent');
  
  if (!result.success || !result.data) {
    container.innerHTML = '<p class="empty-text">加载失败</p>';
    return;
  }
  
  container.innerHTML = `
    <div class="guild-list-section">
      <h3>🏰 公会列表</h3>
      <div class="guild-list">
        ${result.data.map(guild => `
          <div class="guild-card">
            <div class="guild-name">${guild.name}</div>
            <div class="guild-info">
              <span class="guild-info-item">等级: <span>${guild.level}</span></span>
              <span class="guild-info-item">成员: <span>${guild.memberCount}</span></span>
            </div>
            <div class="guild-hall-info">
              婚庆堂 Lv.${guild.weddingHallLevel} | 婚礼: ${guild.weddingCount}场
            </div>
            <button class="btn btn-primary btn-small" style="margin-top: 10px; width: 100%;" 
                    onclick="handleJoinGuild('${guild.id}')">
              加入公会
            </button>
          </div>
        `).join('')}
      </div>
    </div>
    
    <div style="margin-top: 30px; text-align: center;">
      <h3>创建新公会</h3>
      <input type="text" id="newGuildName" placeholder="输入公会名称" style="padding: 10px; width: 300px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.1); color: #fff; margin: 10px 0;">
      <br>
      <button class="btn btn-primary" onclick="handleCreateGuild()">创建公会 (10000金币)</button>
    </div>
  `;
}

async function handleJoinGuild(guildId) {
  const result = await API.joinGuild(guildId, currentPlayerId);
  
  if (result.success) {
    showToast('加入公会成功！', 'success');
    loadGuildData();
  } else {
    showToast(result.message || '加入失败', 'error');
  }
}

async function handleLeaveGuild(guildId) {
  if (!confirm('确定要退出公会吗？')) return;
  
  const result = await API.leaveGuild(guildId, currentPlayerId);
  
  if (result.success) {
    showToast('已退出公会', 'info');
    loadGuildData();
  } else {
    showToast(result.message || '操作失败', 'error');
  }
}

async function handleCreateGuild() {
  const name = document.getElementById('newGuildName').value.trim();
  
  if (!name) {
    showToast('请输入公会名称', 'warning');
    return;
  }
  
  const result = await API.createGuild(name, currentPlayerId);
  
  if (result.success) {
    showToast('公会创建成功！', 'success');
    loadGuildData();
  } else {
    showToast(result.message || '创建失败', 'error');
  }
}

async function handleContribute(guildId) {
  const amount = parseInt(document.getElementById('contributeAmount').value);
  
  if (!amount || amount < 100) {
    showToast('贡献金额最少100金币', 'warning');
    return;
  }
  
  const result = await API.contributeToGuild(guildId, currentPlayerId, amount);
  
  if (result.success) {
    showToast('贡献成功！', 'success');
    loadGuildData();
  } else {
    showToast(result.message || '贡献失败', 'error');
  }
}

async function loadRankings() {
  const typeMap = {
    'loveValue': 'love_value',
    'weddingCount': 'wedding_count',
    'guildContribution': 'guild_contribution'
  };
  
  const apiType = typeMap[currentRankingType];
  const result = await API.getRankings(apiType, 20);
  const container = document.getElementById('rankingList');
  
  if (!result.success || !result.data || result.data.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无排行数据</p>';
    return;
  }
  
  container.innerHTML = result.data.map((entry, index) => {
    const rankClass = index < 3 ? `rank-${index + 1}` : 'rank-other';
    let avatar = '👤';
    let subText = '';
    
    if (currentRankingType === 'loveValue') {
      avatar = '💕';
      subText = `结婚 ${entry.extra?.marriageDays || 0} 天`;
    } else if (currentRankingType === 'weddingCount') {
      avatar = entry.extra?.avatar || '👤';
      subText = `总豪华度: ${entry.extra?.totalLuxury || 0}`;
    } else if (currentRankingType === 'guildContribution') {
      avatar = '🏰';
      subText = `等级 ${entry.extra?.level || 1} | ${entry.extra?.memberCount || 0}人`;
    }
    
    return `
      <div class="ranking-item">
        <div class="ranking-number ${rankClass}">${entry.rank}</div>
        <div class="ranking-avatar">${avatar}</div>
        <div class="ranking-info">
          <div class="ranking-name">${entry.name}</div>
          <div class="ranking-sub">${subText}</div>
        </div>
        <div class="ranking-value">${entry.value.toLocaleString()}</div>
      </div>
    `;
  }).join('');
}

async function loadReportData() {
  const reportResult = await API.getLatestReport();
  const radarResult = await API.getRadarData();
  const trendResult = await API.getTrendData();
  
  if (reportResult.success && reportResult.data) {
    document.getElementById('reportTotalWeddings').textContent = reportResult.data.totalWeddings || 0;
    document.getElementById('reportAvgLuxury').textContent = reportResult.data.averageLuxury || 0;
    document.getElementById('reportTotalLove').textContent = reportResult.data.totalLoveValue?.toLocaleString() || 0;
    
    renderTopCouples(reportResult.data.topCouples || []);
  }
  
  renderStyleHeatmap(reportResult.data?.weddingStyleHeatmap || {});
  renderLoveTrendChart(trendResult.data || {});
  renderRadarChart(radarResult.data || {});
  renderTransactionChart(reportResult.data?.transactionTrend || []);
}

function renderStyleHeatmap(heatmapData) {
  const ctx = document.getElementById('styleHeatmap');
  if (!ctx) return;
  
  if (charts.heatmap) {
    charts.heatmap.destroy();
  }
  
  const styleNames = {
    magical_forest: '梦幻森林',
    crystal_palace: '水晶宫殿',
    fire_festival: '烈焰盛典',
    ocean_depths: '深海之恋',
    starry_sky: '星空之约',
    ancient_temple: '远古神殿'
  };
  
  const labels = Object.keys(heatmapData).map(k => styleNames[k] || k);
  const data = Object.values(heatmapData);
  
  charts.heatmap = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: [
          '#22c55e',
          '#3b82f6',
          '#f97316',
          '#06b6d4',
          '#8b5cf6',
          '#f59e0b'
        ],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#ccc', font: { size: 11 } }
        }
      }
    }
  });
}

function renderLoveTrendChart(trendData) {
  const ctx = document.getElementById('loveTrendChart');
  if (!ctx) return;
  
  if (charts.loveTrend) {
    charts.loveTrend.destroy();
  }
  
  charts.loveTrend = new Chart(ctx, {
    type: 'line',
    data: {
      labels: trendData.labels || [],
      datasets: trendData.datasets || []
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#ccc', font: { size: 11 } }
        }
      },
      scales: {
        x: {
          ticks: { color: '#888' },
          grid: { color: 'rgba(255,255,255,0.05)' }
        },
        y: {
          ticks: { color: '#888' },
          grid: { color: 'rgba(255,255,255,0.05)' }
        }
      }
    }
  });
}

function renderRadarChart(radarData) {
  const ctx = document.getElementById('radarChart');
  if (!ctx) return;
  
  if (charts.radar) {
    charts.radar.destroy();
  }
  
  charts.radar = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: radarData.labels || [],
      datasets: radarData.datasets || []
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#ccc', font: { size: 11 } }
        }
      },
      scales: {
        r: {
          angleLines: { color: 'rgba(255,255,255,0.1)' },
          grid: { color: 'rgba(255,255,255,0.1)' },
          pointLabels: { color: '#ccc', font: { size: 10 } },
          ticks: { display: false },
          suggestedMin: 0,
          suggestedMax: 100
        }
      }
    }
  });
}

function renderTransactionChart(transactionData) {
  const ctx = document.getElementById('transactionChart');
  if (!ctx) return;
  
  if (charts.transaction) {
    charts.transaction.destroy();
  }
  
  const labels = transactionData.map(d => d.date?.slice(5) || '');
  const data = transactionData.map(d => d.totalGold || 0);
  
  charts.transaction = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: '交易金币',
        data,
        backgroundColor: 'rgba(255, 215, 0, 0.5)',
        borderColor: 'rgba(255, 215, 0, 1)',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#ccc', font: { size: 11 } }
        }
      },
      scales: {
        x: {
          ticks: { color: '#888' },
          grid: { color: 'rgba(255,255,255,0.05)' }
        },
        y: {
          ticks: { color: '#888' },
          grid: { color: 'rgba(255,255,255,0.05)' }
        }
      }
    }
  });
}

function renderTopCouples(couples) {
  const container = document.getElementById('topCouplesList');
  
  if (!couples || couples.length === 0) {
    container.innerHTML = '<p class="empty-text">暂无数据</p>';
    return;
  }
  
  container.innerHTML = couples.slice(0, 5).map((couple, index) => {
    const rankClass = index < 3 ? `rank-${index + 1}` : 'rank-other';
    return `
      <div class="top-couple-item">
        <div class="top-couple-rank ${rankClass}">${index + 1}</div>
        <div class="top-couple-names">💕 ${couple.player1Name} & ${couple.player2Name}</div>
        <div class="top-couple-value">${couple.loveValue?.toLocaleString() || 0}</div>
      </div>
    `;
  }).join('');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) {
    return '刚刚';
  } else if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`;
  } else if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`;
  } else {
    return date.toLocaleDateString();
  }
}

function getQualityText(quality) {
  const qualityMap = {
    common: '普通',
    uncommon: '优秀',
    rare: '稀有',
    epic: '史诗',
    legendary: '传说'
  };
  return qualityMap[quality] || quality;
}

function getRoleText(role) {
  const roleMap = {
    leader: '会长',
    vice_leader: '副会长',
    member: '成员'
  };
  return roleMap[role] || role;
}
