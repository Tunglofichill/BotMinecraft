async function chopLog(bot, block) {
  try {
    await bot.dig(block)
    return true
  } catch {
    return false
  }
}

module.exports = { chopLog }
console.log('[MC] chop ready')