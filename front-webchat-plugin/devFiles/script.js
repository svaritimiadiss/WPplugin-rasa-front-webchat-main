//Code de https://www.codingnepalweb.com/create-chatbot-html-css-javascript/

import { togglerPulse } from './animations.js';
import { speechRecognition } from './speechRecognition.js';

import { generateIntentResponse, generateResponse, getBotStatus, restartBot, loadConversation } from './botScripts.js';
import { LOGGING } from './botScripts.js';
import { setupReminderInterval } from './botScripts.js';

// export const attrJSON= './attributes.json';
export const attrJS_OBJECT=window.botAttributes;
const rootUrl = window.location.origin;

//DOM ELEMENTS
const chatbotToggler = document.querySelector(".chatbot-toggler");
const startConvBtn = document.querySelector("#startConversation");
const restartConvBtn = document.querySelector("#restart");
const closeBtn = document.querySelector(".close-btn");
const chatbot = document.querySelector(".chatbot");
export const chatbox = document.querySelector(".chatbox");
const chatInput = document.querySelector(".chat-input textarea");
const sendChatBtn = document.querySelector(".chat-input #send-btn");
const openMenu = document.querySelector(".dot-menu span");


let user;
let userExpiry;

const welcomeMessage=document.querySelector(".incoming");

let userMessage = null; // Variable to store user's message

// const inputInitHeight = chatInput.scrollHeight;
const inputInitHeight = 54;//initial height for textarea 50PX BUT SCROLLHEIGHT AFFECTS, SO 54
let placeholderText;//for changing the placeholder text

/*
 * User Session Initialization and Management (on window load)
 * -----------------------------------------------------------
 * This section handles the initialization of the chatbot front-end when the page loads.
 * It manages user identification and session persistence using localStorage, ensuring each user
 * has a unique, time-limited ID. The logic is as follows:
 *
 * - Removes any previous BotServer state from localStorage to ensure a clean start.
 * - Attempts to retrieve an existing user ID and its expiration date from localStorage.
 * - Initializes core UI and bot features (status check, attributes, quick actions, microphone).
 * - If no user is found, generates a new unique user ID and stores it with an expiration date.
 * - If a user exists, checks if the session is still valid; if expired, creates a new user.
 * - If the session is valid, loads the previous conversation and prepares the UI accordingly.
 *
 * Helper functions:
 *   - createUser(): Generates a new user ID and stores it with an expiration date.
 *   - setUserWithExpiry(value, days): Stores the user ID and its expiration in localStorage.
 *   - checkUserExpirationDate(expire): Checks if the stored user session is still valid; renews if expired.
 *
 * This mechanism ensures that each user has a persistent but time-limited session, supporting
 * personalized conversations and session management across visits.
 */

window.addEventListener("load", function() {
    togglerPulse()

    localStorage.removeItem('BotServer');//clears the BotServer from the localstorage

    user = localStorage.getItem('User');
    userExpiry = localStorage.getItem('UserExpiration');

    getBotStatus();
    fetchAttributes();
    quickActions();
    microphone();

    if(!user){
        createUser();

    }else if(user){
        checkUserExpirationDate(userExpiry);

    }

    function createUser(){
        var userB = Math.round(+new Date()/1000);
        var userA = createRandomString(3);

        user = "front-webchat-"+userA+"-"+userB;
        
        const data = attrJS_OBJECT;
        setUserWithExpiry(user,data.userStoredDays)
        console.log('created user:',user)
    }

    function setUserWithExpiry(value, days) {
        days = Number(days); 
        const now = new Date();
        now.setDate(now.getDate() + days); // Adds days and adjusts for month/year boundaries
        const expiry=now.toISOString();

        localStorage.setItem("User", value);
        localStorage.setItem("UserExpiration", JSON.stringify(expiry));
    }
      
    function checkUserExpirationDate(expire){
        const now = new Date();
        const expirationDate = new Date(JSON.parse(expire));

        if (now > expirationDate) {
            createUser();
        } else {
            console.log("User is still valid:", user);
            console.log('loaded user:',user)

            introShown=true;
            //close the menu on restart click
            opened=true;
            menuOpening();

            loadConversation(user);
        }
    }
});


function createRandomString(length) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}


// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON and COLOR //
let useSVGforNextMessage=false;
let SVG_icon;//INCOMING MESSAGE ICON//
let SVG_icon_color;//INCOMING MESSAGE COLOR
export function changeIncomingSVG_IconColor(createdIncoming,colorSVG) {
        // Get the embedded SVG document
        var svgobject=createdIncoming.querySelector('object');
        svgobject.addEventListener('load', function() {
            var svgDocChat = svgobject.contentDocument;
            // Get the SVG elements you want to change
            var iconPaths = svgDocChat.querySelectorAll('.icon-path');

            iconPaths.forEach((path) => {
                path.style.fill = colorSVG;
            });
        });
        
}

