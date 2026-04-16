import fs from 'fs'
const credentialsFolder = fs.existsSync('./credentials')
if ( !credentialsFolder ) {
  fs.mkdirSync('./credentials', { recursive: true })
}

import P from 'pino'
import server from './app'
import logger from './lib/logger'

const port = process.env.PORT || 3000;
server.listen(port, () => {
  /* eslint-disable no-console */
  logger.info(`⚡️[server]: Server is running at ${port}`)
  /* eslint-enable no-console */
});