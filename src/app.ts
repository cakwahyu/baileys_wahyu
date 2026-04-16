import dotenv from 'dotenv'
import express, { Express, Request, Response, NextFunction } from 'express'
import { createServer } from "http"
import helmet from 'helmet'
import fs from 'fs'
import { startConnection } from './models/whatsapp'
import logger from './lib/logger'
import * as middlewares from './middlewares'
import v1 from './api/v1';
import logs from './api/logs';

dotenv.config();

const app: Express = express();
const port = process.env.PORT;
const server = createServer(app)

/**
 * SOCKET.IO
 */
import { Server, ServerOptions } from "socket.io";
import { CorsOptions } from 'cors';
interface corsOptions extends CorsOptions {
  origins: (string | undefined)[];
  method: (string | undefined)[];
}
const options: corsOptions = {
  origins: [process.env.ORIGIN, "https://wa.ndalu.id"],
  method: ['GET','POST']
};
const io = new Server(server, {
  cors: options
});
io.setMaxListeners(0)

io.on("connect", (socket) => {
  socket.on("join", (token) => {
    const rooms = io.sockets.adapter.rooms
    if ( rooms.has(token) ) {
      console.log(`Client already in room: ${token}`)
      socket.emit("join", `Socket is already connected`)
    } else {
      console.log(`Client join to room: ${token}`)
      socket.join(token)
      socket.emit("join", `Your socket is connected`)
    }
  });

  socket.emit('leave', (token:string) => {
    logger.debug(`Client leaving to room: ${token}`);
    socket.leave(token)
  })

  socket.on("disconnect", () => {
    logger.debug(`disconnect ${socket.id}`);
  });
});

// middleware
app.use( (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  req.io = io
  next()
})

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "script-src": ["'self'"],
        "img-src": ["'self' data: blob: https://pps.whatsapp.net"]
      },
    },
  })
);

app.use(helmet())
app.disable('x-powered-by')

app.use(express.json())
app.use(express.static('public'))

app.get('/', (req, res) => {
  res.sendFile('public/index.html');
})

app.use(middlewares.auth)

app.use('/api/v1/', v1);
app.use('/api/logs/', logs);

app.use(middlewares.notFound);
app.use(middlewares.errorHandler);

const files = fs.readdirSync('credentials')
// console.log(files)
console.log(`+ Auto start connection is: ${process.env.AUTOSTART}`)
console.log(`${files.length} credential${files.length > 0 ? 's' : ''} can be start`)
if ( process.env.AUTOSTART == 'true' ) {
  for ( let i = 0; i < files.length; i++ ) {
    startConnection(files[i], io)
  }
}

export default server;