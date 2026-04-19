const { goals } = require('mineflayer-pathfinder')
const { Vec3 } = require('vec3')

// Cấu hình từng loại cây trồng
const CROPS = {
  wheat:     { maxAge: 7, seed: 'wheat_seeds'    },
  carrots:   { maxAge: 7, seed: 'carrot'         },
  potatoes:  { maxAge: 7, seed: 'potato'         },
  beetroots: { maxAge: 3, seed: 'beetroot_seeds' }
}

/**
 * Tự động thu hoạch nông sản và trồng lại
 * @param {import('mineflayer').Bot} bot
 * @param {object} mcData
 */
async function run(bot, mcData) {
  bot.chat('🌾 Bắt đầu thu hoạch nông sản...')
  console.log('[FARM] Bắt đầu')

  let harvested = 0
  let planted   = 0

  for (const [cropName, info] of Object.entries(CROPS)) {
    if (!mcData.blocksByName[cropName]) continue

    // Tìm toàn bộ ruộng đã chín trong radius 32
    const matureBlocks = bot.findBlocks({
      matching: b => b.name === cropName && b.metadata === info.maxAge,
      maxDistance: 32,
      count: 64
    })

    if (matureBlocks.length === 0) continue
    console.log(`[FARM] Tìm thấy ${matureBlocks.length} cây ${cropName} đã chín`)

    for (const pos of matureBlocks) {
      const block = bot.blockAt(pos)
      if (!block || block.name !== cropName || block.metadata !== info.maxAge) continue

      // Pathfind đến ruộng
      try {
        await bot.pathfinder.goto(new goals.GoalBlock(pos.x, pos.y, pos.z))
      } catch {
        continue // Không đến được thì bỏ qua
      }

      // Thu hoạch
      try {
        await bot.dig(block)
        harvested++
        await bot.waitForTicks(2)
      } catch (err) {
        console.log('[FARM] Không thu hoạch được:', err.message)
        continue
      }

      // Trồng lại nếu còn seed
      const seed = bot.inventory.items().find(i => i.name === info.seed)
      if (seed) {
        const farmland = bot.blockAt(pos.offset(0, -1, 0))
        if (farmland && farmland.name === 'farmland') {
          try {
            await bot.equip(seed, 'hand')
            await bot.placeBlock(farmland, new Vec3(0, 1, 0))
            planted++
            await bot.waitForTicks(2)
          } catch {
            // Bỏ qua lỗi đặt hạt giống
          }
        }
      }
    }
  }

  const msg = `🌾 Xong! Thu hoạch: ${harvested} cây | Trồng lại: ${planted} cây.`
  bot.chat(msg)
  console.log(`[FARM] ${msg}`)
}

module.exports = { run }
