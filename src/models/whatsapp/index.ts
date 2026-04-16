import QRCode from 'qrcode'
import P, { DestinationStream, Logger } from 'pino'
import { formatInputJam } from '../../helper/formatIndo'

import { Boom } from '@hapi/boom'
import NodeCache from 'node-cache'
import readline from 'readline'
// import makeWASocket, { AnyMessageContent, delay, DisconnectReason, fetchLatestBaileysVersion, getAggregateVotesInPollMessage, makeCacheableSignalKeyStore, makeInMemoryStore, PHONENUMBER_MCC, proto, useMultiFileAuthState, WAMessageContent, WAMessageKey } from '@whiskeysockets/baileys'
import makeWASocket, {
  AnyMessageContent,
  delay,
  DisconnectReason,
  fetchLatestBaileysVersion,
  getAggregateVotesInPollMessage,
  makeCacheableSignalKeyStore,
  proto,
  useMultiFileAuthState,
  WAMessageContent,
  WAMessageKey
} from '@whiskeysockets/baileys'
import MAIN_LOGGER from '../../lib/logger';
import open from 'open'
import fs from 'fs'
import { ObjectId } from 'mongodb';

const logger = MAIN_LOGGER.child({})
logger.level = 'trace'

const useStore = !process.argv.includes('--no-store')
const doReplies = !process.argv.includes('--no-reply')
const usePairingCode = process.argv.includes('--use-pairing-code')
const useMobile = process.argv.includes('--mobile')

// external map to store retry counts of messages when decryption/encryption fails
// keep this out of the socket itself, so as to prevent a message decryption/encryption loop across socket restarts
const msgRetryCounterCache = new NodeCache()

// Read line interface
const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (text: string) => new Promise<string>((resolve) => rl.question(text, resolve))

let socks: Record<string, any> = {};

