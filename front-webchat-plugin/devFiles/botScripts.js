/**
 * botScripts.js
 * -------------
 * Core logic for Rasa webchat front-end integration.
 *
 * This module provides all main functions for communicating with the Rasa backend, handling user/bot message rendering,
 * session and server management, reminders, integrations, and dynamic UI updates. It is designed to be imported by the main
 * chat UI script and provides a modular, maintainable interface for all bot-related operations.
 *
 * Key Responsibilities:
 * - Manage active bot server selection and persistence (retrieveServer, integrationFromWebchat)
 * - Send/receive messages and intents to/from Rasa (generateIntentResponse, generateResponse)
 * - Render bot/user messages, carousels, buttons, and extra content (renderAPIContent, createText, createCarousel, createButtons, etc.)
 * - Track conversation state and reminders (getTracker, setupReminderInterval, reminder)
 * - Handle bot integration events and session switching (integration)
 * - Support UI features: typewriter effect, timestamps, error handling, and delayed responses
 *
 * Notes:
 * - All network requests are asynchronous and return Promises.
 * - UI updates are performed directly on DOM elements passed as arguments.
 * - The module expects a global attribute object (attrJS_OBJECT) for configuration and branding.
 * - Logging can be toggled with the LOGGING constant.
 *
 */


import { createChatLi,chatbox, buttonSlider} from './script.js';//for creating message from the botScripts.js file
import {changeIncomingSVG_IconColor,injectBotIcon} from './script.js';//for changing the icon color and icon dynamically of the message created from the botScripts.js file

import { attrJS_OBJECT } from './script.js';//for fetching attributes

export const LOGGING=false;

let lastReminderEventId = ''; // Track the last reminder event ID (out of getTracker)
localStorage.setItem('lastReminderId',lastReminderEventId);

let lastIntegrationEventId=[];//****TRACK THE LAST INTEGRATION EVENT , USIN LOAD CONVERSATION(calls tracker)****

let lastDelayedResponseId=' ';

let reminderInterval;  // Store the reminder interval

let BotServer;

let atrrColor;



/**
 * retrieveServer()
 * ---------------
 * Determines the currently active bot server URL by checking localStorage or the global attribute object.
 * Updates the global BotServer variable for use in all API calls.
 * Logs the selected server if LOGGING is enabled.
 */
async function retrieveServer() {
    // try {
    //     const response = await fetch(attrJSON);
    //     const data = await response.json();
    const data = attrJS_OBJECT;

        // Retrieve BotServer from localStorage
        const BotServerState = localStorage.getItem('BotServer');

        if (BotServerState) {
            const StorageData = JSON.parse(BotServerState);

            StorageData.forEach((server) => {
                if (server.active) {
                    BotServer = server.boturl;
                    {LOGGING && console.log('Retrieved active bot server:', BotServer)};
                }
            });

        }else{
            data.BotServer.forEach((server)=>{
                if(server.active){
                   BotServer=server.boturl;
                   {LOGGING && console.log('retrieved',BotServer)};
                }
            })
        }



    // } catch (error) {
    //     console.error('Error loading attributes:', error);
    // }
    // return null; // Return null or any default value if BotServer is not found
}


/**
 * getAttrColor()
 * --------------
 * Retrieves the primary color for the active bot from the global attribute object.
 * Used for dynamic SVG coloring in chat bubbles.
 */
async function getAttrColor() { //FOR ADDING THE COLOR TO THE INCOMING MESSAGE ICON WHEN USING botScript SENDING FUNCTIONS
    // try {
    //     const response = await fetch(attrJSON);
    //     const data = await response.json();
    const data = attrJS_OBJECT;

        atrrColor=`color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 10%)`;

    // } catch (error) {
    //     console.error('Error loading attributes:', error);
    // }
    // return null; // Return null or any default value if BotServer is not found
}

/**
 * integrationFromWebchat(extracted)
 * ---------------------------------
 * Sets the active bot server based on a URL fragment (used for bot integration/transfer events).
 * Updates localStorage and the global attribute object to reflect the new active server.
 * Logs the new state if LOGGING is enabled.
 */
async function integrationFromWebchat(extracted) { //FOR ADDING THE COLOR TO THE INCOMING MESSAGE ICON WHEN USING botScript SENDING FUNCTIONS
    // fetch(attrJSON)
    //     .then(response => response.json())
    //     .then(data => {
    const data = attrJS_OBJECT;  

                const BotServerState = localStorage.getItem('BotServer');
               
                if (BotServerState) {
                    const StorageData = JSON.parse(BotServerState);
                    
                    StorageData.forEach((server) => {
                        if( extracted.includes(server.boturl) ){
                            server.active=true;
                        }
                        else {
                            server.active=false;
                        }
                    });
                    {LOGGING && console.log('from webchat BotServers STATE',StorageData)}
                    

                    // Save the updated BotServer data to localStorage
                    localStorage.setItem('BotServer', JSON.stringify(StorageData));

                }else{
                    data.BotServer.forEach((server) => {
                        // console.log('Current server:', server.boturl);
                        // console.log('Extracted value:', extracted);
                        // console.log('Does boturl include extracted?', extracted.includes(server.boturl));
                        if (extracted.includes(server.boturl)) {
                            server.active = true;
                            
                        } else {
                            server.active = false;
                            
                        }
                    });
                    {LOGGING && console.log('from webchat BotServers STATE',data.BotServer)}

                    // Save the updated BotServer data to localStorage
                    localStorage.setItem('BotServer', JSON.stringify(data.BotServer));
                    
                }

    //     })

    // .catch(error => console.error('Error loading attributes:', error));
}

