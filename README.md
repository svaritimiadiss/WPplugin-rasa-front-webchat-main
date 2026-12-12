# Analytical Documentation: Rasa Front Webchat WordPress Plugin

## 1. Project Overview

This project is a modular, embeddable webchat front-end designed for integration with Rasa bots, packaged as a WordPress plugin. It dynamically loads required resources, builds the chat UI, and provides a user-friendly interface for interacting with chatbots on WordPress sites.

## 2. How It Works: WordPress Plugin Integration

The entry point is the `front-webchat-plugin.php` file, which registers and enqueues all necessary scripts, styles, and assets for the chat widget within WordPress. Once the plugin is activated, the chat widget is automatically embedded on the site, requiring no manual script inclusion by the user.

- The plugin enqueues the main chat logic and UI files from the `devFiles/` directory.
- The `front-webchat-usage.js` file may provide additional WordPress-specific initialization or hooks.
- All assets (icons, images, etc.) are loaded via WordPress mechanisms.

## 3. Architecture Diagram

```
+-----------------------------+
|  WordPress Site             |
+-----------------------------+
         |
         v
+-----------------------------+
| front-webchat-plugin.php    | <--- WordPress plugin entry point
+-----------------------------+
         |
         v
+-----------------------------+
| front-webchat-usage.js      | <--- WP-specific usage/init logic
+-----------------------------+
         |
         v
+-----------------------------+
|  devFiles/botContainer.js   | <--- Loads style.css, builds UI shell
+-----------------------------+
         |
         v
+-----------------------------+
|   devFiles/style.css        | <--- Main style (loaded by botContainer.js)
+-----------------------------+
         |
         v
+-----------------------------+
|   devFiles/script.js        | <--- Chat logic, event handling, user inputs
+-----------------------------+
         |
         v
+-----------------------------+
|   devFiles/assets/          | <--- Icons, images, SVGs
+-----------------------------+
         |
         v
+-----------------------------+
|   devFiles/botScripts.js    | <--- API endpoints and call functions
+-----------------------------+
```

## 4. File/Folder Structure

- `front-webchat-plugin.php`: Main WordPress plugin file. Registers/enqueues all scripts, styles, and assets for the chat widget.
- `front-webchat-usage.js`: Handles WordPress-specific initialization or integration logic for the chat widget.
- `devFiles/botContainer.js`: Dynamically loads external resources and builds the chat UI structure. Loads the main style (`style.css`). Loads the chat logic (`script.js`).
- `devFiles/script.js`: Handles chat logic, message sending, bot attributes and event listeners. Loads functions from `botScripts.js`, which contains all API endpoints and call functions. UI assets (icons, images, text) are dynamically added and updated based on configuration.
- `devFiles/assets/`: Contains images and SVG icons used in the UI.
- `devFiles/botScripts.js`: Contains all API endpoint definitions and functions for making API calls to the backend or bot server.
- `devFiles/style.css`: Custom styles for the chat UI.
- `devFiles/animations.js`, `devFiles/speechRecognition.js`, etc.: Additional features and enhancements.

## 5. Key Components and Logic

### front-webchat-plugin.php

- Registers and enqueues all required JS/CSS for the chat widget.
- Ensures assets are loaded only on the frontend.
- Handles plugin activation and deactivation hooks if needed.

### front-webchat-usage.js

- Fetches and loads `botContainer.js` dynamically to initialize the chat UI on the page.
- Contains the attributes and user inputs from the wp plugin.

### botContainer.js

- Loads external CSS/JS (Google Fonts, Hammer.js, Splide, GSAP, etc.).
- Functions:
  - `loadExternalResource(type, hrefOrSrc)`: Dynamically loads CSS/JS/module files.
  - `createElement(tag, attributes, parent, innerHTML)`: Simplifies DOM element creation.
- Builds the chat UI:
  - Intro popup
  - Chatbot toggler button
  - Chat window with header, menu, chatbox, input area, and footer
  - Menu options: restart, bot integration, usage policy, custom info

### script.js

