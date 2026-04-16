# ENV

    PORT=3000

    ORIGIN=http://localhost:3001

    MONGOURI=mongodb://localhost:27017

    AUTOSTART=false

# DB/COLLECTION
    DBNAME
        anything
    COLLECTION
        autoreply
            _id : ObjectId
            key : string
            reply : string
            id_device : ObjectId
        chats
            _id : ObjectId
            id : string
            conversationTimestamp : Int32
            unreadCount : Int32
            id_device : ObjectId
        contacts
            _id : ObjectId
            id : string
            imgUrl : null | string
            id_device : ObjectId
            name : null | string
        devices
            _id : Objectid
            id_device : Int32
            number_device : string
            id_member : Int32
            api_key : string
            api_counter : Int32
            expired_date : Date
            status_device : Int32
            autoreply : Int32
            active_time_start : string ("09:00:00")
            active_time_end : string ("16:00:00")
            default_autoreply : string
        members
            _id : ObjectId
            id_member : Int32
            name_member : string
            email_member : string
            hp_member : string
            username_member : string
            password_member : string
            status_member : Int32
            failed_login_member : Int32
            level_member : string
            reset_time_member : Date
            reset_json_member : any
            activation_code_member : null | Int32
            created_member : Date
        messages
            {Object Messages by WA}

# DAFTAR API

    ALL API need headers Autorization : bearer api_key
    - GET /api/v1/whatsapp
    - POST /api/v1/whatsapp/is-on-whatsapp
        body: {
            !jid: string
        }
    - POST /whatsapp/ppurl
        body: {
            !jid: string
        }
    - POST /api/v1/whatsapp/send-message
        body: {
            !jid: string,
            ?text: string|null;
            ?mentions: (Array<string>|null);
            ?quoted: (Object|null),
            ?location: ({degreesLatitude:number, degreesLongitude:number}|null);
            ?contacts: ({vcard:Object|null}|null)[];
            ?buttonMessage: ({text:string, footer:string|null, buttons:({buttonId:string, buttonText: {displayText: string}, type:number})[]}|null),
            ?templateMessage: ({
                text:string,
                footer:string|null,
                templateButtons:
                        [{index:number, urlButton: {displayText:string, url:string}},
                        {index:number, callButton: {displayText:string,phoneNumber:string}},
                        ({indes:number, quickReplyButton: {displayText:string,id:string}}|null)]
                }|null),
            ?listMessage: ({
                text:string,
                footer:string|null,
                title:string,
                buttonText:string,
                sections: {
                    title:string, rows: {title:string, rowId:string}[]}[]}|?null),
                reactionMessage: ({
                    react:{text:string, key:{}}|null,
                    text:string|null
                }|null)
        }
    - PORT /whatsapp/status
        body: {
            !jid:string
        }
    - POST /whatsapp/update-profile-status
        body: {
            !text:string
        }

# SENT MESSAGE

    const id = 'abcd@s.whatsapp.net' // the WhatsApp ID 
    // send a simple text!
    {
        "jid": "6282136795287@s.whatsapp.net",
        "text": "simple text"
    }

    //media
    {
        "jid": "6282136795287@s.whatsapp.net",
        "media": {
            "type": "image"|"video"|"audio"|"document,
            "url": "https://images4.imagebam.com/4a/e5/06/MEKX6J9_o.jpeg",
            "mimetype": "application/jpeg","application/mp4","application/ogg","application/mp3","application/pdf"
        }
    }

    // send a mentions message
    {
        "jid": "6282136795287@s.whatsapp.net",
        "text": "@6282136795287",
        "mentions": ["6282136795287@s.whatsapp.net"]
    }

    // send a reply messagge
    {
        "jid": "6282136795287@s.whatsapp.net",
        "text": "coba quoted",
        "quoted": {
            "key": {
                "remoteJid": "6282136795287@s.whatsapp.net",
                "fromMe": false,
                "id": "D1C12667D5D0210E792C4EB07B3DE595"
            },
            "messageTimestamp": 1685068478,
            "pushName": "caket.org | ndalu.id",
            "broadcast": false,
            "message": {
                "conversation": "Test",
                "messageContextInfo": {
                    "deviceListMetadata": {
                        "senderKeyHash": "FQpJbUzllEoanA==",
                        "senderTimestamp": "1684854655",
                        "recipientKeyHash": "Rxl6C7S0wqy1iA==",
                        "recipientTimestamp": "1685063760"
                    },
                "deviceListMetadataVersion": 2
                }
            }
        }
    }
    
    // send a location!
    {
        "jid": "6282136795287@s.whatsapp.net",
        "location": {
            "degreesLatitude": 24.121231,
            "degreesLongitude": 55.1121221
        }
    }
    // send a contact!
    {
        "jid": "6282136795287@s.whatsapp.net",
        "contacts" : {
            "displayName": "Tofik",
            "contacts": [{
                "vcard": "BEGIN:VCARD\nVERSION:3.0\nFN:Tofik Nuryanto\nORG:ndalu.id developer;\nTEL;type=CELL;type=VOICE;waid=6282136795287:+62 8213 6795 287\nEND:VCARD"
            }]
        }
    }


    // send a buttons message! [ERROR!]
    {
        "jid": "6282136795287@s.whatsapp.net",
        "buttonMessage": {
            "text": "Hi it's button message",
            "footer": "Hello World",
            "buttons": [
                {"buttonId": "id1", "buttonText": {"displayText": "Button 1"}, "type": 1},
                {"buttonId": "id2", "buttonText": {"displayText": "Button 2"}, "type": 1},
                {"buttonId": "id3", "buttonText": {"displayText": "Button 3"}, "type": 1}
            ],
            "headerType": 1
        }
    }

    //send a template message! [ERROR!]
    {
        "jid": "6282136795287@s.whatsapp.net",
        "templateMessage": {
            "text": "Hi it's a template message",
            "footer": "Hello World",
            "templateButtons": [
                {
                    "index": 1, "urlButton": {
                        "displayText": "⭐ Star Baileys on GitHub!",
                        "url": "https://github.com/adiwajshing/Baileys"
                    }
                },
                {
                    "index": 2,
                    "callButton": {
                        "displayText": "Call me!",
                        "phoneNumber": "+1 (234) 5678-901"
                    }
                },
                {
                    "index": 3,
                    "quickReplyButton": {
                        "displayText": "This is a reply, just like normal buttons!",
                        "id": "id-like-buttons-message"
                    }
                }
            ]
        }
    }

    // send a list message!  [ERROR!, Only appear on whatsapp web]
    {
        "jid": "6282136795287@s.whatsapp.net",
        "listMessage": {
            "text": "This is a list",
            "footer": "nice footer, link: https://google.com",
            "title": "Amazing boldfaced list title",
            "buttonText": "Required, text on the button to view the list",
            "sections": [
                {
                    "title": "Section 1",
                    "rows": [
                        {"title": "Option 1", "rowId": "option1"},
                        {"title": "Option 2", "rowId": "option2", "description": "This is a description"}
                    ]
                },
                {
                    "title": "Section 2",
                    "rows": [
                        {"title": "Option 3", "rowId": "option3"},
                        {"title": "Option 4", "rowId": "option4", "description": "This is a description V2"}
                    ]
                }
            ]
        }
    }

    // send reaction!
    {
        "jid": "6282136795287@s.whatsapp.net",
        "reactionMessage": {
            "react": {
                "text": "💖",
                "key": {
                    "remoteJid": "6282136795287@s.whatsapp.net",
                    "fromMe": false,
                    "id": "BEE6CEE702F35A53EF2E0B59E00A944F"
                }
            }
        }
    }

    // send sticker!
    {
        "jid": "6282136795287@s.whatsapp.net",
        "reactionMessage": {
            "text": "🦖"
        }
    }

