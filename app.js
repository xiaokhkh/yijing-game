// ========== AI API 配置（复用塔罗牌配置）==========
const AI_CONFIG = {
    apiUrl: 'https://api.siliconflow.cn/v1/chat/completions',
    apiKey: 'sk-iwpdzrsirmvqgcvgqqfczpblpzfjflgcpehflhyvlchwsefz',
    model: 'Qwen/Qwen2.5-7B-Instruct'
};

// ========== 游戏状态 ==========
let gameState = {
    divinationType: null,
    yaoToDraw: 0,
    drawnYao: [],
    hexagram: null,
    userQuestion: ''
};

// ========== DOM 元素 ==========
const screens = {
    home: document.getElementById('home-screen'),
    divination: document.getElementById('divination-screen'),
    result: document.getElementById('result-screen')
};

const elements = {
    yarrowStalks: document.getElementById('yarrow-stalks'),
    linesDisplay: document.getElementById('lines-display'),
    remainingCount: document.getElementById('remaining-count'),
    hexagramDisplay: document.getElementById('hexagram-display'),
    userQuestion: document.getElementById('user-question'),
    aiAnalyzeBtn: document.getElementById('ai-analyze-btn'),
    aiResult: document.getElementById('ai-result'),
    shareBtn: document.getElementById('share-btn'),
    restartBtn: document.getElementById('restart-btn')
};

// ========== 初始化 ==========
function init() {
    // 绑定占卜方式选择
    document.querySelectorAll('.divination-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            startDivination(type);
        });
    });

    // 绑定 AI 分析按钮
    elements.aiAnalyzeBtn.addEventListener('click', handleAIAnalysis);

    // 绑定分享按钮
    elements.shareBtn.addEventListener('click', handleShare);

    // 绑定重新占卜按钮
    elements.restartBtn.addEventListener('click', resetGame);
}

// ========== 开始占卜 ==========
function startDivination(type) {
    const divination = DIVINATION_TYPES[type];
    
    gameState.divinationType = type;
    gameState.yaoToDraw = divination.count;
    gameState.drawnYao = [];
    
    showScreen('divination');
    renderYarrowStalks();
    updateRemainingCount();
}

// ========== 渲染蓍草演卦按钮 ==========
function renderYarrowStalks() {
    elements.yarrowStalks.innerHTML = `
        <button class="yarrow-btn" id="yarrow-btn">
            <span class="icon">☯️</span>
            <span class="text">演卦</span>
        </button>
    `;
    
    document.getElementById('yarrow-btn').addEventListener('click', performDivination);
    elements.linesDisplay.innerHTML = '';
}

