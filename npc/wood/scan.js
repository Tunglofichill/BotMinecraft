function isTreeLog(bot, block) {
  if (!block || !block.name.endsWith('_log')) return false

  const pos = block.position
  const around = [
    [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]
  ]

  return around.some(([x,y,z]) => {
    const b = bot.blockAt(pos.offset(x,y,z))
    return b && b.name.endsWith('_leaves')
  })
}

function findNearbyLog(bot, radius = 1, yOffset = 0) {
  const base = bot.entity.position.floored()

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dz = -radius; dz <= radius; dz++) {
      const pos = base.offset(dx, yOffset, dz)

      for (let dy = 0; dy <= 2; dy++) {
        const block = bot.blockAt(pos.offset(0, dy, 0))
        if (isTreeLog(bot, block)) return block
      }
    }
  }
  return null
}


module.exports = { findNearbyLog }
console.log('[MC] Scan ready')