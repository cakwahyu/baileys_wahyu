import express from 'express'
import fs from 'fs'
import emojiToUnicode from '../../lib/emojiToUnicode'
import logger from '../../lib/logger'

const router = express.Router()

const col:string = '`json`'

router.get('/', (req, res) => {

    const { file } = req.query

    const logFilePath = 'logs/'+file+'.json';

    const json1:any = fs.readFileSync('logs/20230604-2112-01-logger.json', 'utf8')
    const json2:any = fs.readFileSync('logs/20230604-2113-01-logger.json', 'utf8')
    const json3:any = fs.readFileSync('logs/logger.json', 'utf8')
    const json4:any = fs.readFileSync(logFilePath, 'utf8')

    let parse1:any = JSON.parse(json1)
    let parse2:any = JSON.parse(json2)
    let parse3:any = JSON.parse(json3)
    let parse4:any = JSON.parse(json4)
    let json = [...parse1, ...parse2, ...parse3, ...parse4]
    // json = JSON.parse(json)
    let messageReaction:any = []
    json.map( (x:any, i:number) => {
        if ( x.messageReaction ) {
            console.log(x.messageReaction)
            messageReaction = [...messageReaction, ...x.messageReaction]
        }
    })
    res.send({messageReaction})

});

export default router