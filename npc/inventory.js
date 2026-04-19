// Thứ tự ưu tiên: tốt nhất → kém nhất
const WEAPON_TIERS  = ['netherite_sword', 'diamond_sword', 'iron_sword', 'stone_sword', 'wooden_sword', 'golden_sword']
const PICKAXE_TIERS = ['netherite_pickaxe', 'diamond_pickaxe', 'iron_pickaxe', 'stone_pickaxe', 'wooden_pickaxe', 'golden_pickaxe']
const AXE_TIERS     = ['netherite_axe', 'diamond_axe', 'iron_axe', 'stone_axe', 'wooden_axe', 'golden_axe']
const FOOD_PRIORITY = [
  'golden_carrot', 'cooked_beef', 'cooked_porkchop', 'cooked_mutton',
  'cooked_chicken', 'cooked_salmon', 'cooked_cod', 'bread',
  'baked_potato', 'apple', 'carrot', 'potato', 'melon_slice'
]

/**
 * Tìm item tốt nhất theo danh sách ưu tiên
 */
function getBestItem(bot, list) {
  for (const name of list) {
    const item = bot.inventory.items().find(i => i.name === name)
    if (item) return item
  }
  return null
}

function getBestWeapon(bot)  { return getBestItem(bot, WEAPON_TIERS)  }
function getBestPickaxe(bot) { return getBestItem(bot, PICKAXE_TIERS) }
function getBestAxe(bot)     { return getBestItem(bot, AXE_TIERS)     }
function getBestFood(bot)    { return getBestItem(bot, FOOD_PRIORITY)  }

/**
 * Đếm số lượng của một loại item
 */
function countItem(bot, name) {
  return bot.inventory.items()
    .filter(i => i.name === name)
    .reduce((sum, i) => sum + i.count, 0)
}

/**
 * Kiểm tra túi đồ đầy chưa (slot hotbar + main = 36 slot)
 */
function isInventoryFull(bot) {
  return bot.inventory.items().length >= 35
}

/**
 * Equip item tốt nhất theo loại vào tay
 */
async function equipBest(bot, type = 'weapon') {
  const map = { weapon: getBestWeapon, pickaxe: getBestPickaxe, axe: getBestAxe }
  const fn   = map[type] || getBestWeapon
  const item = fn(bot)
  if (item) {
    try { await bot.equip(item, 'hand') } catch {}
  }
  return item
}

module.exports = {
  getBestWeapon, getBestPickaxe, getBestAxe, getBestFood,
  countItem, isInventoryFull, equipBest
}
