(function() {
    // Dynamically load external CSS and JS files
    function loadExternalResource(type, hrefOrSrc) {
        const element = document.createElement(type === 'css' ? 'link' : 'script');
        if (type === 'css') {
            element.rel = 'stylesheet';
            element.href = hrefOrSrc;
        } else if (type === 'js') {
            element.src = hrefOrSrc;
            element.defer = true;
        }else if (type === 'module') {
            element.type = 'module';
            element.src = hrefOrSrc;
            element.defer = true;
        }
        document.head.appendChild(element);
    }

    // Utility function to create and append elements
    function createElement(tag, attributes = {}, parent, innerHTML = '') {
        const element = document.createElement(tag);
        for (let key in attributes) {
            element[key] = attributes[key];
        }
        element.innerHTML = innerHTML;
        parent.appendChild(element);
        return element;
    }

    const rootUrl = window.location.origin;

    // Call the function to load external resources	
    loadExternalResource('css', 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@48,400,0,0');
    loadExternalResource('css', 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@48,400,1,0');
    loadExternalResource('js', 'https://cdn.jsdelivr.net/npm/hammerjs@2.0.8/hammer.min.js');
    loadExternalResource('css', 'https://cdn.jsdelivr.net/npm/@splidejs/splide@latest/dist/css/splide.min.css');
    loadExternalResource('js', 'https://cdn.jsdelivr.net/npm/@splidejs/splide@latest/dist/js/splide.min.js');
    loadExternalResource('js', 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js');
    loadExternalResource('css', `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/style.css`);
    loadExternalResource('module', `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/script.js`);	

    // Create the bot container
    const botContainer = createElement('div', { id: 'as24rsbot-container', style: 'opacity:0'}, document.body);

    // Dynamic styles
    createElement('style', { id: 'dynamic-styles' }, botContainer);

    // Intro popup
    const introPopup = createElement('div', { id: 'introPopup' }, botContainer);
    const firstBlock = createElement('div', { className: 'firstblock' }, introPopup);
    createElement('span', {}, firstBlock, '&#129302;');
    createElement('h2', {}, firstBlock, 'Καλώς όρισες!');
    createElement('div', { className: 'secblock' }, introPopup);
    createElement('button', { id: 'startConversation' }, introPopup, 'Έναρξη Συνομιλίας');
    createElement('hr', {}, introPopup);
    const introFooter = createElement('span', { className: 'introFooter' }, introPopup);
    createElement('h6', {}, introFooter, 'Powered by');
    createElement('img', { src: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/credits.png`, width: '80' }, introFooter);

    // Chatbot toggler
    const toggler = createElement('button', { className: 'chatbot-toggler' }, botContainer);
    createElement('span', { className: 'material-symbols-rounded' }, toggler, 'mode_comment');
    const closeIcon = createElement('span', { className: 'material-symbols-rounded' }, toggler);
    createElement('img', { src: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/Xtrigger.png`, className: 'close' }, closeIcon);

    // Chatbot
    const chatbot = createElement('div', { className: 'chatbot' }, botContainer);
    const header = createElement('header', {}, chatbot);
    createElement('div', { id: 'botIcon' }, header, '&#129302;');
    const botInfo = createElement('div', {}, header);
    createElement('h2', {}, botInfo, 'Chatbot Name');
    createElement('h6', {}, botInfo, 'subtitle');
    createElement('span', { id: 'status' }, botInfo);
    createElement('span', {}, botInfo, 'Online');
    const dotMenu = createElement('div', {className:'dot-menu'}, header);
    createElement('span', { className: 'material-symbols-outlined' }, dotMenu, 'more_horiz');
    const closeBtn = createElement('div', { className: 'close' }, header);
    createElement('span', { className: 'close-btn material-symbols-outlined' }, closeBtn, 'remove');

    // Menu
    const menu = createElement('div', { className: 'menu' }, chatbot);
    const menuElems = createElement('div', { className: 'menu-elems' }, menu);

    // Restart Option
    const restartOption = createElement('div', { id: 'restart', className: 'menuOption' }, menuElems);
    createElement('object', { className: 'svg-icon-menu', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/restart.svg` }, restartOption);
    const restartDiv = createElement('div', {}, restartOption);
    createElement('p', { className: 'title' }, restartDiv, 'Επανεκίννηση');
    createElement('p', { className: 'exc' }, restartDiv, 'Εκκαθάριση ιστορικού και επανεκκίνηση συνομιλίας');
    createElement('hr', {}, menuElems);

    // Bot Integration Option
    const botIntegration = createElement('div', { id: 'bot-integration', className: 'menuOption' }, menuElems);
    createElement('object', { className: 'svg-icon-menu', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/changebot.svg` }, botIntegration);
    const botIntegrationDiv = createElement('div', {}, botIntegration);
    createElement('p', { className: 'title' }, botIntegrationDiv, 'Επιλογή διαφορετικού bot');
    createElement('div', { className: 'select-bot' }, botIntegrationDiv);
    createElement('hr', {}, menuElems);

    // Usage Policy Option
    const usagePolicy = createElement('a', { href: '', target: '_blank' }, menuElems);
    const usagePolicyOption = createElement('div', { id: 'usagepolicy', className: 'menuOption' }, usagePolicy);
    createElement('object', { className: 'svg-icon-menu', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/help.svg` }, usagePolicyOption);
    const usagePolicyDiv = createElement('div', {}, usagePolicyOption);
    createElement('p', { className: 'title' }, usagePolicyDiv, 'Πολιτική Χρήσης');
    createElement('hr', {}, menuElems);

    // Custom Option
    const customOption = createElement('div', { id: 'customOption', className: 'menuOption' }, menuElems);
    createElement('object', { className: 'svg-icon-menu', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/help.svg` }, customOption);
    const customOptionDiv = createElement('div', {}, customOption);
    createElement('p', { className: 'title' }, customOptionDiv, 'Πληροφορίες');

    // Chatbox
    const chatbox = createElement('ul', { className: 'chatbox' }, chatbot);
    const incomingChat = createElement('li', { className: 'chat incoming initial' }, chatbox);
    createElement('span', { className: 'material-symbols-outlined' }, incomingChat, '&#129302;');
    const wave = createElement('p', { id: 'wave' }, incomingChat);
    createElement('span', { className: 'dot' }, wave);
    createElement('span', { className: 'dot' }, wave);
    createElement('span', { className: 'dot' }, wave);

    // Chat Input
    const chatInput = createElement('div', { className: 'chat-input' }, chatbot);
    createElement('div', { className: 'quick-actions' }, chatInput);
    createElement('object', { className: 'svg-icon-inputarea', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/quick-actions.svg` }, chatInput);
    createElement('object', { className: 'svg-icon-inputarea', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/microphone.svg` }, chatInput);
    createElement('object', { className: 'svg-icon-inputarea', type: 'image/svg+xml', data: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/arrow-right.svg` }, chatInput);
    createElement('textarea', { placeholder: 'Enter a message...', spellcheck: 'false', required: true }, chatInput);
    createElement('span', { id: 'send-btn', className: 'material-symbols-rounded' }, chatInput, 'send');

    // Chat Footer
    const chatFooter = createElement('div', { className: 'chat-footer' }, chatbot);
    const span = createElement('span', {}, chatFooter);
    createElement('h6', {}, span, 'Powered by');
    createElement('img', { src: `${rootUrl}/wp-content/plugins/front-webchat-plugin/devFiles/assets/credits.png`, width: '80' }, span);
    
    
    // Append the container to the body
    document.body.appendChild(botContainer);
    
})();