// ========== 执行演卦（简化版蓍草演卦算法）==========
function performDivination() {
    if (gameState.yaoToDraw <= 0) return;
    
    const btn = document.getElementById('yarrow-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span>';
    
    // 模拟演卦过程
    setTimeout(() => {
        // 传统演卦：随机生成阴爻或阳爻
        // 0 = 阴爻（断开），1 = 阳爻（实线）
        const isYang = Math.random() > 0.5;
        
        gameState.drawnYao.push(isYang ? 1 : 0);
        gameState.yaoToDraw--;
        
        // 显示爻线
        renderYaoLine(isYang, gameState.drawnYao.length);
        updateRemainingCount();
        
        // 恢复按钮
        if (gameState.yaoToDraw > 0) {
            btn.disabled = false;
            btn.innerHTML = '<span class="icon">☯️</span><span class="text">演卦</span>';
        } else {
            // 演卦完成，显示结果
            btn.innerHTML = '<span class="icon">✓</span><span class="text">完成</span>';
            setTimeout(() => showResults(), 800);
        }
    }, 500);
}

// ========== 渲染爻线 ==========
function renderYaoLine(isYang, position) {
    const lineEl = document.createElement('div');
    lineEl.className = 'yao-line';
    
    const yaoNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
    const yaoName = yaoNames[position - 1] || `${position}爻`;
    
    if (isYang) {
        lineEl.innerHTML = `
            <span class="yao-label">${yaoName}</span>
            <span class="yang"></span>
        `;
    } else {
        lineEl.innerHTML = `
            <span class="yao-label">${yaoName}</span>
            <div class="yin"><span></span><span></span></div>
        `;
    }
    
    elements.linesDisplay.appendChild(lineEl);
}

// ========== 更新剩余次数 ==========
function updateRemainingCount() {
    elements.remainingCount.textContent = gameState.yaoToDraw;
}

// ========== 显示结果 ==========
function showResults() {
    showScreen('result');
    
    // 根据演卦结果匹配卦象
    matchHexagram();
    
    // 渲染卦象
    renderHexagram();
    
    // 重置 AI 结果
    elements.aiResult.classList.add('hidden');
    elements.shareBtn.classList.add('hidden');
    elements.userQuestion.value = '';
}

// ========== 匹配卦象 ==========
function matchHexagram() {
    const yao = gameState.drawnYao;
    
    if (gameState.divinationType === 'single') {
        // 单卦模式：演1次，但1爻无法组成卦象，所以随机选择
        // 这是设计如此：快速随机抽一卦
        const randomIndex = Math.floor(Math.random() * HEXAGRAMS.length);
        gameState.hexagram = HEXAGRAMS[randomIndex];
    } else if (gameState.divinationType === 'trigram') {
        // 三爻卦（八卦）：演3次，匹配八卦，然后找对应的六十四卦
        const binary = yao.join('');
        const trigram = TRIGRAMS.find(t => t.binary === binary);
        
        if (trigram) {
            // 找到对应的六十四卦（重卦：上卦和下卦相同）
            const hexagramBinary = binary + binary;
            gameState.hexagram = HEXAGRAMS.find(h => h.binary === hexagramBinary) || HEXAGRAMS[0];
        } else {
            gameState.hexagram = HEXAGRAMS[0];
        }
    } else if (gameState.divinationType === 'hexagram') {
        // 六爻卦：演6次，直接匹配六十四卦
        const binary = yao.join('');
        let hexagram = HEXAGRAMS.find(h => h.binary === binary);
        
        if (!hexagram) {
            // 理论上不会发生，因为所有64种组合都有
            const randomIndex = Math.floor(Math.random() * HEXAGRAMS.length);
            hexagram = HEXAGRAMS[randomIndex];
        }
        gameState.hexagram = hexagram;
    }
}

// ========== 渲染卦象 ==========
function renderHexagram() {
    const hexagram = gameState.hexagram;
    
    if (!hexagram) {
        elements.hexagramDisplay.innerHTML = '<p>卦象解析中...</p>';
        return;
    }
    
    // 构建爻线显示（从下往上：初爻在最下，上爻在最上）
    let linesHtml = '';
    const yaoNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
    
    for (let i = 0; i < 6; i++) {
        const isYang = hexagram.binary[i] === '1';
        const yaoName = yaoNames[i];
        
        // 使用 prepend 方式构建，确保初爻在最下面
        if (isYang) {
            linesHtml = `<div class="yao-line"><span class="yao-label">${yaoName}</span><span class="yang"></span></div>` + linesHtml;
        } else {
            linesHtml = `<div class="yao-line"><span class="yao-label">${yaoName}</span><div class="yin"><span></span><span></span></div></div>` + linesHtml;
        }
    }
    
    elements.hexagramDisplay.innerHTML = `
        <div class="hexagram-card">
            <div class="hexagram-symbol">${hexagram.symbol}</div>
            <h2 class="hexagram-name">${hexagram.name}卦</h2>
            <p class="hexagram-english">${hexagram.english}</p>
            <div class="hexagram-visual" style="margin:20px 0;">
                ${linesHtml}
            </div>
            <p class="hexagram-nature">【${hexagram.nature}】</p>
            <p class="hexagram-meaning">${hexagram.meaning}</p>
            <div class="hexagram-lines">
                <h4>📜 爻辞</h4>
                ${hexagram.lines.map((line, idx) => `<p>${line}</p>`).join('')}
            </div>
        </div>
    `;
}

// ========== AI 解卦 ==========
async function handleAIAnalysis() {
    const userQuestion = elements.userQuestion.value.trim();
    
    if (!userQuestion) {
        alert('请输入你的问题，AI才能为你解卦 ✨');
        return;
    }

    // 显示加载状态
    elements.aiAnalyzeBtn.disabled = true;
    elements.aiAnalyzeBtn.innerHTML = '<span class="loading"></span> 正在解卦...';
    
    try {
        // 调用真实 AI API
        const analysis = await callAI(userQuestion);
        
        // 显示结果
        elements.aiResult.innerHTML = `
            <h4>🔮 AI 解卦</h4>
            <div>${analysis}</div>
        `;
        elements.aiResult.classList.remove('hidden');
        
        // 显示分享按钮
        elements.shareBtn.classList.remove('hidden');
    } catch (error) {
        console.error('AI API 调用失败:', error);
        elements.aiResult.innerHTML = `
            <h4>❌ 解卦失败</h4>
            <div>AI 服务暂时不可用，请稍后重试。<br>错误信息：${error.message}</div>
        `;
        elements.aiResult.classList.remove('hidden');
    }
    
    // 恢复按钮
    elements.aiAnalyzeBtn.disabled = false;
    elements.aiAnalyzeBtn.textContent = '🔮 AI解卦';
}

// ========== 调用真实 AI API ==========
async function callAI(userQuestion) {
    const hexagram = gameState.hexagram;
    const divinationType = DIVINATION_TYPES[gameState.divinationType].name;
    
    // 构建 prompt
    const systemPrompt = `你是一位精通周易的资深易学大师，拥有深厚的易学知识和人生智慧。你的解卦风格温和、富有启发性，能够结合卦象含义为求卦者提供有价值的指引。请用中文回答，保持传统文化的韵味。`;

    const userPrompt = `请为求卦者解读以下卦象：

占卜方式：${divinationType}

卦象：${hexagram.name}卦（${hexagram.english}）
卦象符号：${hexagram.symbol}
卦象属性：${hexagram.nature}
卦义：${hexagram.meaning}

爻辞：
${hexagram.lines.map(line => `- ${line}`).join('\n')}

求卦者的问题：${userQuestion}

请提供：
1. 卦象整体解读
2. 结合求卦者问题的具体指引
3. 爻辞的启示
4. 行动建议

请用温和、专业、有智慧的语调回答，控制在300字以内。`;

    // 调用 API
    const response = await fetch(AI_CONFIG.apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${AI_CONFIG.apiKey}`
        },
        body: JSON.stringify({
            model: AI_CONFIG.model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: 0.8,
            max_tokens: 1000
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API请求失败 (${response.status})`);
    }

    const data = await response.json();
    const aiContent = data.choices[0]?.message?.content || '无法获取AI解卦';
    
    // 格式化输出
    return formatAIResponse(aiContent, hexagram, userQuestion);
}

