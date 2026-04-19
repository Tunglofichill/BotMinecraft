const mineflayer = require('mineflayer')
const WebSocket = require('ws')
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')

// ======================
// CONFIG — Chỉnh ở đây nếu đổi server
// ======================
const MC_HOST     = 'TestMCCD.aternos.me'
const MC_PORT     = 39774
const MC_USERNAME = 'DiscordBot'

// ======================
// NPC MODULES
// ======================
const woodCommand   = require('./npc/wood')
const miningCommand = require('./npc/mining')
const farmCommand   = require('./npc/farming')
const defendModule  = require('./npc/defend')
const statusModule  = require('./npc/status')
const movement      = require('./npc/movement')
const inventory     = require('./npc/inventory')

// ======================
// WEBSOCKET SERVER (nhận lệnh từ Discord)
// ======================
const wss = new WebSocket.Server({ port: 8765 })
console.log('[WS] WebSocket server đang chạy trên port 8765')

function broadcast(data) {
  const msg = JSON.stringify(data)
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg)
    }
  })
}

// ======================
// BOT INSTANCE
// ======================
let bot = null
let mcData = null

function createBot() {
  // Cleanup bot cũ nếu có
  if (bot) {
    try { bot.removeAllListeners(); bot.quit() } catch {}
  }

  console.log(`[MC] Đang kết nối đến ${MC_HOST}:${MC_PORT} với tên ${MC_USERNAME}...`)

  bot = mineflayer.createBot({
    host: MC_HOST,
    port: MC_PORT,
    username: MC_USERNAME,
    auth: 'offline',
    version: false // tự detect version
  })

  bot.loadPlugin(pathfinder)

  // ── SPAWN ──
  bot.once('spawn', () => {
    mcData = require('minecraft-data')(bot.version)
    const movements = new Movements(bot, mcData)
    bot.pathfinder.setMovements(movements)
    console.log(`[MC] ✅ Bot đã vào server! (Minecraft ${bot.version})`)
    broadcast({ event: 'spawn', msg: `✅ Bot đã vào server! (${bot.version})` })
  })

  // ── CHAT LISTENER → parse lệnh từ Minecraft chat ──
  bot.on('chat', (username, message) => {
    if (username === bot.username) return

    console.log(`[MC CHAT] <${username}> ${message}`)
    broadcast({ event: 'chat', username, message })

    // Lệnh bắt đầu bằng '!' thì xử lý
    if (message.startsWith('!')) {
      const cmdLine = message.slice(1).trim()
      handleMCCommand(bot, username, cmdLine).catch(err => {
        console.error('[CMD ERR]', err.message)
      })
    }
  })

  // ── EVENTS ──
  bot.on('death', () => {
    console.log('[MC] 💀 Bot đã chết!')
    broadcast({ event: 'death', msg: '💀 Bot đã chết và đang respawn...' })
  })

  bot.on('health', () => {
    if (bot.health <= 5) {
      broadcast({ event: 'low_health', hp: Math.round(bot.health), food: Math.round(bot.food) })
    }
  })

  bot.on('kicked', (reason) => {
    const r = typeof reason === 'string' ? reason : JSON.stringify(reason)
    console.log('[MC] 🚫 Bot bị kick:', r)
    broadcast({ event: 'kicked', reason: r })
    console.log('[MC] Reconnect sau 5 giây...')
    setTimeout(createBot, 5000)
  })

  bot.on('error', (err) => {
    console.log('[MC] ❌ Lỗi:', err.message)
    setTimeout(createBot, 5000)
  })

  bot.on('end', () => {
    console.log('[MC] 🔌 Mất kết nối, đang reconnect sau 5 giây...')
    broadcast({ event: 'disconnected', msg: '🔌 Bot mất kết nối, đang reconnect...' })
    setTimeout(createBot, 5000)
  })
}