// FOR INJECTING DYNAMICALLY THE INCOMING MESSAGE ICON BASED ON INTEGRATED BOT //
export async function injectBotIcon(incoming) {// FOR INJECTING DYNAMICALLY THE INCOMING MESSAGE ICON BASED ON INTEGRATED BOT //

    // try {
    //     const response = await fetch(attrJSON);
    //     const data = await response.json();
    const data = attrJS_OBJECT

        let BotIcon;
        // Retrieve BotServer from localStorage
        const BotServerState = localStorage.getItem('BotServer');
        // console.log('testt',BotServersState)
        if (BotServerState) {
            const StorageData = JSON.parse(BotServerState);

            StorageData.forEach((server) => {
                if (server.active) {
                    BotIcon = server.icon;
                }
            });
            incomingSVG_Icon(incoming,BotIcon);

        }else{
            data.BotServer.forEach((server)=>{
                if(server.active){
                    BotIcon = server.icon;;
                }
            })
            incomingSVG_Icon(incoming,BotIcon);
        }

        // Function to inject the SVG icon into the incoming message element
        function incomingSVG_Icon(createdIncoming, icon) {
            const svgObject = createdIncoming.querySelector('span');
            if (svgObject) {
                //svgObject.innerHTML = `<object class='svg-icon-chat' type="image/svg+xml" data="${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${icon}"></object>`; //for svg
                svgObject.innerHTML = `<img src='${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${icon}'>`; //modified for png image
            }
            
        }



    // } catch (error) {
    //     console.error('Error loading attributes:', error);
    // }
    // return null; 

}
//

/**
 * Chat Bubble Creation and Icon Injection
 * --------------------------------------
 * Functions in this section handle the creation of chat message bubbles for both user and bot messages,
 * as well as the dynamic injection and coloring of bot icons in incoming messages.
 *
 * - changeIncomingSVG_IconColor(): Dynamically changes the color of SVG icons in incoming messages.
 * - injectBotIcon(): Injects the appropriate bot icon (SVG or PNG) into the incoming message bubble based on the active bot.
 * - createChatLi(): Creates a chat <li> element for user or bot messages, supporting both text and icon content.
 *
 * These utilities ensure that the chat UI is visually consistent and reflects the current bot's branding.
 */
export const createChatLi = (message, className) => {
    // Create a chat <li> element with passed message and className
    const chatLi = document.createElement("li");
    chatLi.classList.add("chat", `${className}`);
    let chatContent = className === "outgoing" ? `
                                                  <p class="userP"></p>
                                                     
                                                ` 
                                               : `<span class="material-symbols-outlined">&#129302;</span>
                                                    <p id="wave">
                                                        <span class="dot"></span>
                                                        <span class="dot"></span>
                                                        <span class="dot"></span>
                                                    </p>`;

    // FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON //                                               
    let chatContentSVGicon = className === "outgoing" ? `
                                                <p class="userP"></p>
                                                    
                                                ` 
                                                : `<span class="material-symbols-outlined">${SVG_icon}</span>
                                                    <p id="wave">
                                                        <span class="dot"></span>
                                                        <span class="dot"></span>
                                                        <span class="dot"></span>
                                                    </p>`;
    if(!useSVGforNextMessage){
        chatLi.innerHTML = chatContent;
    }
    else{
        chatLi.innerHTML = chatContentSVGicon;
    }
    chatLi.querySelectorAll(".userP").forEach((p)=>{
        p.textContent = message;
    })
    return chatLi; // return chat <li> element
}

/**
 * Chat Input Handling and Message Sending
 * --------------------------------------
 * This section manages user input, message sending, and the display of outgoing and incoming chat bubbles.
 *
 * - handleChat(): Handles sending a user message, appending it to the chatbox, and displaying a loading bubble for the bot response.
 * - senderTimeStamp(): Appends a timestamp to the user's message after a delay, indicating when it was send and read.
 * - Event listeners for chat input and send button: Support sending messages via Enter key or button click, and auto-resize the textarea.
 *
 * This logic provides a responsive and interactive chat experience for the user.
 */
const handleChat = () => {
   
    userMessage = chatInput.value.trim(); // Get user entered message and remove extra whitespace
    if(!userMessage) return;

    // Clear the input textarea and set its height to default
    chatInput.value = "";
    chatInput.style.height = '50px';

    // Append the user's message to the chatbox
    //chatbox.appendChild(createChatLi(userMessage, "outgoing"));
    const theWrittenUserMessage = chatbox.appendChild(createChatLi(userMessage, "outgoing")).querySelector("p");
    chatbox.scrollTo(0, chatbox.scrollHeight);
    
    // Display "..." message while waiting for the response
    const incomingChatLi = createChatLi("", "incoming");
    chatbox.appendChild(incomingChatLi);
     
    injectBotIcon(incomingChatLi).then(()=>{
        //changeIncomingSVG_IconColor(incomingChatLi,SVG_icon_color);// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR for svg//
    })
    
    //reset textarea buttons on send
    resetIcons(svgIcon);

    setTimeout(() => {
        generateResponse(incomingChatLi,user,theWrittenUserMessage.innerHTML,true);//call the bot to answer the text
        chatbox.scrollTo(0, chatbox.scrollHeight);
		senderTimeStamp(theWrittenUserMessage);
    }, 200);
    
}

chatInput.addEventListener("input", () => {
    // Adjust the height of the input textarea based on its content
    chatInput.style.height = `${inputInitHeight}px`;
    chatInput.style.height = `${chatInput.scrollHeight}px`;
});

chatInput.addEventListener("keydown", (e) => {
    // If Enter key is pressed without Shift key and the window 
    // width is greater than 800px, handle the chat
    if(e.key === "Enter" && !e.shiftKey && window.innerWidth > 800) {
        e.preventDefault();
        handleChat();
        
    }
});

sendChatBtn.addEventListener("click", handleChat);

