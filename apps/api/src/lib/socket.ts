import { Server as SocketServer } from 'socket.io'
import { Server as HttpServer } from 'http'

let io: SocketServer | null = null

export function initSocket(server: HttpServer) {
  io = new SocketServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  })

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id)
    
    socket.on('subscribe', (pipelineId: string) => {
      socket.join(`pipeline:${pipelineId}`)
      console.log(`Client ${socket.id} subscribed to pipeline ${pipelineId}`)
    })
    
    socket.on('unsubscribe', (pipelineId: string) => {
      socket.leave(`pipeline:${pipelineId}`)
    })
    
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id)
    })
  })

  return io
}

export function getIO() {
  if (!io) {
    throw new Error('Socket.io not initialized')
  }
  return io
}

export function emitToPipeline(pipelineId: string, event: string, data: any) {
  if (io) {
    io.to(`pipeline:${pipelineId}`).emit(event, data)
  }
}