- Handles chat logic, message flow, bot attributes and user interaction.
- Loads functions and methods from `botScripts.js`, which contains all API endpoints and functions for making backend calls.
- Dynamically adds and updates UI assets (icons, images, text) based on the fetched attributes.
- Functions:
  - `getRasaStatus()`: Checks the status of the Rasa backend server. _(imported from `botScripts.js`)_
  - `generateIntentResponse(intent, message)`: Generates a response based on an injected intent. _(imported from `botScripts.js`)_
  - `generateResponse(message)`: Sends a message to the backend and processes the bot's reply. _(imported from `botScripts.js`)_
  - `restartRasa()`: Restarts the Rasa conversation/session. _(imported from `botScripts.js`)_
  - `loadConversation()`: Loads previous conversation history. _(imported from `botScripts.js`)_
  - `setupReminderInterval()`: Sets up periodic reminders. _(imported from `botScripts.js`)_
  - `quickActions()`: Sets up quick action buttons for user convenience.
  - `microphone()`: Initializes and manages speech recognition for voice input.
  - `createUser()`: Generates a new user identifier and stores it with an expiration.
  - `setUserWithExpiry(value, days)`: Stores user info in localStorage with an expiration date.
  - `checkUserExpirationDate(expire)`: Checks if the stored user has expired and recreates if needed.
  - Additional functions for handling chat events, UI updates, and user input.

### botScripts.js

- Defines all API endpoints and functions for communicating with the backend or Rasa bot server.
- Centralizes API logic for maintainability and separation of concerns.
- Functions:
  - `getRasaStatus()`: Checks the status of the Rasa backend server and updates the UI to show if the bot is online, offline, or loading.
  - `generateIntentResponse(chatElement, user, intent)`: Generates a response based on an injected intent.
  - `generateResponse(chatElement, user, message, enableTracker)`: Sends a user message to the backend and displays the bot's reply. Optionally enables reminder polling.
  - `restartRasa(user)`: Sends a restart event to the backend, clearing the conversation state for the user and resetting the UI.
  - `loadConversation(user)`: Loads and renders the full conversation history for the user from the backend.
  - `setupReminderInterval(user, enableTracker, onIntegration)`: Sets up periodic reminders.
  - `getTracker(user, onIntegration)`: Fetches the current conversation state for the user and processes reminders and integration events.
  - `integrationFromWebchat(extracted)`: Sets the active bot server based on a URL fragment, supporting bot integration/transfer events while sending a message.
  - `createText(data, textCount, messageElement, user)`: Renders a single text message with a typewriter effect, handling delays for multi-message bot replies.
  - `createCarousel(data, user)`: Renders a carousel (slider) of cards with images, titles, subtitles, and buttons in the chat UI.
  - `createButtons(data, user)`: Renders a set of buttons (quick replies or actions) in the chat UI.
  - `createTimeStamp(unix)`: Appends a timestamp to the chat UI, showing when a message was received.
  - `reminder(list, user, onIntegration)`: Processes reminder events from the conversation tracker and displays reminder messages in the chat UI.
  - `integration(list, user)`: Handles bot integration/transfer events by switching the active bot and updating the UI.
  - `renderAPIContent(dataAPI, chatElement, user)`: Renders all bot messages (text, carousels, buttons, images) returned from the backend API.
  - `renderConversation(loadMessages, user)`: Renders all user and bot messages from the loaded conversation history, adding a visual separator for saved conversations.
  - `renderUserMessage(item)`: Renders a user message from the conversation history.
  - `renderBotMessage(item, user)`: Renders a bot message from the conversation history, including extra content and timestamps.
  - `renderResponseExtraContent(itemData, user)`: Renders any extra content (images, carousels, quick replies) associated with a bot message.

## 6. UI Flow

1. User sees an intro popup with a welcome message and a start button.
2. User clicks the toggler to open the chat window.
3. Chat window displays header, menu, chat area, and input controls.
4. Menu provides options for restarting, switching bots, viewing usage policy, and info.
5. User interacts with the chat, sends messages, and receives responses.

## 7. External Dependencies

- **Google Fonts**: Provides web fonts for chat UI text styling
- **Hammer.js**: Touch gesture support
- **Splide.js**: Carousel/slider functionality
- **GSAP**: Animations

## 8. Usage Instructions

1. Upload the plugin folder to your WordPress site's `wp-content/plugins/` directory.
2. Activate the plugin from the WordPress admin dashboard.
3. The chat widget will appear automatically on your site—no manual script inclusion is required.
4. The plugin will dynamically fetch and load all required assets, including `botContainer.js`, via `front-webchat-usage.js`.
5. Fill in the required bot and UI attribute inputs in the plugin settings or configuration file to customize the chat experience for your site.

## 9. Appendix

- For more details, see code comments in each file.
- Refer to Rasa documentation for backend integration.
- External libraries: [GSAP](https://greensock.com/gsap/), [Hammer.js](https://hammerjs.github.io/), [Splide.js](https://splidejs.com/).