//SENDER TIMESTAMP 
function senderTimeStamp(message) {
    const date=new Date();
    const dayNumber = date.getDate();
    // const day = date.toLocaleDateString('en-US', { weekday: 'long' });
    const time = new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' });
    const month = date.toLocaleDateString('el-GR', { month: 'short' });
    // const year = date.getFullYear();

    const nextElement = document.createElement('li');
    nextElement.classList.add('chat','outcoming');
    chatbox.appendChild(nextElement);

    // Create a new span element for the timestamp
    const timeStamp = document.createElement('p');
    timeStamp.classList.add('timeStampSender');

    message.parentElement.insertAdjacentElement('afterend', timeStamp);

    setTimeout(() => {
        timeStamp.innerHTML = dayNumber+' '+month+' '+time+' Διαβάστηκε.';
    },60000); // 60000 milliseconds (60 seconds) delay

}


/**
 * Chatbot UI Controls and Menu Management
 * --------------------------------------
 * Functions here control the visibility and behavior of the chatbot interface, including toggling the intro popup,
 * starting/restarting conversations, clearing messages, and managing the menu state.
 *
 * - toggle_Intro_or_Bot(): Switches between the intro popup and the main chatbot UI.
 * - startConversation(): Starts a new conversation and displays the welcome message.
 * - restartConversation(): Resets the chat, clears messages, and restarts the bot session.
 * - clearMessages(): Removes all chat bubbles and resets the UI to its initial state.
 * - menuOpening(), hideMenuButtonsInitial(): Manage the opening/closing and initial hiding of menu elements.
 *
 * These controls ensure a smooth and user-friendly chatbot experience.
 */

//TOGGLER BUTTON FUNCTIONS
setTimeout(()=>{chatbotToggler.style.opacity="1";},100)//for smooth color attribute changing

let introShown = false;
function toggle_Intro_or_Bot() {
    if (!introShown) {
        document.querySelector('#as24rsbot-container #introPopup').classList.toggle("show");
    }else {
        document.getElementById('as24rsbot-container').classList.toggle("show-chatbot");
    }
}

function startConversation() {
    document.querySelector('#as24rsbot-container #introPopup').classList.remove("show");
    document.getElementById('as24rsbot-container').classList.add("show-chatbot");
    generateIntentResponse(welcomeMessage, user,'welcome');
    introShown = true;

    hideMenuButtonsInitial();
}

//restart conversation, cleares messages and sends welcomeMessage
function restartConversation() {

    localStorage.removeItem('BotServer');//clears the BotServer from the localstorage
    restartBot(user);//restart with basic bot because localStorage cleared

    clearMessages();
    injectBotIcon(welcomeMessage).then(()=>{
        //changeIncomingSVG_IconColor(welcomeMessage,SVG_icon_color);// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR //
    })
    welcomeMessage.style.opacity=1;//make visible, loadConveration reasons
    generateIntentResponse(welcomeMessage, user,'welcome');
    
    //close the menu on restart click
    opened=true;
    menuOpening();
}

// Clear all the messages
function clearMessages(){
    document.querySelectorAll('.outgoing').forEach((ou)=>{
        ou.remove();
    });
    document.querySelectorAll('.incoming:not(.initial)').forEach((inc)=>{
        inc.remove();
    });
    document.querySelectorAll('.timeStamp').forEach((t)=>{
        t.remove();
    });
    document.querySelectorAll('.timeStampSender').forEach((t)=>{
        t.remove();
    });
    document.querySelectorAll('p').forEach((p)=>{
        p.style.display = 'flex';
    });
    document.querySelector('.initial').children[1].innerHTML=`  <span class="dot"></span>
                                                                <span class="dot"></span>
                                                                <span class="dot"></span>
                                                            `;
	const loadedLine=document.querySelector('.loadedLine');
    if(loadedLine){
        loadedLine.remove();
    }
}

function menuOpening(){
    
    // console.log(opened);
    if(opened===false){
        document.querySelector('.chatbot .menu').style.opacity='1';
        document.querySelector('.chatbot .menu').style.height='auto';//for not affecting the carousel buttons
        openMenu.classList.add('dot-menu-opened');
        document.querySelectorAll('.menu-elems > div, .menu-elems > a').forEach((d)=>{//for not affecting the carousel buttons
            d.style.pointerEvents='auto';
            d.style.display='flex';
        });
        opened=true;
    }
    else{
        document.querySelector('.chatbot .menu').style.opacity='0';
        document.querySelector('.chatbot .menu').style.height='0px';//for not affecting the carousel buttons
        openMenu.classList.remove('dot-menu-opened');
        document.querySelectorAll('.menu-elems > div, .menu-elems > a').forEach((d)=>{//for not affecting the carousel buttons
            d.style.pointerEvents='none';
            d.style.display='none';
        });
        opened=false;
    }
    
}
function hideMenuButtonsInitial(){//initial hides the menu buttons,// //for not affecting the carousel buttons
    document.querySelectorAll('.menu-elems > div, .menu-elems > a').forEach((d)=>{//for not affecting the carousel buttons
        d.style.display='none';
    });
}
//opens menu
let opened=false;
// openMenu.addEventListener("click", menuOpening);
chatbot.addEventListener('click', function(event){   
    if (openMenu.contains(event.target)){
      menuOpening();
    }else {
        if(opened){
          menuOpening();
          opened=false
        }
    }
});