const startSock = async(token:string, io:any) => {

	io.to(token).emit('join', {message: `Processing your connection`})
	const { state, saveCreds } = await useMultiFileAuthState('credentials/'+token)
	
	// fetch latest version of Chrome
	let chromeVersion:string
	try {
		const getVersion = await getChromeLates()
		logger.info(getVersion)
		chromeVersion = getVersion.versions[1].version
	} catch (error) {
		chromeVersion = '116.0.5845.179'
	}

	logger.info(`Token: ${token} using Chrome v${chromeVersion}`)

	// fetch latest version of WA Web
	const { version, isLatest } = await fetchLatestBaileysVersion()
	logger.info(`using WA v${version.join('.')}, isLatest: ${isLatest}`)


	const sock = makeWASocket({
		connectTimeoutMs: 60_000,
		keepAliveIntervalMs: 60_000,
		logger: P({ level: 'silent'}),
		version,
		browser: ['Linux', 'Chrome', chromeVersion],
		printQRInTerminal: true,
		emitOwnEvents: true,
		qrTimeout: 30_000,
		auth: {
			creds: state.creds,
			/** caching makes the store faster to send/recv messages */
			keys: makeCacheableSignalKeyStore(state.keys, logger),
		},
		shouldSyncHistoryMessage: (msg: proto.Message.IHistorySyncNotification) => false,
		markOnlineOnConnect: false,
		msgRetryCounterCache,
		syncFullHistory: false,
		generateHighQualityLinkPreview: true,
		getMessage,
	})
	// TAMBAHAN SENDIRI
	sock.ev.on('creds.update', async()=>{
		await saveCreds()
	})
	// TAMBAHAN SENDIRI SETELAH UPDATE KE 6.7.12

	// Pairing code for Web clients
	if(usePairingCode && !sock.authState.creds.registered) {
		if(useMobile) {
			io.to(token).emit('connection', {
				token,
				message: "Cannot use pairing code with mobile api",
				error: "Cannot use pairing code with mobile ap"
			})
			// throw new Error('Cannot use pairing code with mobile api')
		}

		const phoneNumber = await question('Please enter your mobile phone number:\n')
		const code = await sock.requestPairingCode(phoneNumber)
		io.to(token).emit('connection', {
			token,
			message: phoneNumber
		})
		console.log(`Pairing code: ${code}`)
	}

	const sendMessageWTyping = async(msg: AnyMessageContent, jid:string) => {
		await sock.presenceSubscribe(jid)
		await delay(500)

		await sock.sendPresenceUpdate('composing', jid)
		await delay(2000)

		await sock.sendPresenceUpdate('paused', jid)

		await sock.sendMessage(jid, msg)
	}

	// the process function lets you process all events that just occurred
	// efficiently in a batch
	sock.ev.process(
		// events is a map for event name => event data
		async(events:any) => {
			// something about the connection changed
			// maybe it closed, or we received all offline message or connection opened
			if(events['connection.update']) {
				const update = events['connection.update']
				const { connection, lastDisconnect, qr } = update
				// conection close
				if(connection === 'close') {
					// logger.warn({connection, lastDisconnect, qr, DisconnectReason})
					// request time out
					if ( (lastDisconnect?.error as Boom)?.output?.statusCode === 408 ) {
						logger.warn(`Connection TOKEN: ${token} closed. Request Time-out.`)
						logger.warn((lastDisconnect?.error as Boom)?.output)
						io.to(token).emit('connection', {
							token,
							message: "QR refs attempts ended",
							error: "Request Time-out"
						})
						logger.warn(`Deleting existing credential for TOKEN: ${token}`)
						deleteFolderRecursive('credentials/'+token)
						delete socks[token]
						return
					}
					// reconnect if not logged out
					if ((lastDisconnect?.error as Boom)?.output?.statusCode === DisconnectReason.loggedOut) {
						logger.warn(`TOKEN: ${token}. Connection closed. You are logged out.`)
						logger.warn(`Deleting existing credential for TOKEN: ${token}`)
						deleteFolderRecursive('credentials/'+token)
						delete socks[token]
						io.to(token).emit('connection', {
							message: "Connection closed. You are logged out.",
							error: "Credential deleted",
							loggedOut: true,
							token: token
						})
					} else {
						startSock(token, io)
					}
				}
				if (connection === 'open') {
					io.to(token).emit('connection', {
						token,
						open: true,
						message: "Whatsapp connected",
						user: sock.user
					})
					let jid = socks[token]?.user?.id.split(':')
					jid = jid[0]+'@s.whatsapp.net'
					socks[token].qr = null
				}
				// connection qr
				if ( qr ) {
					QRCode.toDataURL(qr, function (err, url) {
						if (err) {
							logger.error(err)
						}
						socks[token].qrcount++
						socks[token].qr = {token, url: url, message: "Qrcode updated, please scann with your Whatsapp Device"}
						logger.warn(`TOKEN: ${token}\nQRCount : ${socks[token].qrcount}`)
						io.to(token).emit('qr', {token, url: url, message: `Qrcode  updated [${socks[token].qrcount}], please scann with your Whatsapp Device`})
					})
				}
			}

			// credentials updated -- save them
			if(events['creds.update']) {
				logger.info(`Credential TOKEN: ${token} update`)
				await saveCreds()
			}

			if(events['labels.association']) {
				logger.info(events['labels.association'])
			}

			if(events['labels.edit']) {
				logger.info(events['labels.edit'])
			}

			// perlu tindakan!
			if(events.call) {
				const event = events.call
				logger.info({
					msg: '+ recv call event',
					event
				})
				io.to(token).emit('events.call', {token, event, message: `Recv call event`})
			}

			// history received
			if(events['messaging-history.set']) {
				const { chats, contacts, messages, isLatest } = events['messaging-history.set']

				logger.info({
					msg: `recv ${chats.length} chats, ${contacts.length} contacts, ${messages.length} messages (isLatest: ${isLatest})`
				})

				if ( !isLatest ) {
					io.to(token).emit('messaging-history.set', {message: `Sync your device, please wait`})
				} else {
					io.to(token).emit('messaging-history.set', {message: `Sync is done, recv ${chats.length} chats, ${contacts.length} contacts, ${messages.length} messages`})
				}
			}

			// received a new message
			// logged
			// if(events['messages.upsert']) {
			// 	logger.info({
			// 		msg: 'messages.upsert'
			// 	})
			// 	const upsert = events['messages.upsert']
			// 	io.to(token).emit('messages.upsert', upsert)
			// }

			if (events['messages.upsert']) {
				const upsert = events['messages.upsert']
				const msg = upsert.messages?.[0]

				if (!msg?.message) return
				if (msg.key.fromMe) return // ⬅️ INI PENTING

				const jid = msg.key.remoteJid

				const text =
					msg.message.conversation ||
					msg.message.extendedTextMessage?.text ||
					msg.message.imageMessage?.caption ||
					msg.message.videoMessage?.caption

				logger.info({
					from: jid,
					text
				})

				switch (text?.toLowerCase()) {
					case 'ping':
						await socks[token].sendMessage(jid, { text: 'pong 🏓' })
						break
					case 'menu':
						await socks[token].sendMessage(jid, { text: '1. Info\n2. Help' })
						break
				}

				io.to(token).emit('messages.upsert', {
					from: jid,
					text,
					raw: msg
				})
			}
	

			// messages updated like status delivered, message deleted etc.
			if(events['messages.update']) {
				logger.info({
					msg: 'messages.update',
				})
				const update = events['messages.update']
				io.to(token).emit('messages.update', update)
			}

			// perlu tindakan!
			if(events['message-receipt.update']) {
				logger.info({
					msg: '+ message-receipt.update'
				})
				const receiptUpdate = events['message-receipt.update']
				io.to(token).emit('message-receipt.update', receiptUpdate)
			}

			// perlu tindakan!
			if(events['messages.reaction']) {
				const messageReaction = events['messages.reaction']
				logger.info({
					msg: '+ messages.reaction',
					messageReaction
				})
				io.to(token).emit('messages.reaction', messageReaction)
			}

			// perlu tindakan!
			if(events['presence.update']) {
				const presenceUpdate = events['presence.update']
				logger.info({
					msg: '+ presence.update',
					presenceUpdate
				})
				io.to(token).emit('presence.update', presenceUpdate)
			}

			// perlu tindakan!
			if(events['chats.update']) {
				logger.info({
					msg: '+ chats.update ssss'
				})
				const chatsUpdate = events['chats.update sss']
				io.to(token).emit('chats.update', chatsUpdate)
			}

			// perubahan contact
			if(events['contacts.update']) {
				for(const contact of events['contacts.update']) {
					if(typeof contact.imgUrl !== 'undefined') {
						const newUrl = contact.imgUrl === null
						? null
						: await sock!.profilePictureUrl(contact.id!).catch(() => null)
						contact.imgUrl = newUrl
						logger.info({
							msg: '+ contacts.update',
							contact
						})
						io.to(token).emit('contacts.update', contact)
					}
				}
			}

			// perlu tindakan
			if(events['chats.delete']) {
				const chatsDelete = events['chats.delete']
				logger.info({
					msg: '+ chats deleted',
					chatsDelete
				})
				io.to(token).emit('chats.delete', chatsDelete)
			}
		}
	)
    
	socks[token] = sock
	socks[token].qrcount = 0
	// return await socks[token]

	async function getMessage(key: WAMessageKey): Promise<WAMessageContent | undefined> {
		return undefined
	}
}

