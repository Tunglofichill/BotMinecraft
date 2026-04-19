const { goals } = require('mineflayer-pathfinder')

/**
 * Đi đến một player theo tên
 * @param {import('mineflayer').Bot} bot
 * @param {string} playerName
 */
async function gotoPlayer(bot, playerName) {
  const player = bot.players[playerName]

  if (!player || !player.entity) {
    bot.chat(`❗ Không thấy player "${playerName}" trên server.`)
    return
  }

  // Follow liên tục (goal cập nhật khi player di chuyển)
  bot.pathfinder.setGoal(new goals.GoalFollow(player.entity, 2), true)
  bot.chat(`👣 Đang đi theo ${playerName}...`)
}

/**
 * Di chuyển đến tọa độ cụ thể
 * @param {import('mineflayer').Bot} bot
 * @param {number} x
 * @param {number} y
 * @param {number} z
 */
async function gotoCoords(bot, x, y, z) {
  const goal = new goals.GoalBlock(Math.floor(x), Math.floor(y), Math.floor(z))
  bot.pathfinder.setGoal(goal)
  bot.chat(`🧭 Đang đi đến (${Math.floor(x)}, ${Math.floor(y)}, ${Math.floor(z)})...`)

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      bot.removeListener('goal_reached', onReach)
      bot.removeListener('path_stop', onStop)
      resolve() // timeout = coi như xong (có thể bị block)
    }, 30000)

    const onReach = () => {
      clearTimeout(timeout)
      bot.removeListener('path_stop', onStop)
      bot.chat('✅ Đã đến nơi!')
      resolve()
    }

    const onStop = () => {
      clearTimeout(timeout)
      bot.removeListener('goal_reached', onReach)
      resolve()
    }

    bot.once('goal_reached', onReach)
    bot.once('path_stop', onStop)
  })
}

/**
 * Dừng mọi di chuyển
 * @param {import('mineflayer').Bot} bot
 */
function stopMovement(bot) {
  try {
    bot.pathfinder.setGoal(null)
  } catch {}
}

module.exports = { gotoPlayer, gotoCoords, stopMovement }