/**
 * generateIntentResponse(chatElement, u, intent)
 * ----------------------------------------------
 * Triggers a Rasa intent for the given user and renders the response in the provided chat element.
 * Handles API errors and sets up reminder polling.
 * @param {HTMLElement} chatElement - The chat bubble element to update
 * @param {string} u - User ID
 * @param {string} intent - Rasa intent name to trigger
 */
export const generateIntentResponse = (chatElement,u,intent) => {
    retrieveServer().then(() => { //wait for the promise to resolve
        // console.log(BotServer);
        

        const url = `${BotServer}/trigger/${u}`;
        const data = { "name": intent };
    
        fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(data => {
            {LOGGING && console.log(''+intent+'-trigger',data);}

            renderAPIContent(data.messages,chatElement,u).then(()=>{//gets the chatelement and user from generateIntentResponse()
                chatbox.scrollTo(0, chatbox.scrollHeight);//scroll the webchat to bottom when content rendered
                createTimeStamp();
            
            })
            

        })
        .catch(error => {
            handleError(error, chatElement);
        });

        setupReminderInterval(u);

    });
    
}


/**
 * generateResponse(chatElement, u, uMes, enableTracker)
 * -----------------------------------------------------
 * Sends a user message to Rasa and renders the bot's response in the chat UI.
 * Optionally enables tracker polling for reminders.
 * @param {HTMLElement} chatElement - The chat bubble element to update
 * @param {string} u - User ID
 * @param {string} uMes - User message text
 * @param {boolean} enableTracker - Whether to enable reminder polling
 */
export const generateResponse = (chatElement, u, uMes, enableTracker) => {
    retrieveServer().then(() => {

        const url = `${BotServer}/chat`;
        const data = { "sender": u, "message": uMes };

        fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(data => {
            {LOGGING && console.log('response', data)};

            renderAPIContent(data, chatElement, u).then(()=>{
                chatbox.scrollTo(0, chatbox.scrollHeight);
                createTimeStamp();

                setupReminderInterval(u,enableTracker);
            })
            

        })
        .catch(error => {
            handleError(error, chatElement);
        });
    });
}

/**
 * getTracker(u, onIntegration)
 * ---------------------------
 * Fetches the current conversation tracker for the user and processes reminders and integration events.
 * @param {string} u - User ID
 * @param {boolean} onIntegration - Whether this is part of a bot integration event
 */
// Get the conversation state
export const getTracker = (u,onIntegration) => {
    retrieveServer().then(() => { //wait for the promise to resolve

        const url = `${BotServer}/track/${u}`;

        fetch(url, {
            method: "GET",
            headers: {
                "Content-Type": "application/json"
            }
        })
        .then(response => response.json())
        .then(data => {
            let trackerList = data.events;
            {LOGGING && console.log('trackerList', trackerList)};

            reminder(trackerList,u,onIntegration)
            integration(trackerList,u);

        })
        .catch(error => {
            console.error('Error fetching tracker:', error);
        });

    });

};

/**
 * getTrackerForDelays(u)
 * ----------------------
 * Fetches the conversation tracker and returns the delay value for delayed bot responses.
 * Used to simulate typing delays for multi-message bot replies.
 * @param {string} u - User ID
 * @returns {Promise<number>} - Delay in seconds (if any)
 */
// Get the conversation state
export const getTrackerForDelays = (u) => {
    return retrieveServer() // Return the promise from retrieveServer
        .then(() => {
            const url = `${BotServer}/track/${u}`;

            return fetch(url, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json"
                }
            })
            .then(response => response.json())
            .then(data => {
                const trackerList = data.events;
                {LOGGING && console.log('trackerList delays', trackerList)};

                return getDelayOnText(trackerList); // Return the result of sendDelayedText
            });
        })
        .catch(error => {
            console.error('Error fetching tracker:', error);
        });
};


/**
 * getRasaStatus()
 * ---------------
 * Checks the status of the Rasa backend and updates the UI to reflect online/offline/loading state.
 * Sets the status indicator color and text accordingly.
 */
// RASA STATUS
export const getBotStatus =()=>{;
    retrieveServer().then(() => { //wait for the promise to resolve

        // console.log(BotServer);
        const url = `${BotServer}/status`;

        // !!! set initial status while waiting the model to load !!! //
        document.querySelector('#as24rsbot-container #status').style.backgroundColor='#FFC300';
        document.querySelector('#as24rsbot-container #status').nextSibling.textContent='Loading...';

        fetch(url, {
            method: "GET",
            headers: {
                "Content-Type": "application/json"
            }
        })
        .then(response => response.json())
        .then(response => {
            //console.log(JSON.stringify(response.model_id))
            document.querySelector('#as24rsbot-container #status').style.backgroundColor='#ABFA7B';
            document.querySelector('#as24rsbot-container #status').nextSibling.textContent='Online';
        })
        .catch(error => {
            console.error('Error:', error)
            document.querySelector('#as24rsbot-container #status').style.backgroundColor='red';
            document.querySelector('#as24rsbot-container #status').nextSibling.textContent='Offline';
        });

    });
    
}

