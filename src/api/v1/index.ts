import express from 'express';
import { startConnection, isOnWhatsapp, sendMessage, ppUrl, fetchStatus, updateProfileStatus } from '../../models/whatsapp'
import { validatePhoneNumber } from '../../lib/countryCode'

const router = express.Router();

router.get('/whatsapp', async (req, res) => {
    const instance = await startConnection(req.token, req.io)
    if ( instance ) return res.json(instance)
    res.json({message:`Koneksi anda akan segera diproses`})
});

router.post('/whatsapp/is-on-whatsapp', async (req, res) => {
    interface Body {
        jid:string;
    }
    const { jid } = req.body as Body
    if ( !validatePhoneNumber(jid) ) return res.json({ message: `Nomor "${jid}" tidak valid.\nPastikan menggunakan kode negara dan berakhiran dengan : @s.whatsapp.net(Personal) atau @.g.us(Group)`})
    const onWhatsapp = await isOnWhatsapp(req.token, req.io, jid)
    res.json({ onWhatsapp });
});

router.post('/whatsapp/ppurl', async (req, res) => {
    interface Body {
        jid:string;
        hires:boolean|null;
    }
    const { jid, hires } = req.body as Body
    if ( !validatePhoneNumber(jid) ) return res.json({ message: `Nomor ${jid} tidak valid, pastikan menggunakan kode negara dan berakhiran @s.whatsapp.net atau @.g.us`})
    if ( !jid ) return res.status(400).json({ message: 'Parameter jid harus ditentukan' })
    const ppurl = await ppUrl(req.token, req.io, jid, hires)
    res.json({ ppurl });
});

/* MASTER
router.post('/whatsapp/send-message', async (req, res) => {
    interface Body {
        jid:string;
        text:string;
        quoted: (Object|null),
        media: (Object|null);
        mentions: (Array<string>|null);
        location: ({degreesLatitude:number, degreesLongitude:number}|null);
        contacts: ({vcard:Object|null}|null)[];
        buttonMessage: ({image:Object|null,text:string, footer:string|null, buttons:({buttonId:string, buttonText: {displayText: string}, type:number})[]}|null);
        templateMessage: ({image:Object|null, text:string, footer:string|null,
            templateButtons:
                [{index:number, urlButton: {displayText:string, url:string}},
                {index:number, callButton: {displayText:string,phoneNumber:string}},
                ({indes:number, quickReplyButton: {displayText:string,id:string}}|null)]
        }|null);
        listMessage: ({image:Object|null, text:string, footer:string|null, title:string, buttonText:string, sections: {title:string, rows: {title:string, rowId:string}[]}[]}|null);
        reactionMessage: ({react:{text:string, key:{}}|null, text:string|null}|null);
    }
    const { jid, text, quoted, media, mentions, location, contacts, buttonMessage, templateMessage, listMessage, reactionMessage } = req.body as Body
    if ( quoted && (!jid || !text) ) return res.status(400).json({ message: 'Parameter jid dan text harus ditentukan saat melakukan reply/quoted' })
    if ( !jid ) return res.status(400).json({ message: 'Parameter jid harus ditentukan' })
    const sentMsg = await sendMessage(req.token, req.io, jid, text, quoted, media, mentions, location, contacts, buttonMessage, templateMessage, listMessage, reactionMessage)
    res.json({ sentMsg });
});
*/

router.post('/whatsapp/send-message', async (req, res) => {
    interface Body {
        jid: string;
        text: string;
        quoted: (Object | null);
        media: (Object | null);
        mentions: (Array<string> | null);
        location: ({ degreesLatitude: number, degreesLongitude: number } | null);
        contacts: ({ vcard: Object | null } | null)[];
        buttonMessage: ({
            image: Object | null,
            text: string,
            footer: string | null,
            buttons: ({
                buttonId: string,
                buttonText: { displayText: string },
                type: number
            })[]
        } | null);
        templateMessage: ({
            image: Object | null,
            text: string,
            footer: string | null,
            templateButtons: ({
                index: number,
                urlButton?: { displayText: string, url: string },
                callButton?: { displayText: string, phoneNumber: string },
                quickReplyButton?: { displayText: string, id: string }
            })[]
        } | null);
        listMessage: ({
            image: Object | null,
            text: string,
            footer: string | null,
            title: string,
            buttonText: string,
            sections: { title: string, rows: { title: string, rowId: string }[] }[]
        } | null);
        reactionMessage: ({
            react: { text: string, key: {} } | null,
            text: string | null
        } | null);
    }

    const {
        jid, text, quoted, media, mentions, location,
        contacts, buttonMessage, templateMessage, listMessage, reactionMessage
    } = req.body as Body;

    if (!jid) {
        return res.status(400).json({ message: 'Parameter jid harus ditentukan' });
    }

    let messagePayload: any;

    try {
        if (buttonMessage) {
            messagePayload = {
                text: buttonMessage.text,
                footer: buttonMessage.footer || '',
                buttons: buttonMessage.buttons,
                headerType: 1
            };

        } else if (templateMessage) {
            messagePayload = {
                text: templateMessage.text,
                footer: templateMessage.footer || '',
                templateButtons: templateMessage.templateButtons,
                headerType: 1
            };

        } else if (listMessage) {
            messagePayload = listMessage;

        } else if (reactionMessage) {
            messagePayload = reactionMessage;

        } else {
            messagePayload = {
                text,
                mentions,
                location,
                contacts
            };

            if (media) {
                messagePayload = { ...messagePayload, ...media };
            }
        }

        // const sentMsg = await sendMessage(jid, messagePayload, quoted);
        const sentMsg = await sendMessage(
            req.token,
            req.io,
            jid,
            text,
            quoted,
            media,
            mentions,
            location,
            contacts,
            buttonMessage,
            templateMessage,
            listMessage,
            reactionMessage
        );   

        

        res.json({ sentMsg });

    } catch (error) {
        console.error(error);
        // res.status(500).json({ message: 'Gagal mengirim pesan', error: error.message });
        res.status(500).json({ message: 'Gagal mengirim pesan', error: (error as any).message });
    }
});


router.post('/whatsapp/status', async (req, res) => {
    interface Body {
        jid:string;
    }
    const { jid } = req.body as Body
    if ( !validatePhoneNumber(jid) ) return res.json({ message: `Nomor ${jid} tidak valid, pastikan menggunakan kode negara dan berakhiran @s.whatsapp.net atau @.g.us`})
    if ( !jid ) return res.status(400).json({ message: 'Parameter jid harus ditentukan' })
    const status = await fetchStatus(req.token, req.io, jid)
    res.json({ status });
});

router.post('/whatsapp/update-profile-status', async (req, res) => {
    interface Body {
        text: string;
    }
    const { text } = req.body as Body
    if ( !text ) return res.status(400).json({ message: 'Parameter jid harus ditentukan' })
    const status = await updateProfileStatus(req.token, req.io, text)
    res.json({ status });
});

export default router;