// ========== 格式化 AI 响应 ==========
function formatAIResponse(aiContent, hexagram, userQuestion) {
    // 将 AI 内容转换为 HTML 格式
    const formattedContent = aiContent
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    return `
        <p><strong>🎯 你的问题：</strong>${userQuestion}</p>
        <p><strong>☯️ 卦象：</strong>${hexagram.name}卦 · ${hexagram.nature}</p>
        <hr style="border-color: rgba(212,175,55,0.3); margin: 15px 0;">
        <p>${formattedContent}</p>
        <p style="margin-top:15px;color:#888;font-size:0.9rem;">💡 AI解卦由 Qwen2.5-7B 提供</p>
    `;
}

// ========== 分享功能 ==========
async function handleShare() {
    elements.shareBtn.disabled = true;
    elements.shareBtn.textContent = '⏳ 生成图片...';
    
    try {
        const imageUrl = await generateShareImage();
        downloadImage(imageUrl, '周易卦象_' + new Date().toLocaleDateString('zh-CN').replace(/\//g, '-') + '.png');
        elements.shareBtn.textContent = '✅ 已保存图片';
        setTimeout(() => {
            elements.shareBtn.textContent = '📤 分享我的卦象';
            elements.shareBtn.disabled = false;
        }, 2000);
    } catch (error) {
        console.error('生成图片失败:', error);
        alert('生成图片失败: ' + (error.message || error));
        elements.shareBtn.textContent = '📤 分享我的卦象';
        elements.shareBtn.disabled = false;
    }
}

// ========== 生成分享图片 ==========
async function generateShareImage() {
    // 检查必要的库是否加载
    if (typeof html2canvas === 'undefined') {
        throw new Error('html2canvas 库未加载，请刷新页面重试');
    }
    
    const hexagram = gameState.hexagram;
    
    // 创建临时分享容器（使用更高分辨率）
    const shareContainer = document.createElement('div');
    shareContainer.id = 'share-container';
    shareContainer.style.cssText = `
        position: absolute;
        left: -10000px;
        top: 0;
        width: 750px;
        background: linear-gradient(135deg, #1a0a0a 0%, #2d1b0e 50%, #1a2d0a 100%);
        padding: 40px;
        font-family: 'STKaiti', 'KaiTi', 'Georgia', serif;
        box-sizing: border-box;
    `;
    
    // 构建爻线显示（高清版本）
    let linesHtml = '';
    for (let i = 0; i < 6; i++) {
        const isYang = hexagram.binary[i] === '1';
        if (isYang) {
            linesHtml = `<div style="display:flex;justify-content:center;margin:8px 0;">
                <span style="width:240px;height:30px;background:#d4af37;border-radius:3px;box-shadow:0 0 15px rgba(212,175,55,0.6);"></span>
            </div>` + linesHtml;
        } else {
            linesHtml = `<div style="display:flex;justify-content:center;gap:30px;margin:8px 0;">
                <span style="width:105px;height:30px;background:#d4af37;border-radius:3px;box-shadow:0 0 15px rgba(212,175,55,0.6);"></span>
                <span style="width:105px;height:30px;background:#d4af37;border-radius:3px;box-shadow:0 0 15px rgba(212,175,55,0.6);"></span>
            </div>` + linesHtml;
        }
    }
    
    // 标题区域
    const header = document.createElement('div');
    header.style.cssText = 'text-align: center; padding: 40px 0; border-bottom: 2px solid rgba(212,175,55,0.3); margin-bottom: 40px;';
    header.innerHTML = `
        <h1 style="color: #d4af37; font-size: 48px; margin: 0;">☯️ 周易算卦 ☯️</h1>
        <p style="color: #a08530; font-size: 24px; margin-top: 16px;">${DIVINATION_TYPES[gameState.divinationType].name} · ${new Date().toLocaleDateString('zh-CN')}</p>
    `;
    shareContainer.appendChild(header);
    
    // 卦象卡片
    const card = document.createElement('div');
    card.style.cssText = 'background: rgba(26,10,10,0.8); border: 3px solid #d4af37; border-radius: 20px; padding: 40px; text-align: center;';
    card.innerHTML = `
        <div style="font-size: 8rem; color: #ffd700; margin-bottom: 20px;">${hexagram.symbol}</div>
        <h2 style="color: #ffd700; font-size: 4rem; margin: 0 0 15px;">${hexagram.name}卦</h2>
        <p style="color: #a08530; font-size: 1.4rem; margin: 0 0 25px;">${hexagram.nature}</p>
        <div style="padding: 25px; background: rgba(0,0,0,0.3); border-radius: 15px; margin: 20px 0;">
            ${linesHtml}
        </div>
        <p style="color: #d4af37; font-size: 1.5rem; line-height: 1.8;">${hexagram.meaning}</p>
    `;
    shareContainer.appendChild(card);
    
    // AI 解读区域
    if (!elements.aiResult.classList.contains('hidden')) {
        const aiSection = document.createElement('div');
        aiSection.style.cssText = 'margin-top: 30px; padding: 25px; background: rgba(0,0,0,0.3); border-radius: 15px; border: 2px solid #d4af37;';
        
        // 简化 AI 结果，只保留文字
        const aiText = elements.aiResult.innerText || elements.aiResult.textContent;
        aiSection.innerHTML = `
            <h4 style="color: #d4af37; font-size: 24px; margin: 0 0 15px;">🔮 AI 解卦</h4>
            <div style="color: #d4af37; font-size: 18px; line-height: 1.8;">${aiText}</div>
        `;
        shareContainer.appendChild(aiSection);
    }
    
    // 底部信息
    const footer = document.createElement('div');
    footer.style.cssText = `
        margin-top: 40px;
        padding: 25px;
        text-align: center;
        border-top: 2px solid rgba(212,175,55,0.2);
    `;
    footer.innerHTML = `
        <p style="color: #666; font-size: 18px;">周易算卦 · AI Qwen2.5-7B</p>
    `;
    shareContainer.appendChild(footer);
    
    // 添加到页面
    document.body.appendChild(shareContainer);
    
    let canvas = null;
    try {
        // 等待 DOM 渲染完成
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 强制重排以获取正确高度
        const _ = shareContainer.offsetHeight;
        
        // 获取实际内容高度
        const contentHeight = shareContainer.scrollHeight;
        
        // 使用 html2canvas 生成高清图片
        canvas = await html2canvas(shareContainer, {
            backgroundColor: '#1a0a0a',
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
            width: 750,
            height: contentHeight,
            windowWidth: 750,
            windowHeight: contentHeight
        });
        
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        return dataUrl;
    } finally {
        // 清理临时容器
        if (document.body.contains(shareContainer)) {
            document.body.removeChild(shareContainer);
        }
    }
}

// ========== 辅助函数：下载图片 ==========
function downloadImage(dataUrl, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
}

// ========== 重新占卜 ==========
function resetGame() {
    gameState = {
        divinationType: null,
        yaoToDraw: 0,
        drawnYao: [],
        hexagram: null,
        userQuestion: ''
    };
    elements.shareBtn.classList.add('hidden');
    showScreen('home');
}

// ========== 屏幕切换 ==========
function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });
    screens[screenName].classList.add('active');
}

// ========== 启动 ==========
document.addEventListener('DOMContentLoaded', init);