/**
 * restartRasa(u)
 * -------------
 * Sends a restart event to the Rasa backend for the given user, clearing the conversation state.
 * Also clears any typewriter timeouts in the UI.
 * @param {string} u - User ID
 */
export const restartBot = (u) =>{

    retrieveServer().then(() => { //wait for the promise to resolve

        const url = `${BotServer}/track/events/${u}`;
        const data = { "event": "restart" };
        
        fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(data => {
            {LOGGING && console.log('restart-tracker-event', data)};

        })
        .catch(error => console.error('Error:', error)); 

    });

    
    clearTypeWriter(); // Clear the typewriter timeouts
};


/**
 * handleError(error, chatElement)
 * ------------------------------
 * Displays a user-friendly error message in the chat UI if the server is unavailable.
 * @param {Error} error - The error object
 * @param {HTMLElement} chatElement - The chat bubble element to update
 */
function handleError(error, chatElement) {
    console.error('Error:', error);
    const messageElement = chatElement.querySelector("p");
    messageElement.innerHTML = 'The server is currently unavailable. Please try again later.';
}

/**
 * renderAPIContent(dataAPI, chatElement, u)
 * ----------------------------------------
 * Renders all bot messages (text, carousels, buttons, images) returned from the Rasa API.
 * Handles typewriter effect and extra content rendering.
 * @param {Array} dataAPI - Array of bot message objects
 * @param {HTMLElement} chatElement - The chat bubble element to update
 * @param {string} u - User ID
 */
async function renderAPIContent(dataAPI, chatElement, u) {
    const messageElement = chatElement.querySelector("p");
    let textCount = 0;
    const jsonDataLength = dataAPI.length;

    // First loop: Render text messages
    for (let i = 0; i < jsonDataLength; i++) {
        if (dataAPI[i].text) {
            textCount++;
            await createText(dataAPI[i], textCount, messageElement, u);  // Render text
        }
    }

    // Second loop: Render extra content (carousel, buttons, images)
    for (let i = 0; i < jsonDataLength; i++) {
        await extraContent(dataAPI[i], u);
    }
}

// Helper function to render extra content
async function extraContent(data, user) {
    if (data.attachment && data.attachment.payload && data.attachment.payload.elements) {
        await createCarousel(data, user);
    }
    if (data.buttons) {
        await createButtons(data, user);
    }
    if (data.image) {
        const nextElement = document.createElement('li');
        nextElement.classList.add('chat', 'incoming', 'extra-content');

        document.querySelector('.chatbox').appendChild(nextElement);

        const imgElement = document.createElement('img');
        imgElement.src = data.image;

        nextElement.appendChild(imgElement);
    }
}

/**
 * createText(data, textCount, messageElement, u)
 * ---------------------------------------------
 * Renders a single text message with typewriter effect. Handles delays for multi-message bot replies.
 * @param {Object} data - Bot message object
 * @param {number} textCount - Index of the message in the sequence
 * @param {HTMLElement} messageElement - The chat bubble element to update
 * @param {string} u - User ID
 */
async function createText(data, textCount, messageElement, u) {
    if (textCount === 1) {
        // First message - set text directly
        await typeWriter(messageElement, data);
    } else if (textCount > 1) {
        // Get delay value
        const delay = await getTrackerForDelays(u); // Await the promise
        if (LOGGING) console.log('Result from getTrackerForDelays:', delay);

        if (delay) {
            // Wait for the delay using a Promise
            await new Promise((resolve) => {
                setTimeout(resolve, delay * 1000); // Wait for delay (in seconds)
            });
        }

        // Create a new chat element for the delayed message
        const incomingChatLi = createChatLi("", "incoming");
        incomingChatLi.style.marginTop = '20px';
        chatbox.appendChild(incomingChatLi);

        // Optionally change the SVG color
        // await getAttrColor().then(() => {
        //     changeIncomingSVG_IconColor(incomingChatLi, atrrColor);
        // });

        // Set the text content
        await typeWriter(incomingChatLi.querySelector('p'), data);
    }
}

/**
 * typeWriter(msgel, data)
 * ----------------------
 * Animates the display of a text message, simulating typing. Resolves when typing is complete.
 * @param {HTMLElement} msgel - The chat bubble element to update
 * @param {Object} data - Bot message object
 * @returns {Promise}
 */
function typeWriter(msgel, data) {
    return new Promise((resolve) => {  // Return a Promise that resolves when typing is finished
        let i = 0;
        const textLength = data.text.length; // Ensure text is defined

        msgel.innerHTML = ''; // Clear the message element

        function type() {
            if (i < textLength) {
                msgel.innerHTML += data.text.charAt(i);
                i++;
                const timeout = setTimeout(type, 15);  // Typing speed
                typewriterTimeouts.push(timeout);  // Store the timeout
            } else {
                textFormatting(msgel, data.text); // Apply text formatting after typing is complete
                resolve();  // Resolve the promise when typing is done
            }
        }

        type();
    });
}
let typewriterTimeouts = []; // Array to store typewriter timeouts


