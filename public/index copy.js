let my_api_key = null
let my_id = null
const socket = io();

// element
const start = document.querySelector('#start')
const input = document.querySelector('#api_key')
const buttonSubmit = document.querySelector('#start-button')
const img = document.querySelector('#qrcode')
const socketMessage = document.querySelector('#socket-message')
const socketError = document.querySelector('#socket-error')
const sendMessage = document.querySelector('#send-message')

async function my_profile_picture(id) {
    if ( !id || !my_id ) return
    socketMessage.innerHTML = 'memeriksa profile whatsapp'
    if ( id ) {
        var id = id
    } else {
        const jid = my_id.split(':')
        const personGroup = my_id.split('@')
        var id = jid[0]+"@"+personGroup[1]
    }
    const req = await fetch('/api/v1/whatsapp/ppurl', {
        method: 'POST', headers: {
            'authorization': 'bearer '+my_api_key,
            'content-type': 'application/json'
        }, body: JSON.stringify({jid: id, hires: true})
    })
    try {
        const res = await req.json()
        if ( isValidURL(res.ppurl) ) {
            socketError.style.display = "none"
            socketMessage.innerHTML = 'Menampilkan profile Whatsapp :'+(id.split('@')[0])
            sendMessage.style.display = "block"
            img.src = res.ppurl
        } else {
            socketMessage.style.display = "none"
            socketError.innerHTML = (res.ppurl+"\nNamun anda dapat mencoba berkirim pesan").replace(/(?:\r\n|\r|\n)/gi,'<br />')
            socketError.style.display = "block"
            img.src = '/loading.png'
        }
    } catch (error) {
        console.log(error)
        socketMessage.style.display = 'none'
        socketError.style.display = 'block'
        socketError.innerHTML = req.status+" - "+req.statusText
        img.src = '/error.png'
    }
}

function isValidURL(url) {
    try {
        var urlObj = new URL(url);
        return true;
    } catch (e) {
       return false;
    }
}

start.addEventListener('submit', async(e) => {
    socketMessage.style.display = 'block'
    socketMessage.innerHTML = 'Initialize .. ..'
    socketError.style.display = "none"
    socketError.innerHTML = ''
    img.src = "/loading.png"
    e.preventDefault()
    const formData = new FormData(start)
    const api_key = formData.get('api_key')
    if ( !api_key ) return
    my_api_key = api_key
    socket.emit('join', api_key)
    input.disabled = true
    buttonSubmit.disabled = true
    // xxPvGOOwiJtNkwinHgQpoBeCCMQqx0z1
    const req = await fetch('/api/v1/whatsapp', {
        method: 'GET', headers: {
            'authorization': 'bearer '+api_key
        },
    })
    try {
        const res = await req.json()
        console.log(res)
        if ( req.status !== 200 ) {
                // message
                socketMessage.style.disabled = "none"
                socketError.innerHTML = req.status+" - "+req.statusText
                socketError.style.display = 'block'
                // input
                input.disabled = false
                buttonSubmit.disabled = false
                img.src = '/error.png'
        } else {
            if ( res.url ) {
                // message
                socketMessage.innerHTML = res?.message || 'Please wait'
                socketMessage.style.display = 'block'
                socketError.style.display = 'none'
                // input
                input.disabled = true
                buttonSubmit.disabled = true
                img.src = res.url
            } else if ( res.id || res.user ) {
                // message
                if ( res.user ) {
                    console.log(res.user)
                    const jid = res.user.id.split(':')
                    const personGroup = res.user.id.split('@')
                    my_id = jid[0]+"@"+personGroup[1]
                    var name = res.user.name
                } else {
                    const jid = res.id.split(':')
                    const personGroup = res.id.split('@')
                    my_id = jid[0]+"@"+personGroup[1]
                    var name = res.name || my_id
                }
                console.log(`Selamat datang ${name}, tunggu sejenak untuk kami melakukan pengecek'an koneksi`)
                socketMessage.innerHTML = `Selamat datang ${name}, tunggu sejenak untuk kami melakukan pengecek'an koneksi`
                socketMessage.style.display = 'block'
                socketError.style.display = 'none'
                // input
                input.disabled = true
                buttonSubmit.disabled = true
                img.src = '/loading.png'
                // send message
                sendMessage.style.display = "block"
                setTimeout(async () => {
                    await my_profile_picture()
                }, 5_000)
            }
        }
    } catch (error) {
        console.log(req.status+' - '+req.statusText)
        // message
        socketError.innerHTML = req.status+' - '+req.statusText
        socketError.style.display = "block"
        // input
        input.disabled = false
        buttonSubmit.disabled = false
        
    }
})

