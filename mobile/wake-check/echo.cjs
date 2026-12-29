/* FOR .github/workflows/wake-check.yml ONLY: the computer at the other end of the stand-in's socket. It answers what it is sent. */
const { WebSocketServer } = require('../node_modules/ws')
const server = new WebSocketServer({ port: 8787, host: '0.0.0.0' })
server.on('connection', (s) => {
  console.log('joined')
  s.on('message', (m) => s.send(String(m)))
  s.on('close', () => console.log('left'))
  s.on('error', () => {})
})