/**
 * clearTypeWriter()
 * -----------------
 * Clears all active typewriter timeouts and resets incoming message bubbles.
 */
function clearTypeWriter(){
    typewriterTimeouts.forEach(timeout => clearTimeout(timeout));
    typewriterTimeouts = [];
    document.querySelectorAll('.chat.incoming p').forEach(p => p.innerHTML = '');
}

/**
 * textFormatting(textElmnt, dataText)
 * -----------------------------------
 * Formats message text, converting markdown links and bracketed lists to styled HTML.
 * @param {HTMLElement} textElmnt - The chat bubble element to update
 * @param {string} dataText - The raw message text
 */
// Function to display links or convert words inside square brackets into dot-styled list
function textFormatting(textElmnt,dataText) {
    let isDisplayBlockSet = false;
    let text = dataText;

    // Convert markdown links to HTML (if there are any links)
    function convertMarkdownToHTML(markdown) {
        const regex = /\[([^\]]+)\]\((https?:\/\/[^\s]+)\)/g;
        return markdown.replace(regex, '<a class="msglink" href="$2" target="_blank">$1</a>');
    }

    // Convert text inside [] to a dot list
    function convertToDotList(text) {
        const listRegex = /\[([^\]]+)\]/g; // Regex to find text inside []
        return text.replace(listRegex, (match, listContent) => {
            // Split the content by commas, trim spaces, and make sure no space exists before the bullet
        const listItems = listContent.split("',").map(item => `• '${item.trim()}'`).join('<br><br>');

            return listItems;
        });
    }

    // First convert markdown links if present
    text = convertMarkdownToHTML(text);

    // Then convert text inside square brackets to a dot-styled list
    text = convertToDotList(text);

    // Apply styles conditionally (unchanged from your existing code)
    if (!isDisplayBlockSet) {
        textElmnt.style.display = 'block';
        isDisplayBlockSet = true;
    } else {
        textElmnt.style.display = 'flex';
    }

    textElmnt.innerHTML = text;
    
}

/**
 * createCarousel(data, user)
 * -------------------------
 * Renders a carousel (slider) of cards with images, titles, subtitles, and buttons in the chat UI.
 * Supports Splide.js for slider functionality.
 * @param {Object} data - Bot message object with carousel payload
 * @param {string} user - User ID
 */
async function createCarousel(data,user){
    //FOR CREATING CAROUSEL START//
    let elements = data.attachment.payload.elements;

    //create Splide element for slider
    const splide = document.createElement('div');
    splide.classList.add('chat','incoming','splide');
    const splideTrack = document.createElement('div');
    splideTrack.classList.add('splide__track');
    const splideList = document.createElement('div');
    splideList.classList.add('splide__list');

    splide.appendChild(splideTrack);
    splideTrack.appendChild(splideList);

    for (let j = 0; j < elements.length; j++) {//loop through the extra attachments elements
        // console.log(elements[j]); 

        //CREATE NEW ELEMENT NEXT OF THE MESSAGE INCOMING
        const nextElement = document.createElement('li');
        nextElement.classList.add('chat','incoming','extra-content','splide__slide');
        
        const carousel=document.createElement('div');
        carousel.classList.add('carousel');

        
        nextElement.appendChild(carousel);
        splideList.appendChild(nextElement);

        chatbox.appendChild(splide);

        //CREATE CONTENT FOR THE NEW ELEMENT
        if (elements[j].image_url) {
            const imgElement = document.createElement('img');
            imgElement.src = elements[j].image_url; 
            carousel.appendChild(imgElement);
        }

        if (elements[j].title) {
            const titleElement = document.createElement('h4');
            titleElement.textContent = elements[j].title; 
            carousel.appendChild(titleElement);
        }

        if (elements[j].subtitle) {
            const subElement = document.createElement('h5');
            subElement.textContent = elements[j].subtitle; 
            carousel.appendChild(subElement);
        }

        //CREATE CONTENT FOR THE NEW ELEMENT
        if (elements[j].buttons) {

            let carousel_buttons = elements[j].buttons;
            for (let cb = 0; cb < carousel_buttons.length; cb++) {//loop through the buttons

                if(carousel_buttons[cb].title){
                    const btns = document.createElement('button');
                    btns.textContent = carousel_buttons[cb].title; 
                    
                    carousel.appendChild(btns);

                    btns.addEventListener('click',function(){//on button click send the payload
                        //check the button type
                        if(carousel_buttons[cb].type==='postback'){
                            //create the incoming message with the answer//
                            const incomingChatLi = createChatLi("", "incoming");
                            incomingChatLi.style.marginTop='20px';

                            chatbox.appendChild(incomingChatLi);
                            chatbox.scrollTo(0, chatbox.scrollHeight);//scroll the webchat to bottom when inoming message has bubbles

                            injectBotIcon(incomingChatLi).then(()=>{ //wait for the promise to resolve and return the color value
                                //for svg
                                // getAttrColor().then(()=>{ //wait for the promise to resolve and return the color value
                                //     changeIncomingSVG_IconColor(incomingChatLi,atrrColor);
                                // });
                            });
                            generateResponse(incomingChatLi,user,carousel_buttons[cb].payload,true); 

                            
                        }else if(carousel_buttons[cb].type==='web_url'){
                            window.open(carousel_buttons[cb].url, "_blank");
                        }
                    })
                }
                
            }
        }
        //Initialize and mount Splide
        new Splide(splide, {
            arrows:true,
            pagination:false,
            autoplay:true,
            interval:5000,
            rewind:true
        }).mount();

    } //FOR CREATING CAROUSEL END//
}