sendMessage.addEventListener('submit', async(e) => {
    e.preventDefault()
    const formData = new FormData(sendMessage)
    const target = formData.get('target')
    const message = formData.get('message')
    if ( !target || target == '' || !message || message == '' ) return
    const dataPost = { jid: target+'@s.whatsapp.net', text: message }
    sendMessage.style.display = "none"
    socketMessage.style.display = "block"
    socketMessage.innerHTML = (`Melakukan pengecek'an nomor ${target}, mungkin memerlukan waktu lama jika nomor anda tidak sesuai dengan format`).replace(/(?:\r\n|\r|\n)/gi, '<br />')
    const req = await fetch('/api/v1/whatsapp/send-message', {
        method: 'POST', headers: {
            'authorization': 'bearer '+my_api_key,
            'content-type': 'application/json'
        }, body: JSON.stringify(dataPost)
    })
    try {
        const res = await req.json()
        console.log(res)
        if ( req.status == 200 ) {
            if ( typeof res.sentMsg.message === 'object' ) {
                var messageText = "Berhasil mengirim pesan ke "+target
                my_profile_picture(dataPost.jid)
            } else {
                var messageText = res.sentMsg || req.status+' - '+req.statusText
            }
            socketMessage.innerHTML = messageText
            socketMessage.style.display = "block"
            socketError.style.display = "none"
        } else {
            if ( typeof res.sentMsg.message === 'object' ) {
                var messageText = "Gagal mengirim pesan ke "+target
            } else {
                var messageText = res.sentMsg || req.status+' - '+req.statusText
            }
            socketError.innerHTML = messageText
            socketMessage.style.display = "none"
            socketError.style.display = "block"
        }
        sendMessage.style.display = "block"
    } catch (error) {
        console.log(error)
        socketMessage.style.display = "none"
        socketError.style.display = "block"
        socketError.innerHTML = req.status+" - "+req.statusText
        sendMessage.style.display = "block"
    }
})

document.addEventListener('DOMContentLoaded', () => {
    start.style.display = "block"
})

socket.on('join', data => {
    console.log({type: 'join', data})
    socketMessage.innerHTML = data.message
    socketMessage.display = "block"
    socketError.display = "none"
})

socket.on('qr', data => {
    img.src = data.url
    // message
    socketMessage.display = "block"
    socketMessage.innerHTML = data.message
    socketError.display = "none"

    console.log({type: 'qr', data})
})

socket.on('connection', data => {
    console.log(data)
    img.src = '/loading.png'
    socketMessage.innerHTML = data.message
    socketMessage.display = "block"
    if ( data?.error ) {
        // message
        socketError.innerHTML = data?.error
        socketError.style.display = "block"
        img.src = "/error.png"
        //input
        buttonSubmit.disabled = false
        input.disabled = false
    } else {
        socketError.innerHTML = ''
        socketError.display = "none"
    }
    if ( data.user ) {
        const jid = data.user.id.split(':')
        const personGroup = data.user.id.split('@')
        my_id = jid[0]+"@"+personGroup[1]
    }
    if ( data.open ) {
        console.log('Memeriksa koneksi anda : '+my_id)
        input.disabled = true
        buttonSubmit.disabled = true
        setTimeout(async () => {
            await my_profile_picture()
        }, 5_000)
        socketError.style.display = "none"
        sendMessage.style.display = "block"
    } else {
        input.disabled = false
        buttonSubmit.disabled = false
    }
    if ( data.loggedOut ) {
        socket.emit('leave', data?.token)
    }
})

socket.on('isOnWhatsapp', data => {
    console.log(data)
})