//reset the textarea buttons
const svgIcon = document.querySelectorAll(".svg-icon-inputarea");
function resetIcons(icons){
    icons.forEach(()=>{
        icons[0].style.display='block'
        icons[1].style.display='block'
        icons[2].style.display='none'
    })
}
//textarea buttons UX
function textareaButtonsState(){
    const textarea = document.querySelector('textarea');
    //initial state
    svgIcon.forEach(()=>{
        svgIcon[2].style.display='none';
    })
    textarea.addEventListener("focus", () => {
        svgIcon.forEach(()=>{
            svgIcon[0].style.display='none';
            svgIcon[1].style.display='none';
            svgIcon[2].style.display='block';

            //reset quick actions
            document.querySelector('.quick-actions').style.opacity='0';
            opened_qa = false;
        })
        
    });
    textarea.addEventListener("blur", () => {
        if(textarea.value ===''){
            resetIcons(svgIcon);
        }
    });
}
textareaButtonsState();



// Add event listeners
chatbotToggler.addEventListener("click", toggle_Intro_or_Bot);
startConvBtn.addEventListener("click", startConversation);
restartConvBtn.addEventListener("click",()=>{restartConversation()});


//default
closeBtn.addEventListener("click", () => document.getElementById('as24rsbot-container').classList.remove("show-chatbot"));// fro closing bot on mobile
// chatbotToggler.addEventListener("click", () => document.getElementById('as24rsbot-container').classList.toggle("show-chatbot"),generateIntentResponse(welcomeMessage,user));

/**
 * Dynamic Attribute Fetching and UI Styling
 * ----------------------------------------
 * The fetchAttributes() function dynamically loads bot configuration and UI attributes from the global attribute object.
 * It updates the chatbot's appearance, menu, quick actions, and icons based on the current bot's settings.
 *
 * - Dynamically sets intro text, bot icons, menu options, quick actions, and color styles.
 * - Ensures the UI reflects the active bot and user preferences.
 *
 * This mechanism allows for flexible configuration without code changes.
 */