/**
 * createButtons(data, user)
 * ------------------------
 * Renders a set of buttons (quick replies or actions) in the chat UI.
 * @param {Object} data - Bot message object with buttons
 * @param {string} user - User ID
 */
async function createButtons(data,user) {
    //FOR CREATING BUTTONS START

    //CREATE NEW ELEMENT NEXT OF THE MESSAGE INCOMING
    const nextElement = document.createElement('li');
    nextElement.classList.add('chat','incoming','extra-content');

    const button_cont=document.createElement('div');
    button_cont.classList.add('btn-cont');

    chatbox.appendChild(nextElement);
    nextElement.appendChild(button_cont);

    if(data.buttons){
        //CREATE CONTENT FOR THE NEW ELEMENT
        let buttons= data.buttons;
        
        for(let b=0; b < buttons.length; b++){

            const btns = document.createElement('button');
            btns.textContent = buttons[b].title; 
            
            button_cont.appendChild(btns);
    
            btns.addEventListener('click',function(){//on button click send the payload
                //create the incoming message with the answer//
                const incomingChatLi = createChatLi("", "incoming");
                incomingChatLi.style.marginTop='20px';
    
                chatbox.appendChild(incomingChatLi);
                chatbox.scrollTo(0, chatbox.scrollHeight);//scroll the webchat to bottom when inoming message has bubbles
                
                injectBotIcon(incomingChatLi).then(()=>{ //wait for the promise to resolve and return the color value
                    //for svg
                    // getAttrColor().then(()=>{ //wait for the promise to resolve and return the color value
                    //     changeIncomingSVG_IconColor(incomingChatLi,atrrColor);
                    // });
                });
                generateResponse(incomingChatLi,user,buttons[b].payload,true); 
                // chatbox.scrollTo(0, chatbox.scrollHeight);
    
            })
        }
        //buttonSlider(); FOR BUTTONS SLIDER

    }else if(data.quick_replies){//from tracker

        //CREATE CONTENT FOR THE NEW ELEMENT
        let buttons= data.quick_replies;
        
        for(let b=0; b < buttons.length; b++){

            const btns = document.createElement('button');
            btns.textContent = buttons[b].title; 
            
            button_cont.appendChild(btns);
    
            btns.addEventListener('click',function(){//on button click send the payload
                //create the incoming message with the answer//
                const incomingChatLi = createChatLi("", "incoming");
                incomingChatLi.style.marginTop='20px';
    
                chatbox.appendChild(incomingChatLi);
                chatbox.scrollTo(0, chatbox.scrollHeight);//scroll the webchat to bottom when inoming message has bubbles
                
                injectBotIcon(incomingChatLi).then(()=>{ //wait for the promise to resolve and return the color value
                    //for svg
                    // getAttrColor().then(()=>{ //wait for the promise to resolve and return the color value
                    //     changeIncomingSVG_IconColor(incomingChatLi,atrrColor);
                    // });
                });
                generateResponse(incomingChatLi,user,buttons[b].payload,true); 
                // chatbox.scrollTo(0, chatbox.scrollHeight);
    
            })
        }
        //buttonSlider(); FOR BUTTONS SLIDER
    }
    
    //FOR CREATING BUTTONS END

}


/**
 * createTimeStamp(unix)
 * ---------------------
 * Appends a timestamp to the chat UI, showing when a message was received.
 * If a unix timestamp is provided, formats it accordingly.
 * @param {number|null} unix - Optional unix timestamp
 */
function createTimeStamp(unix=null){
    if(unix===null){
        const date=new Date();
        const dayNumber = date.getDate();
        const time = new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' });
        const month = date.toLocaleDateString('el-GR', { month: 'short' });

        const timeStamp = document.createElement('span');
        timeStamp.classList.add('timeStamp');
        timeStamp.style.marginBottom='20px';
        chatbox.appendChild(timeStamp);
    
        const data = attrJS_OBJECT;
        const BotServerState = localStorage.getItem('BotServer');

        if (BotServerState) {
            const StorageData = JSON.parse(BotServerState);
            StorageData.forEach((server) => {
                if (server.active) {
                    timeStamp.innerHTML = server.name + 'Bot &#x2022; Μόλις τώρα';
                    setTimeout(() => {
                        timeStamp.innerHTML = server.name + 'Bot &#x2022; ' + dayNumber + ' ' + month + ' ' + time;
                    }, 60000); // after 1 minute
                }
            });
        } else {
            data.BotServer.forEach((server) => {
                if (server.active) {
                    timeStamp.innerHTML = server.name + 'Bot &#x2022; Μόλις τώρα';
                    setTimeout(() => {
                        timeStamp.innerHTML = server.name + 'Bot &#x2022; ' + dayNumber + ' ' + month + ' ' + time;
                    }, 60000); // after 1 minute
                }
            });
        }
    } else {
        let unixTimestamp = unix;
        let date = new Date(unixTimestamp * 1000);
        const dayNumber = date.getDate();
        const time = date.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' });
        const month = date.toLocaleDateString('el-GR', { month: 'short' });

        const timeStamp = document.createElement('span');
        timeStamp.classList.add('timeStamp');
        timeStamp.style.marginBottom='20px';
        chatbox.appendChild(timeStamp);
    
        const data = attrJS_OBJECT;
        const BotServerState = localStorage.getItem('BotServer');

        if (BotServerState) {
            const StorageData = JSON.parse(BotServerState);
            StorageData.forEach((server) => {
                if (server.active) {
                    timeStamp.innerHTML = server.name + 'Bot &#x2022; ' + dayNumber + ' ' + month + ' ' + time;
                }
            });
        } else {
            data.BotServer.forEach((server) => {
                if (server.active) {
                    timeStamp.innerHTML = server.name + 'Bot &#x2022; ' + dayNumber + ' ' + month + ' ' + time;
                }
            });
        }
    }
}

