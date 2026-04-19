const { goals } = require('mineflayer-pathfinder')
const { getBestPickaxe, isInventoryFull } = require('../inventory')

// Thứ tự ưu tiên khoáng sản (quý nhất trước)
const ORE_NAMES = [
  'diamond_ore', 'deepslate_diamond_ore',
  'emerald_ore', 'deepslate_emerald_ore',
  'gold_ore',    'deepslate_gold_ore', 'nether_gold_ore',
  'iron_ore',    'deepslate_iron_ore',
  'coal_ore',    'deepslate_coal_ore',
  'copper_ore',  'deepslate_copper_ore',
  'stone'                               // fallback
]

/**
 * Tự động đào khoáng sản xung quanh
 * @param {import('mineflayer').Bot} bot
 * @param {object} mcData
 * @param {{ maxBlocks?: number, radius?: number }} options
 */
async function run(bot, mcData, options = {}) {
  const maxBlocks = options.maxBlocks ?? 64
  const radius    = options.radius    ?? 20

  bot.chat('⛏️ Bắt đầu tìm khoáng sản...')
  console.log('[MINING] Bắt đầu')

  let mined = 0

  for (let attempt = 0; attempt < maxBlocks; attempt++) {
    if (isInventoryFull(bot)) {
      bot.chat('🎒 Túi đồ đầy! Dừng đào.')
      break
    }

    // Tìm block đáng đào theo thứ tự ưu tiên
    let targetBlock = null
    for (const oreName of ORE_NAMES) {
      if (!mcData.blocksByName[oreName]) continue

      const found = bot.findBlock({
        matching: b => b.name === oreName,
        maxDistance: radius
      })

      if (found) {
        targetBlock = found
        break
      }
    }

    if (!targetBlock) {
      bot.chat('🔍 Không tìm thấy khoáng sản gần đây. Dừng.')
      break
    }

    // Equip cuốc tốt nhất
    const pick = getBestPickaxe(bot)
    if (pick) {
      try { await bot.equip(pick, 'hand') } catch {}
    }

    // Pathfind đến block
    try {
      await bot.pathfinder.goto(
        new goals.GoalBlock(
          targetBlock.position.x,
          targetBlock.position.y,
          targetBlock.position.z
        )
      )
    } catch (err) {
      console.log('[MINING] Pathfind lỗi:', err.message)
      continue
    }

    // Đào
    try {
      await bot.dig(targetBlock)
      mined++
      console.log(`[MINING] Đào ${targetBlock.name} (${mined}/${maxBlocks})`)
    } catch (err) {
      console.log('[MINING] Không đào được:', err.message)
    }

    await bot.waitForTicks(3)
  }

  bot.chat(`⛏️ Xong! Đã đào ${mined} block.`)
  console.log(`[MINING] Hoàn thành: ${mined} block`)
}

module.exports = { run }
