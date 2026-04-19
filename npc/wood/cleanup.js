async function cleanup(bot, state) {
  bot.chat('Xuống đất và dọn block')

  while (state.height > 0) {
    const below = bot.blockAt(bot.entity.position.offset(0,-1,0))
    if (!below) break

    await bot.dig(below)
    state.height--
    await bot.waitForTicks(5)
  }
}

module.exports = { cleanup }
console.log('[MC] cleanup ready')