let reminderIntent=null;
/**
 * reminder(list, user, onIntegration)
 * -----------------------------------
 * Processes reminder events from the conversation tracker and displays reminder messages in the chat UI.
 * Handles deduplication and delayed rendering.
 * @param {Array} list - Tracker event list
 * @param {string} user - User ID
 * @param {boolean} onIntegration - Whether this is part of a bot integration event
 */
async function reminder(list,user,onIntegration){
    const onInteg=onIntegration;
    let eventsToPush = [];

    // Identify the last event with 'action_react_to_reminder'
    let lastReminderEventIndex = -1;
    let newReminderEventId = '';

    async function checkReminderIntent(list,index){
        if (list[index].event==='reminder') {
            reminderIntent=list[index].intent;
        }
    }

    for (let i = 0; i < list.length; i++) {
        
        await checkReminderIntent(list,i);

        if(list[i].event==='user' && reminderIntent){
            if(list[i].text.includes(reminderIntent)){
                lastReminderEventIndex = i;
                newReminderEventId = `${list[i].text}_${list[i].timestamp}`;

                {LOGGING && console.log(`Last reminder event index: ${lastReminderEventIndex}, eventId: ${newReminderEventId}`)};
            }
            
        }

    }

    if ( lastReminderEventIndex !== -1 && newReminderEventId !== localStorage.getItem('lastReminderEventId') ) {
        // Update the last known reminder event ID
        localStorage.setItem('lastReminderEventId',newReminderEventId);
        // Clear eventsToPush before collecting new events
        eventsToPush = [];

        // Collect events starting from the last 'action_react_to_reminder' index
        for (let i = lastReminderEventIndex; i < list.length; i++) {
            eventsToPush.push(list[i]);

            // // Stop if an 'action' event is encountered
            // if (list[i].name === 'action_listen') {
            //     listenCount++;
            //     if (listenCount === 2) {
            //         break; // Break the loop on the second occurrence
            //     }
            // }
        }
        {LOGGING && console.log('Events to push:', eventsToPush)};

        if(onInteg===false){ //DONT DISPLAY REMINDER WHEN GETTING BACK TO A BOT BY INTEGRATION

            eventsToPush.forEach(async(event, index) => {
                if (event.event==='bot') {
                    async function renderReminder(){
                        if(event.text && !event.metadata.utter_action){
                            // Create a new chat element for each message
                            const incomingChatLi = createChatLi("", "incoming");
                            incomingChatLi.style.marginTop = '20px';
                            chatbox.appendChild(incomingChatLi);
                            
                            injectBotIcon(incomingChatLi).then(()=>{ //wait for the promise to resolve and return the color value
                                //for svg
                                // getAttrColor().then(()=>{ //wait for the promise to resolve and return the color value
                                //     changeIncomingSVG_IconColor(incomingChatLi,atrrColor);
                                // });
                            });
                            // Set the text with a delay based on the index
                        setTimeout(() => {
                            incomingChatLi.querySelector('p').textContent = event.text;
                            chatbox.scrollTo(0, chatbox.scrollHeight);
                            
                        },1000); // Delay each message by 1 second per index
                        // createTimeStamp();
    
    
                        }
                        if(event.data.attachment && event.data.attachment.payload && event.data.attachment.payload.elements){//check response has extra attachments
                            await createCarousel(event.data,user);
                        }
                        if (event.data.quick_replies) {
                            await createButtons(event.data, user);
                        }
                    }
                    await renderReminder();
    
                    setupReminderInterval(user)
                }
                
            });
            createTimeStamp();

        }
        //Stop polling if the new action_react_to_reminder is processed
        //clearInterval(reminderInterval);
        //reminderInterval = null;
    }
}

/**
 * setupReminderInterval(user, enableTracker, onIntegration)
 * --------------------------------------------------------
 * Sets up or clears the polling interval for reminders and integration events.
 * @param {string} user - User ID
 * @param {boolean} enableTracker - Whether to enable polling
 * @param {boolean} onIntegration - Whether this is part of a bot integration event
 */
export function setupReminderInterval(user, enableTracker=true, onIntegration=false) {
    // Clear the existing interval only if it's already running
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
        
    }

    if (enableTracker) {
        reminderInterval = getTracker(user,onIntegration); //run first time to trigger Integration if needed
        reminderInterval = setInterval(() => {
            getTracker(user,onIntegration); //run periodically for reminder
        }, 60000); // Poll every 1 minute
        
    }
}