//DYNAMICALLY FETCH ALL THE BOT ATTRIBUTES VALUES FOT HANDLING THE UI CREATION
const fetchAttributes =()=>{
   
    const botIcon=document.querySelector("#botIcon");
    const botIconIntro=document.querySelector(".firstblock span");
    const botIntroTitle=document.querySelector(".firstblock h2");
    const botIntroStartButton=document.querySelector("#startConversation");
    const botIconChat=document.querySelector(".chat.incoming span");
    const headerTitle=document.querySelector('.chatbot header h2');
    const headerSubTitle=document.querySelector('.chatbot header h6');
    const botToggler=document.querySelector(".chatbot-toggler");
    const menuPolicy=document.querySelector(".chatbot .menu-elems a");
    const menuCustomOption=document.querySelector(".chatbot .menu-elems #customOption");
    const quickActions=document.querySelector(".quick-actions");
    // const footerInfo=document.querySelector(".chat-footer a");


    // fetch(attrJSON)
    //     .then(response => response.json())
    //     .then(data => {
    const data = attrJS_OBJECT;

        // TEXT ON INTRO

        const introData=data.textContent.intro;//IS AN OBJECT
        
        botIntroTitle.textContent=introData.title;
        botIntroStartButton.textContent=introData.startButton;

        Object.entries(introData).forEach(([key, value]) => {
            // Check if the key contains 'text'
            if (key.includes('text')) {
                const pIntro = document.createElement('p');
                pIntro.textContent = value; // Use the value for text content
                document.querySelector('.secblock').appendChild(pIntro);
            }
        });

        botIconIntro.innerHTML=`<img src='${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${data.togglerIcon}'>`;

        let activeBotIcon;
        data.BotServer.forEach((server)=>{
            if(server.active){
                activeBotIcon=server.icon;
            }
        })
        botIcon.innerHTML=`<img src='${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${activeBotIcon}'>`;
        //botIconChat.innerHTML=`<object class='svg-icon-chat' type="image/svg+xml" data="${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${activeBotIcon}"></object>`;//for initial message (svg)
        botIconChat.innerHTML=`<img src='${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${activeBotIcon}'>`;//for initial message (jpg image)

        for(let i=0;i<botToggler.children.length;i++){
            botToggler.children[0].innerHTML=`<img src='${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${data.togglerIcon}' class='icon'>`;
        }

        useSVGforNextMessage=true;
        // SVG_icon=`<object class='svg-icon-chat' type="image/svg+xml" data="${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${activeBotIcon}"></object>`;//for dynamic adding of the svg icon in the created incoming messages
        SVG_icon=`<img src="${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${activeBotIcon}">`;//for dynamic adding of the icon in the created incoming messages


        //OPENED CHAT INTERFACE

        headerTitle.textContent = data.textContent.headerTitle;
        headerSubTitle.textContent = data.textContent.headerSubtitle;
        placeholderText = data.textContent.chatPlaceholder;
        chatInput.placeholder = placeholderText;
        menuPolicy.setAttribute('href',data.links.policyLink);

        if(data.menuCustomOption && data.menuCustomOption.name){
            menuCustomOption.querySelector('.title').textContent= data.menuCustomOption.name;
            menuCustomOption.addEventListener('click', ()=> handleCustomOption(data.menuCustomOption.name)) 
        }else{
            const customOpt=document.querySelector('#customOption');
                
            customOpt.previousElementSibling.remove();
            customOpt.remove();

            const policy=document.querySelector('#usagepolicy');
            policy.style.borderRadius='0px 0px 10px 10px';
        }
        

        // footerInfo.setAttribute('href',data.links.footerLink);

        
        //adding the bot icons in menu
        data.BotServer.forEach((server, index) => { // LOOP THROUGH OBJECT VALUES

            const div = document.createElement('div');
        
            const botBox = document.querySelector('.select-bot');
            botBox.appendChild(div);
        
            if (server.icon==='bot_icon.svg') {
                const content=document.createElement('div');
                content.classList.add('option-content');
                const iconcont=document.createElement('div');
                iconcont.classList.add('iconContainer');

                const svg = document.createElement('object');
                svg.setAttribute('class', 'svg-icon-select');
                svg.setAttribute('type', 'image/svg+xml');
                svg.setAttribute('data', `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${server.active ? activeBotIcon : server.icon}`);
                iconcont.appendChild(svg);

                const name=document.createElement('p');
                name.classList.add('botName');
                name.textContent=server.name;

                content.appendChild(iconcont);
                content.appendChild(name);

                div.appendChild(content);


            } else {
                const content=document.createElement('div');
                content.classList.add('option-content');
                const iconcont=document.createElement('div');
                iconcont.classList.add('iconContainer');

                const img = document.createElement('img');
                img.setAttribute('src', `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/bot_icon/${server.active ? activeBotIcon : server.icon}`);
                img.setAttribute('alt', 'Bot Icon');

                iconcont.appendChild(img);

                const name=document.createElement('p');
                name.classList.add('botName');
                name.textContent=server.name;

                content.appendChild(iconcont);
                content.appendChild(name);

                div.appendChild(content);
            }
        });
        //add the transference option on each icon element in the menu
        data.BotServer.forEach((server, index) => {
            
            const url = server.boturl;
            const start = url.indexOf('://') + 3;
            const end = url.indexOf('.', start);
            let extractedValue = url.substring(start, end);
            // console.log(`Bot ${index + 1}: ${extractedValue}`);

            // Get the specific bot element that corresponds to this option by index or another unique identifier
            const optionDiv = document.querySelector(`#bot-integration .select-bot div:nth-child(${index + 1})`);
            const iconContainer = optionDiv.querySelector('.iconContainer');

            if(optionDiv) {
                optionDiv.setAttribute('bot', extractedValue);
                iconContainer.addEventListener('click', () => {
                    const selectedOption = optionDiv.getAttribute('bot');
        
                    clearMessages();
                    integrationFromMenu(selectedOption, server.boturl);
        
                    opened = true;
                    menuOpening();
                });

                // Check for an <object> element inside iconContainer
                const objectChild = iconContainer.querySelector('object');
                if (objectChild) {
                    // Wait for the <object> to load its content
                    objectChild.addEventListener('load', () => {
                        const svgElement = objectChild.contentDocument;
                        const svg = svgElement.querySelector('svg');
            
                        if (svg) {
                            svg.addEventListener('click', () => {
                                const selectedOption = optionDiv.getAttribute('bot');
            
                                clearMessages();
                                integrationFromMenu(selectedOption, server.boturl);
            
                                opened = true;
                                menuOpening();
                            });
                        }
                    });
                }
            }

            //removes the section from menu if no more than 1 bots
            if(data.BotServer.length === 1){
                const botSection=document.querySelector('#bot-integration');
                
                botSection.nextElementSibling.remove();
                botSection.remove();
            }

            

        });

        //QUICK ACTIONS
        
        data.quickActions.forEach((action)=>{
            // Create a button element
            const button = document.createElement('button');
            button.setAttribute('intent_text', action.title);
        
            // Create a span element to wrap the object
            const span = document.createElement('span');
        
            // Create the <object> element for the SVG
            const svgObject = document.createElement('object');
            svgObject.classList.add('svg-qa-icon');
            svgObject.setAttribute('type', 'image/svg+xml');
            svgObject.setAttribute('data', `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/quick_actions/${action.icon}`);
        
            // Append the <object> to the span
            span.appendChild(svgObject);
        
            // Append the span and the action title to the button
            button.appendChild(span);
            button.appendChild(document.createTextNode(action.title));
        
            // Append the button to the container
            quickActions.appendChild(button);

            button.addEventListener('click',()=>{quickActionsHandling(button)})

            // Check for an <object> element inside button
            const objectChild = button.querySelector('object');
            if (objectChild) {
                // Wait for the <object> to load its content
                objectChild.addEventListener('load', () => {
                    const svgElement = objectChild.contentDocument;
                    const svg = svgElement.querySelector('svg');
                    if (svg) {
                        svg.addEventListener('click', ()=>{quickActionsHandling(button)});
                    }
                });
            }

        })
        
        //DYNAMIC STYLING WITH ATTRIBUTE COLOR VALUES
        
        const attrStyles = `

            #as24rsbot-container #introPopup .firstblock{
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 30%);
            }
            #as24rsbot-container #startConversation{
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 20%);
            }

            #as24rsbot-container .chatbot header, .chatbot-toggler{
                background-color: ${data.colors.PrimaryColor} !important;
            }  
     
            #as24rsbot-container .chatbot header .dot-menu span,
            #as24rsbot-container .chatbot header .close span {
                color:${data.colors.PrimaryColor};
            }
            #as24rsbot-container .chatbot .menu{
                border: 0.5px solid color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 33%);
            }
            #as24rsbot-container #restart .title{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 30%);
            }
            #as24rsbot-container #bot-integration .title{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 30%);
            }
            #as24rsbot-container #usagepolicy .title{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 30%);
            }
            #as24rsbot-container #customOption .title{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 30%);
            }   
            #as24rsbot-container .chatbot .menu .menu-elems hr{
                border: 0.5px solid color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 70%);
            }
            #as24rsbot-container .dot-menu-opened{
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 70%) !important;
            }  
            #as24rsbot-container .chatbot .menu #restart:hover,
            #as24rsbot-container .chatbot .menu #bot-integration:hover,
            #as24rsbot-container .chatbot .menu a:hover #usagepolicy,
            #as24rsbot-container .chatbot .menu #customOption:hover{
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 90%);
            }
            #as24rsbot-container .chatbot header .close span:hover {
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 70%);
            }


            #as24rsbot-container .chatbox .outgoing p{
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 30%);
            } 
            #as24rsbot-container .chat-input #send-btn{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 54%);
            }
            #as24rsbot-container .chat-input textarea{
                border: 2px solid color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 70%);
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 90%);
            }
            #as24rsbot-container .chat-input textarea::placeholder{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 10%);
            }
            #as24rsbot-container .chat-input textarea:hover{
                border: 2px solid color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 33%);
            }
            #as24rsbot-container .chat-input textarea:focus{
                color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 33%);
                background-color: #FFFFFF
            }

            #as24rsbot-container .chat-input .quick-actions button{
                background-color: color-mix(in srgb, ${data.colors.PrimaryColor}, #FFFFFF 90%);
            }

            #as24rsbot-container .icon-path.qa{
                fill:red !important;
            }

            #as24rsbot-container .chatbox .incoming span img{
                 outline: 1px solid ${data.colors.PrimaryColor}
             }

             #as24rsbot-container header{
                 h2,h6, span{
                     color: ${data.colors.HeaderText};
                 }
                 .material-symbols-outlined{
                     background-color: ${data.colors.HeaderText};
                 }
             }
 
             #as24rsbot-container .chatbot .chatbox{
                 background-color: ${data.colors.Background};
             }
 
             #as24rsbot-container .chatbox .incoming p{
                 background-color: ${data.colors.BotBubble};
                 border-color: ${data.colors.BotBubbleBorder};
                 color: ${data.colors.BotText};
             }
 
             #as24rsbot-container .chatbox .outgoing p{
                 background-color: ${data.colors.UserBubble};
                 border-color: ${data.colors.UserBubbleBorder};
                 color: ${data.colors.UserText};
             }
 
             #as24rsbot-container .chatbox .incoming.extra-content .btn-cont button{
                 background-color: ${data.colors.BotBubble};
                 border-color: ${data.colors.BotBubbleBorder};
                 color: ${data.colors.BotText};
             }
 
             #as24rsbot-container .chatbox .incoming.extra-content .carousel{
                 background-color: ${data.colors.BotBubble};
 
                 h4{
                     color: ${data.colors.BotText};
                 }
                 button,button:hover{
                     background-color: ${data.colors.BotBubble};
                     border-color: ${data.colors.BotBorder};
                     color: ${data.colors.BotText};
                 }
             }
 
             #as24rsbot-container .timeStamp, .timeStampSender{
                 color: ${data.colors.chatDetails};
             }
 
             #as24rsbot-container .loadedLine{
                 color: ${data.colors.chatDetails};
                 hr{
                     border-color: ${data.colors.chatDetails};
                 }
             }
        `;


        chatInput.addEventListener('input',colorChange);
        chatInput.addEventListener('blur',colorChangeBlur);

        function colorChange(){
            const send=document.querySelector('.chat-input #send-btn');
            send.style.color = data.colors.PrimaryColor;
            chatInput.style.color="#333333"

        }
        function colorChangeBlur(){
            document.querySelector('.chat-input #send-btn').style.color = '';
        }
        
        // change the color of the SVG
        function colorChangeSVG(){

            document.querySelectorAll('.svg-icon-menu').forEach((svgObject) => {
                    // Get the embedded SVG document
                    var svgDoc = svgObject.contentDocument;
                    // Get the SVG element you want to change
                    var icon_path = svgDoc.querySelectorAll('.icon-path');
                    icon_path.forEach((path)=>{
                        path.style.stroke='color-mix(in srgb,'+data.colors.PrimaryColor+', #000000 30%)';
                        
                    })
            });
            // FOR ADDING DYNAMICALLY THE INITIAL ICON COLOR FROM THE MESSAGE //
            // Wait for the SVG object to load
            // document.querySelector('.svg-icon-chat').addEventListener('load', function() {
            //     // Get the embedded SVG document
            //     let svgObject = document.querySelector('.svg-icon-chat');
            //     var svgDocChat = svgObject.contentDocument;
            //     // Get the SVG elements you want to change
            //     var iconPaths = svgDocChat.querySelectorAll('.icon-path');

            //     iconPaths.forEach((path) => {
            //         path.style.fill = `color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 10%)`;
            //     });
            //     SVG_icon_color=`color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 10%)`;// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR //
                
            // });

            const select_bot_icon = document.querySelector('.svg-icon-select');

            if(select_bot_icon){
                select_bot_icon.addEventListener('load', function() {
                    // Get the embedded SVG document
                    let svgObject = document.querySelector('.svg-icon-select');
                    var svgDocChat = svgObject.contentDocument;

                    // Get the SVG elements you want to change
                    var iconsvg = svgDocChat.querySelector('svg');
                    iconsvg.style.cursor='pointer';

                    var iconPaths = svgDocChat.querySelectorAll('.icon-path');

                    iconPaths.forEach((path) => {
                        path.style.fill = `color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 10%)`;
                    });
                    SVG_icon_color=`color-mix(in srgb, ${data.colors.PrimaryColor}, #000000 10%)`;// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR //
                    
                });
            }
            
            document.querySelectorAll('.svg-icon-inputarea').forEach((svgObject) => {
                // Add an event listener for the load event
                
                    // Get the embedded SVG document
                    var svgDoc = svgObject.contentDocument;

                    // Get the SVG elements you want to change
                    var iconsvg = svgDoc.querySelector('svg');
                    iconsvg.style.cursor='pointer';

                    var icon_paths = svgDoc.querySelectorAll('.icon-path');
    
                    icon_paths.forEach((path) => {
                        if (path.getAttribute('fill')) {
                            path.style.fill = 'color-mix(in srgb,' + data.colors.PrimaryColor + ', #FFFFFF 54%)';
                            
                            svgObject.addEventListener('mouseover', function() {
                                path.style.fill = 'color-mix(in srgb,' + data.colors.PrimaryColor + ', #FFFFFF 33%)';
                            });
        
                            svgObject.addEventListener('mouseleave', function() {
                                path.style.fill = 'color-mix(in srgb,' + data.colors.PrimaryColor + ', #FFFFFF 54%)';
                            });
                        }
                        if (path.getAttribute('stroke')) {
                            path.style.stroke = data.colors.PrimaryColor;
                        }
                    });
            });

            document.querySelectorAll('.svg-qa-icon').forEach((svgObject) => {
                // Add an event listener for the load event
                svgObject.addEventListener('load', function() {
                    // Get the embedded SVG document
                    var svgDoc = svgObject.contentDocument;

                    // Get the SVG elements you want to change
                    var iconsvg = svgDoc.querySelector('svg');
                    iconsvg.style.cursor='pointer';

                    var icon_paths = svgDoc.querySelectorAll('.icon-path');
    
                    icon_paths.forEach((path) => {
                        if (path.getAttribute('fill')) {
                            path.style.fill = 'color-mix(in srgb,' + data.colors.PrimaryColor + ', #000000 10%)';
                        }
                    });
                });
            });

        }

        // .chatbot .chat-input, .chatbot .chat-input textarea{
        //     background-color: ${data.colors.FifthColor};
        // }
        // .chatbox .incoming span{
        //     background-color:${data.colors.NeutralsGrey};
        // } 
        // .chatbot .chatbox{
        //     background-color: ${data.colors.NeutralsWhite};
        // }
        
        //ADD THE DYNAMIC STYLING WITH ATTRIBUTE VALUES

        const customstyles = document.querySelector('#as24rsbot-container #dynamic-styles');
        customstyles.innerHTML = attrStyles;
	    colorChangeSVG();
	    document.getElementById('as24rsbot-container').removeAttribute("style");
		document.getElementById('as24rsbot-container').classList.add('botShown');
        chatbotToggler.style.opacity="1";
        
    //     })
    // .catch(error => console.error('Error loading attributes:', error));

}