export async function startConnection(token:string, io:any) {
	if ( typeof socks[token] !== 'undefined' ) {
		if ( socks[token].qr !== null ) {
			logger.info('+ Silahkan scan qrcode')
			return socks[token].qr
		}
		if ( typeof socks[token].user !== 'undefined' ) {
			logger.info('+ User ditemukan')
			logger.info(socks[token].user)
			setTimeout(() => {
				io.to(token).emit('connection', {
					token,
					open: true,
					message: "Whatsapp connected",
					user: socks[token].user
				})
			}, 10_000);
			return socks[token].user
		}
		return `Anda sudah terhubung`
	}
    return await startSock(token, io)
}

export async function isOnWhatsapp(token:string, io:any, id: string) {
	try {
		const registered = await socks[token].onWhatsApp(id)
		io.to(token).emit('isOnWhatsapp', registered)
        return registered
    } catch (error) {
		return `Error saat ketersediaan whatsapp pada ${id}, periksa status koneksi whatsapp`
    }
}

export async function ppUrl(token:string, io:any, id: string, hires: boolean | null = null) {
	try {
		if ( hires ) {
			// for low res picture
			var ppUrl = await socks[token].profilePictureUrl(id, 'image')
		} else {
			// for low hi res picture
			var ppUrl = await socks[token].profilePictureUrl(id)
		}
		io.to(token).emit('ppUrl', ppUrl)
		return ppUrl
	} catch (error) {
		logger.error(error)
		return `Error saat memeriksa ppUrl ${id}, periksa status koneksi whatsapp`
	}
}

