/**
 * Effect-based profession fit for accessories. This is an editorial index,
 * not an equip restriction or a claim about an official in-game tag.
 * - Explicit class-scaling, class-only stats/mechanics, or class-specific slots → that class.
 * - Accessories useful across classes, or with no verifiable class-specific signal → 综合.
 * - Calamity elemental companions below are documented as scaling with summon damage.
 */
export const ACCESSORY_CLASS_ORDER = ['近战', '远程', '魔法', '召唤', '盗贼', '综合'];

// Vanilla accessories with an explicit, discoverable profession signal in their tooltips.
const VANILLA_BY_CLASS = {
  近战: [211,490,3293,3294,3295,3296,3297,3298,3299,3300,3301,3302,3303,3304,3305,3306,3307,3308,3309,3310,3311,3312,3313,3314,536,897,936,1322,1343,3334,3366,3992],
  远程: [491,1300,1321,1858,4002,4005,4006],
  魔法: [111,223,489,555,982,1595,2219,2220,2221,3991,4000,4001],
  召唤: [1158,1167,1845,1864,2998,3336,3809,3810,3811,3812,5100],
  盗贼: []
};
const VANILLA_LOOKUP = new Map(Object.entries(VANILLA_BY_CLASS).flatMap(([cls, ids]) => ids.map(id => [id, cls])));

const CALAMITY_COMPANION_SUMMONS = new Set([5668,5674,5698,5723,5729,5745]);
const CALAMITY_RULES = [
  ['召唤', /召唤伤害|仆从|召唤栏|哨兵|鞭子|鞭击|召唤物/],
  ['盗贼', /盗贼|潜伏攻击|潜行值|潜伏值|隐匿攻击/],
  ['近战', /近战(?:武器|伤害|攻击|暴击|速度|挥砍|射速|弹幕|连击|击退|攻速)|真近战/],
  ['远程', /远程(?:武器|弹幕|伤害|暴击|射速|攻击|攻速)|枪械|箭矢/],
  ['魔法', /魔法(?:伤害|暴击|武器|攻击|弹幕|攻速|射速)|最大魔力|魔力消耗|魔力上限|魔力值上限|魔力恢复/],
];

// Hand-reviewed effect-based fits for Entropy and Overhaul (curated names/cards, not keyword guesses).
const CURATED_BY_CLASS = {
  CalamityEntropy: {
    近战: [8294,8361],
    远程: [8333,8511,8540],
    魔法: [8284,8301,8307,8316,8324,8326,8331,8545],
    召唤: [8282,8283,8285,8299,8309,8317,8327,8341,8344,8348],
    盗贼: [8305],
  },
  CalamityOverhaul: {
    近战: [9099,9102,9218],
    远程: [9098,9100,9103,9105,9107],
    魔法: [9078,9088],
    召唤: [],
    盗贼: [],
  },
};
const CURATED_LOOKUP = new Map(Object.entries(CURATED_BY_CLASS).flatMap(([mod, groups]) => Object.entries(groups).flatMap(([cls, ids]) => ids.map(id => [`${mod}:${id}`, cls]))));

export function classifyAccessory(item) {
  if (item.kind !== 'accessory') return item.cls;
  if (item.mod === 'Terraria') return VANILLA_LOOKUP.get(item.id) || '综合';
  const curated = CURATED_LOOKUP.get(`${item.mod}:${item.id}`);
  if (curated) return curated;
  if (item.mod === 'CalamityMod') {
    const text = (item.tooltip || []).join(' / ');
    const hits = CALAMITY_RULES.filter(([, re]) => re.test(text)).map(([cls]) => cls);
    if (hits.length === 1) return hits[0];
    if (hits.length === 0 && CALAMITY_COMPANION_SUMMONS.has(item.id)) return '召唤';
  }
  return '综合';
}