/**
 * Change the active Bot from Menu
 * ---------------------
 * The integrationFromMenu() function changes the active bot based on user selection from the menu.
 * It updates the BotServer state in localStorage and refreshes the conversation with the new bot context.
 *
 * - selected: The identifier of the selected bot.
 * - bot_url: The URL of the bot to be integrated.
 * - integrationHandle (optional): A flag to control integration handling behavior.
 *
 * This function enables dynamic switching between different bot integrations within the same chat interface.
 */

//CHANGE BOT FROM MENU
function integrationFromMenu(selected,bot_url,integrationHandle=true){
    // fetch(attrJSON)
    //     .then(response => response.json())
    //     .then(data => {
    const data = attrJS_OBJECT;

        if(bot_url.includes(selected)){
            // console.log(bot_url)
            // selectedBotUrl=bot_url;
            data.BotServer.forEach((server)=>{
                if(server.boturl===bot_url){
                    server.active=true;
                }
                else{
                    server.active=false;
                }
            })
            {LOGGING && console.log('BotServers STATE',data.BotServer)};

            // Save the updated BotServer data to localStorage
            localStorage.setItem('BotServer', JSON.stringify(data.BotServer));
            injectBotIcon(welcomeMessage).then(()=>{
                //changeIncomingSVG_IconColor(welcomeMessage,SVG_icon_color);// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR //
            })
            //restartRasa(user);
            //generateIntentResponse(welcomeMessage,user,'welcome')
            setupReminderInterval(user,true,integrationHandle)
            loadConversation(user)
        }
    //     })
    // .catch(error => console.error('Error loading attributes:', error));
}