# EMIT
    - join
        {message}
    - connection
        {token, message, error}
        {token, open, message}
    - qr
        {token, url, message}
    - isOnWhatsapp
        [
            {
                "exists": true,
                "jid": "6282136795287@s.whatsapp.net"
            }
        ]
    - ppUrl
        {
            "ppurl": "https://pps.whatsapp.net/v/t61.24694-24/309654323_451265753869400_3820802196534766563_n.jpg?stp=dst-jpg_s96x96&ccb=11-4&oh=01_AdRB2dwDTjAWv-EtfrwJUBWmyNWVf4v1_2LLpo0PWmb6jA&oe=647D7A56"
        }
    - status
        {
            "status": "BOT WHATSAPP www.caket.org | www.ndalu.id",
            "setAt": "2023-05-10T05:31:36.000Z"
        }
    - events.call
        {token, event, message: `Recv call event`}

    - messaging-history.set
        {token, chats, contacts, messages, isLatest, message: `History set`}

    - messages.upsert
        {messages[]}

    - chats.update
        {key, update}
    
    - contacts.update
        {id, imgUrl}
    
    - chats.delete
        chatsDelete
    
    - presence.update
        

# MongoDB Cheats

How To update datatype database
```js
    // Start by connecting to your MongoDB database
    // Use your database name and connection details
    use your_database_name;

    // Define the bulk operations
    var bulkOps = [];

    // Add an update operation for each document in the "members" collection
    db.members.find().forEach(function(doc) {
        var updateDoc = {
            $set: {
                _status_member_: parseInt(doc.status_member), // Convert to Int32
                failed_login_member: parseInt(doc.failed_login_member), // Convert to Int32
                reset_time_member: new Date(doc.reset_time_member), // Convert to Date
                created_member: new Date(doc.created_member) // Convert to Date
            }
        };
        bulkOps.push({
            updateOne: {
                filter: { _id: doc._id }, // Update based on document's _id
                update: updateDoc
            }
        });
        // Execute the bulk update every 1000 operations or at the end
        if (bulkOps.length === 1000) {
            db.members.bulkWrite(bulkOps);
            bulkOps = [];
        }
    });

    // Perform the remaining bulk update operations if any
    if (bulkOps.length > 0) {
        db.members.bulkWrite(bulkOps);
    }
```

```js
    // Start by connecting to your MongoDB database
    // Use your database name and connection details
    use ndalu-baileys;

    // Define the bulk operations
    var bulkOps = [];

    // Add an update operation for each document in the "members" collection
    db.members.find().forEach(function(doc) {
        var updateDoc = {
            $set: {
                _id: new ObjectId(_id),
            }
        };
        bulkOps.push({
            updateOne: {
                filter: { _id: doc._id }, // Update based on document's _id
                update: updateDoc
            }
        });
        // Execute the bulk update every 1000 operations or at the end
        if (bulkOps.length === 1000) {
            db.members.bulkWrite(bulkOps);
            bulkOps = [];
        }
    });

    // Perform the remaining bulk update operations if any
    if (bulkOps.length > 0) {
        db.members.bulkWrite(bulkOps);
    }
```
"# baileys_wahyu" 
