/**
 * 原子评分规则 - 基于原子调取评分规则.xlsx
 * 总分 = 产品方案匹配度 + 业务场景匹配度 + 用户匹配度 + 风格贴合度 + 可组合性
 */

// 产品方案关键词映射
const SOLUTION_KEYWORDS = {
    '基础抗衰': ['基础抗衰', '抗衰基础', '抗老'],
    '头皮抗衰': ['头皮抗衰', '头皮', '护发', '发质', '头发'],
    '代谢健康': ['代谢', '代谢健康', '肠道', '消化'],
    '皮肤抗衰': ['皮肤抗衰', '皮肤', '护肤', '肌肤', '面部'],
    '营养早餐': ['营养早餐', '早餐', '营养', '代餐'],
    '体重管理': ['体重管理', '体重', '减肥', '瘦身', '燃脂'],
    '水润肌': ['水润肌', '保湿', '补水', '水润'],
    '脑力抗衰': ['脑力抗衰', '脑力', '记忆', '认知', '思维'],
    '焕然一新': ['焕然一新', '焕新', '蜕变', '改变'],
    '美白/七仙女': ['美白', '七仙女', '提亮', '肤色']
};

// Persona价值主张关键词映射
const PERSONA_VALUE_DRIVERS = {
    '兴趣潮流青年': ['年轻', '潮流', '兴趣变现', '新鲜', '时尚', '有趣', '活力', '轻松', '愉悦', '快乐', '分享', '社交', '体验'],
    '学习提升青年': ['成长', '提升', '学习', '方法论', '认知', '进步'],
    '品质独立女性': ['品质', '精致', '陪伴', '温暖', '生活', '家庭'],
    '家庭事业中坚': ['责任', '稳重', '长期', '支柱', '家庭', '事业'],
    '年轻态银发族': ['活力', '社交', '成长', '不服老', '健康', '积极'],
    '低投入保守党': ['务实', '可信', '安全', '稳健', '低风险', '求稳']
};

// 使用atom_recall_rules.js中定义的STYLE_FUZZY_MATCH

/**
 * 判断是否部分匹配（需要二次判断）
 * @param {string} atomSolution - 原子的产品方案
 * @param {string} userSolution - 用户选择的产品解决方案
 * @returns {'full'|'partial'|'none'}
 */
function checkSolutionMatch(atomSolution, userSolution) {
    if (!userSolution) return 'none'; // 用户未输入，返回none，按保底分计算
    if (!atomSolution) return 'none';
    
    const atomLower = atomSolution.toLowerCase();
    const userLower = userSolution.toLowerCase();
    
    // 完全匹配
    if (atomLower === userLower || atomLower.includes(userLower) || userLower.includes(atomLower)) {
        console.log('[checkSolutionMatch] full match:', { atomSolution, userSolution, atomLower, userLower });
        return 'full';
    }
    
    // 关键词匹配
    const keywords = SOLUTION_KEYWORDS[userSolution] || [userSolution];
    for (const kw of keywords) {
        if (atomLower.includes(kw.toLowerCase())) {
            console.log('[checkSolutionMatch] partial match:', { atomSolution, userSolution, matchedKeyword: kw });
            return 'partial';
        }
    }
    
    console.log('[checkSolutionMatch] no match:', { atomSolution, userSolution });
    return 'none';
}

/**
 * 获取产品方案匹配度分数
 * @param {Object} atom - 原子对象
 * @param {string} userSolution - 用户选择的产品解决方案
 * @returns {number} 分数 (30/20/15)
 */
function getSolutionScore(atom, userSolution) {
    const atomSolution = atom.product_solution || '';
    const matchType = checkSolutionMatch(atomSolution, userSolution);
    
    console.log('[getSolutionScore] atom:', atom.atom_id, 'atomSolution:', atomSolution, 'userSolution:', userSolution, 'matchType:', matchType);
    
    if (matchType === 'full') return 30;
    if (matchType === 'partial') return 20;
    return 15;
}

/**
 * 获取业务场景匹配度分数
 * @param {Object} atom - 原子对象
 * @param {string} userScene - 用户选择的业务场景
 * @returns {number} 分数 (30/15)
 */
function getSceneScore(atom, userScene) {
    const mapping = (window.SCENARIO_L1L2_MAP && window.SCENARIO_L1L2_MAP[userScene]) || { l1: [], l2: [] };
    const atomL1 = atom.l1 || '';
    const atomL2 = atom.l2 || '';
    
    // 检查L1匹配
    if (mapping.l1 && mapping.l1.length > 0) {
        if (mapping.l1.includes(atomL1)) {
            return 30;
        }
    }
    
    // 检查L2匹配
    if (mapping.l2 && mapping.l2.length > 0) {
        if (mapping.l2.includes(atomL2)) {
            return 30;
        }
    }
    
    return 15;
}