// CUSTOM TEXT TO BE SEND FROM MENU e.x Πληροφορίες
function handleCustomOption(message){
    const incomingChatLi = createChatLi("", "incoming");

    incomingChatLi.style.marginTop = '20px';
    chatbox.appendChild(incomingChatLi);
    chatbox.scrollTo(0, chatbox.scrollHeight);//scroll the webchat to bottom when inoming message has bubbles
    injectBotIcon(incomingChatLi).then(()=>{
        //changeIncomingSVG_IconColor(incomingChatLi,SVG_icon_color);// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR //
    })

    generateResponse(incomingChatLi, user, message,true)
}

/**
 * Quick Actions
 * ---------------------------------------
 * Functions in this section handle the quick actions menu and microphone (speech recognition) integration.
 *
 * - quickActions(): Attaches event listeners to quick action icons for toggling the quick actions menu.
 * - quickActionsHandling(): Handles sending a message when a quick action button is clicked.
 * - toggleQA(): Shows or hides the quick actions menu.
 *
 * These features enhance user interaction and accessibility.
 */

//toggle the quick actions
let opened_qa=false;

//QUICK ACTIONS HANDLING FUNCTIONS

function quickActions(){
    document.querySelectorAll('.svg-icon-inputarea').forEach((svgObject) => {
            const svgDoc = svgObject.contentDocument;
            const qaElements = svgDoc.querySelectorAll('.qa');
            
            qaElements.forEach((qa) => {
                qa.addEventListener('click', toggleQA);
            });
        });
}


