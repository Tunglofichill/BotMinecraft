const { goals } = require('mineflayer-pathfinder')
const { findNearbyLog, findLogInRadius } = require('./scan')
const { chopLog } = require('./chop')
const { climbUp } = require('./climb')
const { cleanup } = require('./cleanup')

const MAX_HEIGHT = 7
const MAX_STEPS  = 30
const FIND_RADIUS = 20 // radius tìm cây (tăng từ 1 lên 20)

/**
 * Đốn cây tự động: tìm cây trong radius 20, pathfind đến, rồi chặt từ gốc đến ngọn
 * @param {import('mineflayer').Bot} bot
 * @param {object} mcData
 */
async function run(bot, mcData) {
  bot.chat('🌳 Đang tìm cây...')
  console.log('[WOOD] Bắt đầu tìm cây')

  const state = {
    height:  0,
    placed:  [],
    chopped: new Set()
  }

  // ── BƯỚC 1: Tìm log trong radius rộng ──
  const distantLog = findLogInRadius(bot, FIND_RADIUS)

  if (!distantLog) {
    bot.chat('❌ Không tìm thấy cây nào trong vòng 20 block!')
    console.log('[WOOD] Không có cây gần đây')
    return
  }

  // ── BƯỚC 2: Pathfind đến gốc cây ──
  bot.chat(`🌳 Tìm thấy cây, đang đi đến...`)
  try {
    await bot.pathfinder.goto(
      new goals.GoalBlock(
        distantLog.position.x,
        distantLog.position.y,
        distantLog.position.z
      )
    )
  } catch (err) {
    console.log('[WOOD] Không thể đến cây:', err.message)
    bot.chat('⚠️ Không thể đến cây này!')
    return
  }

  bot.chat('NPC bắt đầu đốn cây 🌳')

  // ── BƯỚC 3: Chặt từ gốc lên ngọn ──
  let steps = 0

  while (steps < MAX_STEPS) {
    steps++

    const log = (
      findNearbyLog(bot, 1, 0) ||
      findNearbyLog(bot, 1, 1)
    )

    if (!log) {
      bot.chat('✅ Không còn gỗ quanh đây — cây đã hết.')
      break
    }

    const key = `${log.position.x},${log.position.y},${log.position.z}`
    if (state.chopped.has(key)) break

    state.chopped.add(key)

    const ok = await chopLog(bot, log)
    if (!ok) {
      bot.chat('⚠️ Chặt gỗ thất bại — dừng.')
      break
    }

    // Thử leo lên nếu còn gỗ phía trên
    const climbed = await climbUp(bot, mcData, MAX_HEIGHT, state)
    if (!climbed) continue
  }

  // ── BƯỚC 4: Xuống đất và dọn block đã đặt ──
  await cleanup(bot, state)
  bot.chat('NPC đốn cây xong 🌲')
  console.log('[WOOD] Hoàn thành')
}

module.exports = { run }
