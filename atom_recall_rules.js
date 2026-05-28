// ============================================
// 原子召回规则 - 第一步：原子召回
// ============================================

// 1. 应用场景 → L1/L2 映射（来自Excel）
const SCENARIO_L1L2_MAP = {
    '线上社群活动': { l2: ['活群'] },
    '线下社群活动': { l2: ['线下活动'] },
    '私聊建立信任': { l1: ['人群需求价值主张'] },
    '专业介绍': { l1: ['科普', '产品'] },
    '内容种草': { l1: ['人群需求价值主张', '产品'] },
    '用户教育': { l1: ['科普'] },
    '成交转化': { l1: ['展业'] }
};

// 2. Persona → 偏好内容风格映射（映射到原子实际风格标签）
// Persona偏好风格 -> 原子实际风格标签
const PERSONA_STYLE_MAP = {
    '兴趣潮流青年': ['姐妹感', '亲切', '轻养生'],      // 年轻、潮流、兴趣变现 -> 偏轻松亲切
    '学习提升青年': ['干货型', '专业'],                  // 方法论、学习感、认知升级 -> 干货专业
    '品质独立女性': ['亲切', '姐妹感', '情绪陪伴'],      // 温暖、精致、陪伴 -> 亲切温暖
    '家庭事业中坚': ['专业', '高端感', '干货型'],        // 稳重、责任感、长期主义 -> 专业高端
    '年轻态银发族': ['亲切', '轻养生', '姐妹感'],        // 活力感、社交感 -> 轻松亲切
    '低投入保守党': ['专业', '干货型', '高端感']         // 务实、可信、安全 -> 专业可信
};

// 3. 风格模糊匹配映射（用于召回时判断风格是否相近）
const STYLE_FUZZY_MATCH = {
    '专业': ['专业', '干货型', '高端感'],
    '亲切': ['亲切', '姐妹感', '轻养生'],
    '干货型': ['干货型', '专业', '高端感'],
    '姐妹感': ['姐妹感', '亲切', '情绪陪伴', '轻养生'],
    '情绪陪伴': ['情绪陪伴', '姐妹感', '亲切'],
    '高端感': ['高端感', '专业', '干货型'],
    '幽默': ['幽默', '轻松', '轻养生'],
    '轻养生': ['轻养生', '亲切', '轻松', '姐妹感']
};
const RECALL_PRIORITY = {
    SCENARIO: 1,   // 场景召回 - 最高优先级
    PERSONA: 2,     // Persona召回
    STYLE: 3,       // 风格召回
    PRODUCT: 4      // 产品召回 - 最低优先级
};

/**
 * 原子召回主函数
 * @param {Object} requirements - 用户需求
 * @param {Array} atoms - 原子库
 * @returns {Object} - { recalledAtoms: Set, recallDetails: Object }
 */
function recallAtoms(requirements, atoms) {
    const recalledIds = new Set();
    const recallDetails = {
        byScenario: { count: 0, atoms: [] },
        byPersona: { count: 0, atoms: [] },
        byStyle: { count: 0, atoms: [] },
        byProduct: { count: 0, atoms: [] }
    };

    const {
        scene = '',
        targetAudience = {},
        style = '',
        productSolution = '',
        persona = '',
        outputFormat = ''
    } = requirements;

    // 判断原子是否应该被召回（当输出形态不是"海报"时，跳过图片原子）
    const isAtomRecallable = (atom) => {
        if (outputFormat !== '海报' && atom.type === 'image') {
            return false;
        }
        return true;
    };

    // 优先级1: 根据应用场景召回
    if (scene && SCENARIO_L1L2_MAP[scene]) {
        const mapping = SCENARIO_L1L2_MAP[scene];
        atoms.forEach(atom => {
            if (atom.atom_id && !recalledIds.has(atom.atom_id) && isAtomRecallable(atom)) {
                let matched = false;

                // 检查L1匹配
                if (mapping.l1 && mapping.l1.includes(atom.l1)) {
                    matched = true;
                }
                // 检查L2匹配
                if (mapping.l2 && mapping.l2.includes(atom.l2)) {
                    matched = true;
                }

                if (matched) {
                    recalledIds.add(atom.atom_id);
                    recallDetails.byScenario.atoms.push(atom);
                    recallDetails.byScenario.count++;
                }
            }
        });
    }

    // 优先级2: 根据Persona召回
    if (persona && PERSONA_STYLE_MAP[persona]) {
        const preferredStyles = PERSONA_STYLE_MAP[persona];
        atoms.forEach(atom => {
            if (atom.atom_id && !recalledIds.has(atom.atom_id) && isAtomRecallable(atom)) {
                // 匹配偏好风格
                if (preferredStyles.some(ps => atom.style && atom.style.includes(ps))) {
                    recalledIds.add(atom.atom_id);
                    recallDetails.byPersona.atoms.push(atom);
                    recallDetails.byPersona.count++;
                }
            }
        });
    }

    // 优先级3: 根据内容风格召回
    if (style) {
        atoms.forEach(atom => {
            if (atom.atom_id && !recalledIds.has(atom.atom_id) && isAtomRecallable(atom)) {
                if (atom.style === style || (atom.style && atom.style.includes(style))) {
                    recalledIds.add(atom.atom_id);
                    recallDetails.byStyle.atoms.push(atom);
                    recallDetails.byStyle.count++;
                }
            }
        });
    }

    // 优先级4: 根据产品解决方案召回
    if (productSolution) {
        atoms.forEach(atom => {
            if (atom.atom_id && !recalledIds.has(atom.atom_id) && isAtomRecallable(atom)) {
                if (atom.product_solution === productSolution) {
                    recalledIds.add(atom.atom_id);
                    recallDetails.byProduct.atoms.push(atom);
                    recallDetails.byProduct.count++;
                }
            }
        });
    }

    // 汇总召回的原子
    const recalledAtoms = atoms.filter(a => recalledIds.has(a.atom_id));

    return {
        recalledAtoms,
        recallDetails,
        totalRecalled: recalledIds.size
    };
}

// 导出供前端使用
window.recallAtoms = recallAtoms;
window.RECALL_PRIORITY = RECALL_PRIORITY;
window.SCENARIO_L1L2_MAP = SCENARIO_L1L2_MAP;
window.PERSONA_STYLE_MAP = PERSONA_STYLE_MAP;
window.STYLE_FUZZY_MATCH = STYLE_FUZZY_MATCH;