/**
 * integration(list, u)
 * --------------------
 * Handles bot integration/transfer events by switching the active bot and updating the UI.
 * @param {Array} list - Tracker event list
 * @param {string} u - User ID
 */
function integration(list,u){

    let integrationEventIndex = -1;
    let newIntegrationEventId='';
    let integEvents=[];
    let extracted_BOT_URL;
    let transferText;

    for (let i = 0; i < list.length; i++) {
        //**** NOT NEEDED WITH LOAD CONVERSATION, the button loads conversation****
        // //get action from button
        // if(list[i].name === 'utter_zoi_kai_ergo_transference' || list[i].name === 'utter_infobot_transference' || list[i].name === 'utter_exhibition_bot_transference') {
        //     integrationEventIndex =i;
        //     console.log(`Integration event: ${integrationEventIndex}, ${list[i].name},${list[i].timestamp}`);

        //     newIntegrationEventId = `${list[i].name}_${list[i].timestamp}`;
        // }
        
        //from user text get intent
        if(list[i].parse_data){
            let intent=list[i].parse_data.intent;
            if(intent.name === 'zoi_kai_ergo_transference' || intent.name === 'infobot_transference' || intent.name === 'exhibition_bot_transference'){
                integrationEventIndex =i;
                {LOGGING && console.log(`Integration event: ${integrationEventIndex}, ${list[i].text},${list[i].timestamp}`)};
                
                transferText=list[i].parse_data.text;

                newIntegrationEventId = `${list[i].text}_${list[i].timestamp}`;
            }
        }
    }


    if (integrationEventIndex !== -1 && !lastIntegrationEventId.includes(newIntegrationEventId)){

        // Update the last known integration event ID
        lastIntegrationEventId.push(newIntegrationEventId);

        // Clear events list before collecting new events
        integEvents = [];
        
            // Collect events starting from the last 'utter_memobot_transference' index
            for (let i = integrationEventIndex; i < list.length; i++) {
                integEvents.push(list[i]);

                // Stop if an 'action_listen' event is encountered
                if (list[i].name === 'action_listen') {
                    break;
                }
            }
            {LOGGING && console.log('Integ Events to push:', integEvents)};

            integEvents.forEach((eventItem) => {
                if(eventItem.event ==='bot') {
                    extracted_BOT_URL=eventItem.metadata.id;
                }
            });
            clearInterval(reminderInterval);
            reminderInterval = null;

            //RESTARTS THE BOT TO HAVE A NEW CLEAN CONVERSATION STATE
            //KEEPS THE WEBCHAT CONTENT !!!
            //restartRasa(u);  
            //****DONT WANT RESTART, USING LOAD CONVERSATION(calls tracker)****

            integrationFromWebchat(extracted_BOT_URL).then(()=>{
                
                //create the incoming message with the answer//
                const incomingChatLi = createChatLi("", "incoming");
                incomingChatLi.style.marginTop='20px';

                chatbox.appendChild(incomingChatLi);
                injectBotIcon(incomingChatLi).then(()=>{
                    //for svg
                    // getAttrColor().then(()=>{ //wait for the promise to resolve and return the color value
                    //     changeIncomingSVG_IconColor(incomingChatLi,atrrColor);
                    // });
                });
                const onIntegration=true;
                setupReminderInterval(u,true,onIntegration);

                generateResponse(incomingChatLi,u,transferText,true); //****DONT WANT TRACKER enabled, USING LOAD CONVERSATION(calls tracker)****--to ekana true--
                chatbox.scrollTo(0, chatbox.scrollHeight);

            });

    }

}

/**
 * getDelayOnText(list)
 * --------------------
 * Extracts the delay value for delayed bot responses from the tracker event list.
 * @param {Array} list - Tracker event list
 * @returns {number|undefined} - Delay in seconds (if any)
 */
function getDelayOnText(list){
    for (let i = 0; i < list.length; i++) {
        if(list[i].event==='bot' && list[i].metadata.id){

            let delayedResponseId=`delayedTxt-${list[i].timestamp}`;

            if(delayedResponseId!==lastDelayedResponseId){
                
                lastDelayedResponseId=delayedResponseId;
                const delayValue=list[i].metadata.id

                console.log(`Last delayedText event index: ${i}, ${lastDelayedResponseId} Delay in sec: ${delayValue} `);

                return delayValue;
            }
        }
    }
}

/**
 * loadConversation(u)
 * -------------------
 * Loads and renders the full conversation history for the given user from the Rasa backend.
 * @param {string} u - User ID
 */
