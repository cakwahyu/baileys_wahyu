import pino, { Logger } from 'pino';
import pretty from 'pino-pretty';
import * as rfs from 'rotating-file-stream';

// Create a rotating write stream using rotating-file-stream
const fileStream = rfs.createStream('logger.log', {
  size: '10M', // Maximum file size before rotation (e.g., 10M for 10MB)
  interval: '1h', // Rotate files every hour
  compress: 'gzip', // Compress rotated files with gzip
  path: 'logs', // Directory to store log files
});

const prettyOptions = {
  colorize: true,
  translateTime: 'yyyy-dd-mm, h:MM:ss TT',
  ignore: 'hostname,pid',
  levelFirst: true
};

const streams: any = [
  { stream: fileStream },
  { stream: pretty(prettyOptions) },
];

interface CustomLogger extends Logger {
  fatal: pino.LogFn;
  error: pino.LogFn;
  warn: pino.LogFn;
  info: pino.LogFn;
  debug: pino.LogFn;
  trace: pino.LogFn;
}

// Create a Pino logger with the file stream
const fileLogger = pino({
  base: null,
}, pino.multistream(streams));

// Create a Pino logger with pretty formatting for the console output
const consoleLogger = pino(pretty(prettyOptions));

const logger: CustomLogger = Object.assign(fileLogger, {
  fatal: fileLogger.fatal.bind(fileLogger),
  error: fileLogger.error.bind(fileLogger),
  warn: fileLogger.warn.bind(fileLogger),
  info: fileLogger.info.bind(fileLogger),
  debug: fileLogger.debug.bind(fileLogger),
  trace: fileLogger.trace.bind(fileLogger),
});

export default logger;