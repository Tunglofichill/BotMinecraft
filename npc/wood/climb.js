const { Vec3 } = require('vec3')

async function climbUp(bot, mcData, maxHeight, state) {
  if (state.height >= maxHeight) return false

  const support = bot.blockAt(bot.entity.position.offset(0, -1, 0))
  if (!support) return false

  const block = bot.inventory.items()
    .find(i => ['dirt','cobblestone','oak_planks'].includes(i.name))

  if (!block) {
    bot.chat('Hết block để leo')
    return false
  }

  await bot.equip(block, 'hand')
  try {
  await bot.placeBlock(support, new Vec3(0, 1, 0))
} catch (err) {
  // ignore blockUpdate timeout (server lag)
}

  state.placed.push(block.name)
  state.height++
  await bot.waitForTicks(5)
  return true
}

module.exports = { climbUp }
console.log('[MC] climb ready')