// ======================
// XỬ LÝ LỆNH TỪ MINECRAFT CHAT
// ======================
async function handleMCCommand(bot, username, cmdLine) {
  const parts = cmdLine.split(' ')
  const cmd   = parts[0].toLowerCase()
  const args  = parts.slice(1)

  console.log(`[CMD] ${username}: !${cmd} ${args.join(' ')}`)

  switch (cmd) {
    case 'say':
      bot.chat(args.join(' '))
      break

    case 'follow':
      await movement.gotoPlayer(bot, args[0] || username)
      break

    case 'stop':
      movement.stopMovement(bot)
      bot.chat('⛔ Đã dừng lại.')
      broadcast({ event: 'info', msg: `${username} ra lệnh dừng` })
      break

    case 'wood':
      bot.chat('🌳 Đang đi đốn cây...')
      await woodCommand.run(bot, mcData)
      break

    case 'mine':
      bot.chat('⛏️ Đang đi đào khoáng...')
      await miningCommand.run(bot, mcData)
      break

    case 'farm':
      bot.chat('🌾 Đang đi thu hoạch...')
      await farmCommand.run(bot, mcData)
      break

    case 'eat':
      await eatFood(bot)
      break

    case 'defend':
      if (args[0] === 'off') {
        defendModule.stop(bot)
        bot.chat('🛡️ Đã tắt chế độ phòng thủ.')
      } else {
        defendModule.start(bot)
        bot.chat('⚔️ Đã bật chế độ phòng thủ!')
      }
      break

    case 'status': {
      const s = statusModule.getStatus(bot)
      bot.chat(statusModule.formatStatus(bot))
      broadcast({ event: 'status', ...s })
      break
    }

    case 'goto':
      if (args.length < 3) {
        bot.chat('❗ Dùng: !goto <x> <y> <z>')
        return
      }
      await movement.gotoCoords(bot, parseFloat(args[0]), parseFloat(args[1]), parseFloat(args[2]))
      break

    case 'help':
      bot.chat('📋 Lệnh: !follow !stop !wood !mine !farm !eat !defend [off] !status !goto x y z !say')
      break

    default:
      bot.chat(`❓ Không biết lệnh: !${cmd}  Dùng !help`)
  }
}

// ======================
// HÀM ĂN THỨC ĂN
// ======================
async function eatFood(bot) {
  const food = inventory.getBestFood(bot)
  if (!food) {
    bot.chat('😢 Không có đồ ăn trong túi!')
    return
  }
  try {
    await bot.equip(food, 'hand')
    await bot.consume()
    bot.chat(`🍗 Đã ăn ${food.name}.`)
  } catch (err) {
    bot.chat(`Không ăn được: ${err.message}`)
  }
}

// ======================
// WEBSOCKET — nhận lệnh từ discord_bot.py
// ======================
wss.on('connection', ws => {
  console.log('[WS] Discord bot đã kết nối')

  ws.on('message', async (msg) => {
    let data
    try { data = JSON.parse(msg) } catch { return }

    if (!bot || !bot.entity) {
      ws.send(JSON.stringify({ event: 'error', msg: 'Bot chưa spawn trong game!' }))
      return
    }

    const { cmd } = data

    switch (cmd) {
      case 'say':
        if (data.text) bot.chat(data.text)
        break

      case 'follow':
        await movement.gotoPlayer(bot, data.player)
        break

      case 'stop':
        movement.stopMovement(bot)
        bot.chat('⛔ Đã dừng.')
        break

      case 'wood':
        await woodCommand.run(bot, mcData)
        break

      case 'mine':
        await miningCommand.run(bot, mcData)
        break

      case 'farm':
        await farmCommand.run(bot, mcData)
        break

      case 'eat':
        await eatFood(bot)
        break

      case 'defend':
        data.on ? defendModule.start(bot) : defendModule.stop(bot)
        break

      case 'status': {
        const s = statusModule.getStatus(bot)
        ws.send(JSON.stringify({ event: 'status', ...s }))
        break
      }

      case 'goto':
        await movement.gotoCoords(bot, data.x, data.y, data.z)
        break

      case 'ping':
        ws.send(JSON.stringify({ event: 'pong', online: !!bot?.entity }))
        break

      default:
        bot.chat(`❓ Lệnh không xác định: ${cmd}`)
    }
  })

  ws.on('close', () => console.log('[WS] Discord bot ngắt kết nối'))
})

// ======================
// KHỞI ĐỘNG
// ======================
createBot()