// LOAD CONVERSATION WITH TRACKER
export function loadConversation(u) {
    retrieveServer().then(() => {
        //console.log('conversation User:', u);

        const url = `${BotServer}/track/${u}`;

        fetch(url, {
            method: "GET",
            headers: {
                "Content-Type": "application/json"
            }
        })
        .then(response => response.json())
        .then(data => {
            let trackerList = data.events;
            let loadMessages = [];
            //console.log('trackerList', trackerList);

            trackerList.forEach((item) => {
                if (item.event === 'user' || item.event === 'bot') {
                    loadMessages.push(item);
                }
            });

            (function swapNullTextElements(arr) {
                for (let i = 0; i < arr.length - 1; i++) {
                    if (arr[i].event==='bot' && arr[i].text === null) {
                        if(arr[i + 1].event === 'bot'){
                            [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]]; // Swap
                        i++;
                        }
                    }
                }
                return arr;
            })(loadMessages)
            //swapNullTextElements(loadMessages);

            {LOGGING && console.log('loaded Messages', loadMessages)};

            (function checkLoad(){//for menu integration
                if(loadMessages.length===0){
                    const initial=document.querySelector('.chat.incoming.initial');
                    initial.style.opacity=1;
                    generateIntentResponse(initial, u,'welcome')
                    //welcome message when talking for the first time to bot (no loaded Messages)
                }
                else{
                    renderConversation(loadMessages, u);
                    // render the loaded conversation messages
                }
            })();
            
            
        })
        .catch(error => {
            console.error('Error fetching tracker:', error);
        });
    });
}

/**
 * renderConversation(loadMessages, u)
 * -----------------------------------
 * Renders all user and bot messages from the loaded conversation history.
 * Adds a visual separator for saved conversations.
 * @param {Array} loadMessages - Array of message events
 * @param {string} u - User ID
 */
async function renderConversation(loadMessages, u) {
    const initial=document.querySelector('.chat.incoming.initial');
    
    for (const item of loadMessages) {
        if (item.event === 'user') {
            await renderUserMessage(item);
        } else if (item.event === 'bot') {
            await renderBotMessage(item, u);
            chatbox.scrollTo(0, chatbox.scrollHeight);

        }
    }

    if(initial.querySelector('#wave .dot')){
        initial.style.opacity=0;
    }
    else if(!initial.querySelector('#wave .dot')){
        initial.style.opacity=1;
    }

    const line=document.createElement('hr');
    const text=document.createElement('p');
    text.textContent='Αποθηκευμένη Συνομιλία';
    const loaded=document.createElement('div');
    loaded.setAttribute('class','loadedLine');
    loaded.appendChild(text);
    loaded.appendChild(line);
    loaded.style.marginBlock='40px';

    chatbox.appendChild(loaded);

}

/**
 * renderUserMessage(item)
 * ----------------------
 * Renders a user message from the conversation history.
 * @param {Object} item - Tracker event object
 */
async function renderUserMessage(item) {
    if (item.event === 'user') {
        if (item.text && !item.text.includes('EXTERNAL')) {
            const userMessage = document.createElement('li');
            userMessage.classList.add('chat', 'outgoing');
            userMessage.innerHTML = `<p class='userP'>${item.text}</p>`;
            chatbox.appendChild(userMessage);
        }
    }
}

/**
 * renderBotMessage(item, user)
 * ---------------------------
 * Renders a bot message from the conversation history, including extra content and timestamps.
 * @param {Object} item - Tracker event object
 * @param {string} user - User ID
 */
async function renderBotMessage(item, user) {
    if (item.event === 'bot') {
        if (item.metadata.utter_action === "utter_welcome") {
            const initMessage = document.querySelector('.chat.incoming.initial');
            if (initMessage) {
                initMessage.querySelector('#wave').innerHTML = item.text;
                textFormatting(initMessage.querySelector('p'), item.text);
            }
            renderResponseExtraContent(item.data, user);
            createTimeStamp(item.timestamp);
            
        } else if ((item.metadata.utter_action === undefined || item.metadata.utter_action !== "utter_welcome") && item.text!==null) {
            const botMessage = document.createElement('li');
            botMessage.classList.add('chat', 'incoming');
            const icon = document.createElement('span');
            const wave = document.createElement('p');
            wave.setAttribute('id', 'wave');
            wave.innerHTML = item.text;
            botMessage.appendChild(icon);
            botMessage.appendChild(wave);
            botMessage.style.marginTop = '20px';

            await injectBotIcon(botMessage);
            //for svg
            //await getAttrColor();
            //changeIncomingSVG_IconColor(botMessage, atrrColor); //for svg
            chatbox.appendChild(botMessage);
            textFormatting(botMessage.querySelector('p'), item.text);

            renderResponseExtraContent(item.data, user);
            createTimeStamp(item.timestamp);

        } else if ((item.metadata.utter_action === undefined || item.metadata.utter_action !== "utter_welcome") && item.text===null) {
            renderResponseExtraContent(item.data, user);
            createTimeStamp(item.timestamp);
        }
    }
}

/**
 * renderResponseExtraContent(itemData, user)
 * -----------------------------------------
 * Renders any extra content (images, carousels, quick replies) associated with a bot message.
 * @param {Object} itemData - Bot message data
 * @param {string} user - User ID
 */
async function renderResponseExtraContent(itemData, user) {
    if (itemData.image) {
        const botExtraContent = document.createElement('li');
        botExtraContent.classList.add('chat', 'incoming', 'extra-content');
        botExtraContent.innerHTML = `<img src='${itemData.image}'>`;
        chatbox.appendChild(botExtraContent);
    }

    if (itemData.attachment && itemData.attachment.payload && itemData.attachment.payload.elements) {
        await createCarousel(itemData, user);
    }

    if (itemData.quick_replies) {
        await createButtons(itemData, user);
    }
}