/** socket.on('messages.upsert', data => {
    data.messages.map( x => {
        let messageText, text, messageType
        messageType = Object.keys(x.message)[0]
        if ( messageType === 'extendedTextMessage' ) {
            text = x.message.extendedTextMessage.text
        } else if (messageType === 'conversation') {
            text = x.message.conversation
        } else if (messageType === 'imageMessage') {
            text = x.message.imageMessage.caption
        } else if (messageType === 'audioMessage') {
            text = x.message.audioMessage.caption
        } else if (messageType === 'documentMessage') {
            text = x.message.documentMessage.caption
        } else {
            text = x.message.pushName
        }
        if ( x.key.fromMe ) {
            messageText = `mengirim pesan ke ${x.key.remoteJid}`
        } else {
            messageText = `XX menerima pesan dari\nNomor: ${x.key.remoteJid}\nNama: ${x.pushName}`
			 
			const dataPost = { jid:x.key.remoteJid, text: 'ISI : ' + x.message.conversation }
			const req = fetch('/api/v1/whatsapp/send-message', {
				method: 'POST', headers: {
					'authorization': 'bearer '+my_api_key,
					'content-type': 'application/json'
				}, body: JSON.stringify(dataPost)
			})
	
        }
		


        messageText += "\n\n\""+text+"\""
        socketMessage.innerHTML = messageText.replace(/(?:\r\n|\r|\n)/gi,'<br />')
        socketMessage.style.display = "block"
        console.log(data)
		

    })
})



socket.on('messages.upsert', async data => {   // ← ubah jadi async
    data.messages.map(async x => {             // ← map juga pakai async
        let messageText, text, messageType;
        messageType = Object.keys(x.message)[0];

        if (messageType === 'extendedTextMessage') {
            text = x.message.extendedTextMessage.text;
        } else if (messageType === 'conversation') {
            text = x.message.conversation;
        } else if (messageType === 'imageMessage') {
            text = x.message.imageMessage.caption;
        } else if (messageType === 'audioMessage') {
            text = x.message.audioMessage.caption;
        } else if (messageType === 'documentMessage') {
            text = x.message.documentMessage.caption;
        } else {
            text = x.message.pushName;
        }

        if (x.key.fromMe) {
            messageText = `mengirim pesan ke ${x.key.remoteJid}`;
        } else {
            messageText = `XX menerima pesan dari\nNomor: ${x.key.remoteJid}\nNama: ${x.pushName}`;

            const dataPost = {
                jid: x.key.remoteJid,
                text: 'ISI : ' + (x.message.conversation || text)
            };

            const req = await fetch('/api/v1/whatsapp/send-message', {    // ← pakai await
                method: 'POST',
                headers: {
                    'authorization': 'bearer ' + my_api_key,
                    'content-type': 'application/json'
                },
                body: JSON.stringify(dataPost)
            });

            const result = await req.json();    // ← jika backend kirim response JSON
            console.log('Respon backend:', result);
        }

        messageText += "\n\n\"" + text + "\"";
        socketMessage.innerHTML = messageText.replace(/(?:\r\n|\r|\n)/gi, '<br />');
        socketMessage.style.display = "block";
        console.log(data);
    });
});
*/

socket.on('messages.upsert', async data => {   // pastikan async di event handler
    for (const x of data.messages) {
        let messageText, text = '', messageType;
        messageType = Object.keys(x.message)[0];

        if (messageType === 'extendedTextMessage') {
            text = x.message.extendedTextMessage.text;
        } else if (messageType === 'conversation') {
            text = x.message.conversation;
        } else if (messageType === 'imageMessage') {
            text = x.message.imageMessage.caption;
        } else if (messageType === 'audioMessage') {
            text = x.message.audioMessage.caption;
        } else if (messageType === 'documentMessage') {
            text = x.message.documentMessage.caption;
        } else {
            text = x.message.pushName || '[Pesan Tidak Dikenali]';
        }

        if (x.key.fromMe) {
            messageText = `mengirim pesan ke ${x.key.remoteJid}`;
        } else {
            messageText = `XX menerima pesan dari\nNomor: ${x.key.remoteJid}\nNama: ${x.pushName}`;

            /*const dataPost = {
                //jid: x.key.remoteJid,
                //text: 'ISI : ' + (x.message.conversation || text)
				jid: x.key.remoteJid,
				type: 'button',
				text: 'Silakan pilih:',
				buttons: [
					{ id: 'btn_1', label: 'Tombol 1' },
					{ id: 'btn_2', label: 'Tombol 2' }
				]				
            };

            try {
                const req = await fetch('/api/v1/whatsapp/send-message', {
                    method: 'POST',
                    headers: {
                        'authorization': 'bearer ' + my_api_key,
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify(dataPost)
                });

                const result = await req.json();
                console.log('Respon backend:', result);

            } catch (error) {
                console.error('Gagal kirim fetch:', error);
            }*/
        }

        messageText += `\n\n"${text}"`;
        socketMessage.innerHTML = messageText.replace(/(?:\r\n|\r|\n)/gi, '<br />');
        socketMessage.style.display = "block";

        console.log(data);
    }
});

socket.on('messages.update', data => {
    console.log(data)
})

socket.on('ppurl', data => {
    console.log({
        event: 'ppurl',
        data
    })
})

socket.on('status', data => {
    console.log({
        event: 'status',
        data
    })
})

socket.on('events.call', data => {
    console.log({
        event: 'events.call',
        data
    })
})

socket.on('messaging-history.set', data => {
    console.log({
        event: 'messaging-history.set',
        data
    })
})

socket.on('messages.upsert', data => {
    console.log({
        event: 'messages.upsert',
        messages: data.messages
    })
})

socket.on('chats.update', data => {
    console.log({
        event: 'chats.update',
        data: data
    })
})

socket.on('contacts.update', data => {
    console.log({
        event: 'contacts.update',
        data
    })
})

socket.on('chats.delete', data => {
    console.log({
        event: 'chats.delete',
        data
    })
})

socket.on('presence.update', data => {
    console.log(data)
})