function quickActionsHandling(button){
    
    //send text on button click
    const intent_text =button.getAttribute('intent_text');

    const incomingChatLi = createChatLi("", "incoming");
    incomingChatLi.style.marginTop = '20px';
    chatbox.appendChild(incomingChatLi);
    chatbox.scrollTo(0, chatbox.scrollHeight);//scroll the webchat to bottom when inoming message has bubbles
    injectBotIcon(incomingChatLi).then(()=>{
        //for svg
        //changeIncomingSVG_IconColor(incomingChatLi,SVG_icon_color);// FOR ADDING DYNAMICALLY THE INCOMING MESSAGE ICON COLOR //
    })
    toggleQA();
    generateResponse(incomingChatLi, user, intent_text,true);
        
}

function toggleQA() {
    const quickActions = document.querySelector('.quick-actions');
    if (opened_qa === false) {
        quickActions.style.opacity = '1';
        document.querySelectorAll('.quick-actions > button').forEach((b)=>{//sets pointer events only when buutons visible
            b.style.pointerEvents='auto';
            b.style.display='flex';
        });
        opened_qa = true;
    } else {
        quickActions.style.opacity = '0';
        document.querySelectorAll('.quick-actions > button').forEach((b)=>{
            b.style.pointerEvents='none';
            b.style.display='none';
        });
        opened_qa = false;
    }
}


/**
 * Enable Microphone with Speech Recognition
 * ----------------------------------------
 * The microphone() function integrates speech recognition capabilities into the chatbot,
 * allowing users to input messages via voice. It attaches click event listeners to microphone icons
 * in the quick action buttons, triggering the speech recognition process.
 *
 * This feature provides an alternative input method for users, enhancing accessibility and ease of use.
 */

//ENABLE MICROPHONE WITH SPEECH RECOGNITION
function microphone(){
    document.querySelectorAll('.svg-icon-inputarea').forEach((svgObject) => {
            const svgDoc = svgObject.contentDocument;
            const micElements = svgDoc.querySelectorAll('.mic');
            
            micElements.forEach((mic) => {
                mic.addEventListener('click', speechRecognition(mic,chatInput,placeholderText));
            });
        });
}


/**
 * Bot Response Button Slider (Touch & Mouse)
 * ------------------------------------------
 * The buttonSlider() function enables horizontal scrolling for bot response buttons (e.g., carousels), supporting both mouse and touch events.
 *
 * - Adds mouse event listeners for drag-to-scroll functionality.
 * - Integrates Hammer.js for touch gesture support (pan events).
 * - Disables pointer events on buttons during drag to prevent accidental clicks.
 *
 * This improves usability for bot responses with multiple selectable options.
 */

//SLIDER FOR THE BOT RESPONSES THAT CONTAIN BUTTONS
export function buttonSlider() {
    const btnConts = document.querySelectorAll('.btn-cont');

    btnConts.forEach(btnCont => {
        let isDown = false;
        let startX;
        let scrollLeft;

        btnCont.addEventListener('mousedown', (e) => {
            isDown = true;
            startX = e.pageX - btnCont.offsetLeft;
            scrollLeft = btnCont.scrollLeft;
            e.preventDefault(); // Prevent default action
        });
        btnCont.addEventListener('mouseleave', () => {
            if (isDown) {
                isDown = false;
                togglePointerEvents(btnCont, 'enable');
            }
        });
        btnCont.addEventListener('mouseup', () => {
            if (isDown) {
                isDown = false;
                togglePointerEvents(btnCont, 'enable');
            }
            btnCont.style.cursor = 'grab';
        });
        btnCont.addEventListener('mousemove', (e) => {
            if (isDown) {
                togglePointerEvents(btnCont, 'disable');
                btnCont.style.cursor = 'grabbing';
                e.preventDefault(); // Prevent default action
                const x = e.pageX - btnCont.offsetLeft;
                const walk = (x - startX) * 2;
                btnCont.scrollLeft = scrollLeft - walk;
            }
        });

        // Initialize Hammer.js on the button container
        //for touch events
        const hammer = new Hammer(btnCont);

        hammer.on('panstart', (e) => {
            isDown = true;
            startX = e.center.x - btnCont.offsetLeft;
            scrollLeft = btnCont.scrollLeft;
            togglePointerEvents(btnCont, 'disable');
        });
        hammer.on('panmove', (e) => {
            if (isDown) {
                const x = e.center.x - btnCont.offsetLeft;
                const walk = (x - startX) * 2;
                btnCont.scrollLeft = scrollLeft - walk;
            }
        });
        hammer.on('panend', () => {
            if (isDown) {
                isDown = false;
                togglePointerEvents(btnCont, 'enable');
            }
        });
        hammer.on('pancancel', () => {
            if (isDown) {
                isDown = false;
                togglePointerEvents(btnCont, 'enable');
            }
        });
    });

    function togglePointerEvents(container, action) {
        const buttons = container.querySelectorAll('button');
        buttons.forEach(button => {
            if (action === 'disable') {
                button.classList.add('botbuttons-no-pointer-events');
            } else {
                button.classList.remove('botbuttons-no-pointer-events');
            }
        });
    }
}