export async function fetchStatus(token:string, io:any, id: string) {
	try {
		const status = await socks[token].fetchStatus(id)
		io.to(token).emit('status', status)
		return status
	} catch (error) {
		logger.error(error)
		return `Error saat memeriksa status status  ${id}, periksa status koneksi whatsapp`
	}
}

export async function updateProfileStatus(token:string, io:any, status: string) {
	try {
		const updateStatus = await socks[token].updateProfileStatus(status)
		return updateStatus
	} catch (error) {
		logger.error(error)
		return `Error saat melakukan update status, periksa status koneksi whatsapp`
	}
}

export async function sendMessage(
	token:string,
	io:any,
	jid:string,
	text:string,
	quoted:any | null = null,
	media: any | null = null,
	mentions: any | null = null,
	location: any | null = null,
	contacts: any | null = null,
	buttonMessage: any | null = null,
	templateMessage: any | null = null,
	listMessage: any | null = null,
	reactionMessage: any | null = null,
) {
	logger.info(`+ Trying to sending message to ${jid}`)
	try {
		const result = await socks[token].onWhatsApp(jid)

		await socks[token].presenceSubscribe(jid)
		await delay(500)

		await socks[token].sendPresenceUpdate('composing', jid)
		await delay(2000)

		await socks[token].sendPresenceUpdate('paused', jid)
		await delay(2500)

		try {
			if ( media ) {
				let type:string = media.type
				const mime = ["image/jpeg","application/mp4","application/ogg","application/mp3","application/pdf"]
				if ( mime.indexOf(media.mimetype) === -1 ) return "Maaf, kami belum bisa memproses mimetype "+media.mimetype
				try {
					// var sentMsg = await socks[token].sendMessage(jid, { [type]: { url: media.url, mimetype: media.mimetype, fileName: media.fileName }, caption: text || null })
					var sentMsg = await socks[token].sendMessage(jid, { [type]: { url: media.url, mimetype: media.mimetype, fileName: media.fileName }, caption: typeof text === 'string' ? text : ''
 })					
					return sentMsg
				} catch (error:any) {
					logger.error(error)
					logger.error({media})
					return error.message || 'Gagal mengirimkan lampiran'
				}
			} else if ( buttonMessage || templateMessage || listMessage || reactionMessage ) {
				var sentMsg = await socks[token].sendMessage(jid, (buttonMessage || templateMessage || listMessage || reactionMessage))
			} else if ( location ) {
				var sentMsg = await socks[token].sendMessage(jid, { location})
			} else if ( contacts ) {
				var sentMsg = await socks[token].sendMessage(jid, { contacts })
			} else {
				// var sentMsg = await socks[token].sendMessage(jid, { text, mentions }, { quoted: quoted })
				const safeText =
					typeof text === 'string'
						? text
						: text !== undefined && text !== null
							? JSON.stringify(text)
							: ''

				var sentMsg = await socks[token].sendMessage(
					jid,
					{ text: safeText, mentions },
					{ quoted: quoted }
				)
			}
			await socks[token].sendPresenceUpdate('unavailable', jid)
			io.to(token).emit('sentMsg', sentMsg)
			return sentMsg
		} catch (error) {
			logger.error(error)
			return `Error saat mengirim pesan, periksa status koneksi whatsapp`
		}
	} catch (error:any) {
		logger.error(error.message || error)
		if ( error.message == "Cannot read properties of undefined (reading 'onWhatsApp')" ) return 'Tidak terhubung dengan whatsapp'
		return `Error saat melakukan pengecekan nomor ${jid}`
	}
}

async function getChromeLates() {
    const req = await fetch('https://versionhistory.googleapis.com/v1/chrome/platforms/linux/channels/stable/versions')
    const res:any = await req.json()
    return res
}

function deleteFolderRecursive(path:string) {
	if (fs.existsSync(path)) {
		fs.readdirSync(path).forEach((file) => {
			const curPath = `${path}/${file}`;
			if (fs.lstatSync(curPath).isDirectory()) {
				deleteFolderRecursive(curPath);
			} else {
				fs.unlinkSync(curPath);
			}
		});
	
		// Check if the folder is empty after deleting its contents
		const folderContents = fs.readdirSync(path);
		if (folderContents.length === 0) {
			fs.rmdirSync(path);
		} else {
			// logger.error('Folder not empty:', path);
			logger.error(`Folder not empty: ${path}`);
		}
	}
}
