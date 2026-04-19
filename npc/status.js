/**
 * Lấy trạng thái hiện tại của bot
 * @param {import('mineflayer').Bot} bot
 * @returns {object}
 */
function getStatus(bot) {
  const pos  = bot.entity?.position
  const held = bot.heldItem ? bot.heldItem.name : 'tay_không'
  const itemCount = bot.inventory.items().length

  // Thời gian trong game: 0 = bình minh, 6000 = trưa, 12000 = hoàng hôn, 18000 = nửa đêm
  const timeOfDay = bot.time?.timeOfDay ?? 0
  const timeLabel = timeOfDay < 6000  ? '🌅 Bình minh'
                  : timeOfDay < 12000 ? '☀️ Ban ngày'
                  : timeOfDay < 13000 ? '🌇 Hoàng hôn'
                  : '🌙 Ban đêm'

  return {
    hp:        Math.round(bot.health  ?? 0),
    food:      Math.round(bot.food    ?? 0),
    x:         pos ? Math.floor(pos.x) : 0,
    y:         pos ? Math.floor(pos.y) : 0,
    z:         pos ? Math.floor(pos.z) : 0,
    held,
    items:     itemCount,
    time:      timeLabel,
    version:   bot.version ?? '?'
  }
}

/**
 * Format status thành chuỗi chat Minecraft
 */
function formatStatus(bot) {
  const s = getStatus(bot)
  return (
    `❤️ HP: ${s.hp}/20 | 🍗 Food: ${s.food}/20 | ` +
    `📍 (${s.x}, ${s.y}, ${s.z}) | 🗡️ ${s.held} | ` +
    `🎒 ${s.items} items | ${s.time}`
  )
}

module.exports = { getStatus, formatStatus }
