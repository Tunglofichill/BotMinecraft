const { getBestWeapon } = require('./inventory')

// Mob hostile mà bot cần chủ động tấn công
const HOSTILE_MOBS = new Set([
  'zombie', 'skeleton', 'spider', 'cave_spider', 'creeper',
  'witch', 'enderman', 'blaze', 'ghast', 'slime', 'magma_cube',
  'phantom', 'drowned', 'husk', 'stray', 'pillager', 'vindicator',
  'ravager', 'elder_guardian', 'guardian', 'warden', 'piglin_brute'
])

const DETECT_RANGE  = 10  // block — bán kính phát hiện mob
const LOW_HP        = 5   // HP ngưỡng nguy hiểm
const TICK_INTERVAL = 1000 // ms giữa mỗi lần check

let defendIntervalId = null
let isDefending = false

/**
 * Bật chế độ phòng thủ: tự động tấn công mob hostile gần nhất
 * @param {import('mineflayer').Bot} bot
 */
function start(bot) {
  if (isDefending) return // đã bật rồi

  isDefending = true
  console.log('[DEFEND] ⚔️  Bật chế độ phòng thủ')

  defendIntervalId = setInterval(async () => {
    if (!bot || !bot.entity) return

    // Không chiến đấu khi HP quá thấp
    if (bot.health <= LOW_HP) {
      bot.chat('⚠️ HP thấp quá! Rút lui...')
      return
    }

    // Tìm entity hostile gần nhất
    let nearest = null
    let nearestDist = Infinity

    for (const entity of Object.values(bot.entities)) {
      if (!entity || !entity.name) continue
      if (!HOSTILE_MOBS.has(entity.name)) continue

      const dist = bot.entity.position.distanceTo(entity.position)
      if (dist < DETECT_RANGE && dist < nearestDist) {
        nearest = entity
        nearestDist = dist
      }
    }

    if (!nearest) return

    // Equip vũ khí tốt nhất
    const weapon = getBestWeapon(bot)
    if (weapon) {
      try { await bot.equip(weapon, 'hand') } catch {}
    }

    // Tấn công
    try {
      await bot.attack(nearest)
    } catch {}

  }, TICK_INTERVAL)
}

/**
 * Tắt chế độ phòng thủ
 * @param {import('mineflayer').Bot} bot
 */
function stop(bot) {
  if (!isDefending) return

  isDefending = false
  if (defendIntervalId) {
    clearInterval(defendIntervalId)
    defendIntervalId = null
  }
  console.log('[DEFEND] 🛡️  Đã tắt chế độ phòng thủ')
}

module.exports = { start, stop, isDefending: () => isDefending }