/**
 * 获取用户匹配度分数（Persona匹配）
 * @param {Object} atom - 原子对象
 * @param {string} persona - 计算出的Persona值
 * @returns {number} 分数 (15/10)
 */
function getPersonaScore(atom, persona) {
    if (!persona) return 10;
    
    const keywords = (window.PERSONA_VALUE_DRIVERS && window.PERSONA_VALUE_DRIVERS[persona]) || [];
    const combinedText = (
        (atom.content || '') + 
        (atom.l1 || '') + 
        (atom.l2 || '') + 
        (atom.style || '') +
        (atom.product_solution || '')
    ).toLowerCase();
    
    for (const kw of keywords) {
        if (combinedText.includes(kw.toLowerCase())) {
            return 15;
        }
    }
    
    return 10;
}

/**
 * 获取风格贴合度分数
 * @param {Object} atom - 原子对象
 * @param {string} userStyle - 用户选择的风格
 * @returns {number} 分数 (15/10)
 */
function getStyleScore(atom, userStyle) {
    if (!userStyle) return 10;
    const atomStyle = atom.style || '';
    return atomStyle === userStyle ? 15 : 10;
}

/**
 * 获取可组合性分数（基于内容长度和类型）
 * @param {Object} atom - 原子对象
 * @returns {number} 分数 (10/5)
 */
function getCombinabilityScore(atom) {
    const content = atom.content || '';
    const contentLen = content.length;
    const atomType = atom.type;
    
    // 图片类型默认可组合性较高
    if (atomType === 'image') return 10;
    
    // 文本内容：20-200字符为最佳
    if (contentLen >= 20 && contentLen <= 200) return 10;
    
    // 太短或太长的文本可组合性降低
    if (contentLen > 0 && contentLen < 200) return 5;
    
    return 5;
}

/**
 * 对单个原子进行评分
 * @param {Object} atom - 原子对象
 * @param {Object} requirements - 用户需求
 * @returns {Object} 评分结果
 */
function scoreAtom(atom, requirements) {
    const { scene, persona, style, solution, productSolution } = requirements;
    
    const solutionScore = getSolutionScore(atom, solution || productSolution);
    const sceneScore = getSceneScore(atom, scene);
    const personaScore = getPersonaScore(atom, persona);
    const styleScore = getStyleScore(atom, style);
    const combinabilityScore = getCombinabilityScore(atom);
    
    const total = solutionScore + sceneScore + personaScore + styleScore + combinabilityScore;
    
    return {
        solution: solutionScore,
        scene: sceneScore,
        persona: personaScore,
        style: styleScore,
        combinability: combinabilityScore,
        total: total
    };
}

/**
 * 对召回的原子进行评分和排序
 * @param {Array} recalledAtoms - 召回的原子数组
 * @param {Object} requirements - 用户需求
 * @returns {Array} 评分后的原子数组（降序排列）
 */
function scoreAndRankAtoms(recalledAtoms, requirements) {
    const scoredAtoms = recalledAtoms.map(atom => {
        const scores = scoreAtom(atom, requirements);
        return {
            ...atom,
            scores: scores,
            totalScore: scores.total
        };
    });
    
    // 按总分降序排列
    scoredAtoms.sort((a, b) => b.totalScore - a.totalScore);
    
    return scoredAtoms;
}

/**
 * 根据评分选择要调取的原子
 * @param {Array} scoredAtoms - 已评分的原子数组
 * @returns {Object} 包含selectedAtoms, allScoredAtoms, statistics的对象
 */
function selectAtomsForRetrieval(scoredAtoms) {
    // 筛选≥60分的原子
    const qualified = scoredAtoms.filter(atom => atom.totalScore >= 60);
    
    let selectedAtoms;
    if (qualified.length >= 5) {
        // ≥5个≥60分，调取前5个
        selectedAtoms = scoredAtoms.slice(0, 5);
    } else if (qualified.length > 0) {
        // <5个≥60分，调取所有≥60分的
        selectedAtoms = qualified;
    } else {
        // 无≥60分，调取最高分1个
        selectedAtoms = scoredAtoms.length > 0 ? [scoredAtoms[0]] : [];
    }
    
    // 统计信息
    const statistics = {
        totalScored: scoredAtoms.length,
        qualifiedCount: qualified.length,
        selectedCount: selectedAtoms.length
    };
    
    return {
        selectedAtoms,
        allScoredAtoms: scoredAtoms,
        statistics
    };
}

// 导出给前端
window.selectAtomsForRetrieval = selectAtomsForRetrieval;
window.scoreAtom = scoreAtom;
window.scoreAndRankAtoms = scoreAndRankAtoms;
window.SCENARIO_L1L2_MAP = SCENARIO_L1L2_MAP;
window.PERSONA_VALUE_DRIVERS = PERSONA_VALUE_DRIVERS;
