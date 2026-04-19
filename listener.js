const WebSocket = require('ws')

const wss = new WebSocket.Server({ port: 8765 })

wss.on('connection', ws => {
  console.log('[NODE] Python connected')

  ws.on('message', msg => {
    console.log('[NODE] received:', msg.toString())
  })
})

console.log('[NODE] listening on 8765')
 