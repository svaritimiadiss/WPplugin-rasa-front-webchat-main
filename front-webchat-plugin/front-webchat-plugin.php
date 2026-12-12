<?php
/*
Plugin Name: Front Webchat Plugin
Description: adds a chatbot front webchat to the website
Version: 1.0
Author: Your Name
*/

// Hook to enqueue scripts
add_action('wp_enqueue_scripts', 'front_webchat_usage_enqueue');

// Function to enqueue the script and add custom jQuery
function front_webchat_usage_enqueue() {
    // Enqueue jQuery if it's not already added
    wp_enqueue_script('jquery');
    
    // Enqueue the custom script
    wp_enqueue_script('front-webchat-usage', plugins_url('/front-webchat-usage.js', __FILE__), array('jquery'), null, true);

    // Retrieve existing custom attributes and decode JSON
    $custom_attributes = json_decode(get_option('custom_attributes', '{}'), true);
    
    // Prepare attributes for localization
    $botAttributes = array(
        'textContent' => isset($custom_attributes['textContent']) ? $custom_attributes['textContent'] : [],
        'colors' => isset($custom_attributes['colors']) ? $custom_attributes['colors'] : [],
        'links' => isset($custom_attributes['links']) ? $custom_attributes['links'] : [],
        'menuCustomOption' => isset($custom_attributes['menuCustomOption']) ? $custom_attributes['menuCustomOption'] : [],
        'togglerIcon' => isset($custom_attributes['togglerIcon']) ? $custom_attributes['togglerIcon'] : [],
        'togglerText' => isset($custom_attributes['togglerText']) ? $custom_attributes['togglerText'] : [],
        'quickActions' => isset($custom_attributes['quickActions']) ? $custom_attributes['quickActions'] : [],
        'BotServer' => isset($custom_attributes['BotServer']) ? $custom_attributes['BotServer'] : [],
        'userStoredDays' => isset($custom_attributes['userStoredDays']) ? $custom_attributes['userStoredDays'] : []
    );

	$displayPage = isset($custom_attributes['selectedPage']) ? $custom_attributes['selectedPage'] : 'all_pages';
    $displayPage = $displayPage && $displayPage !== 'all_pages' ? get_permalink($displayPage) : 'all_pages'; 
       
	// Localize script to pass custom attributes from PHP to JavaScript
    wp_localize_script('front-webchat-usage', 'botAttributesPlugin', $botAttributes);
    wp_localize_script('front-webchat-usage', 'displayPage', $displayPage);
}

// Create admin menu for custom attribute input
add_action('admin_menu', 'front_webchat_plugin_menu');

// Admin menu callback
function front_webchat_plugin_menu() {
    add_menu_page('Front Webchat Plugin', 'Front Webchat', 'manage_options', 'front-webchat-usage', 'front_webchat_plugin_page','dashicons-format-chat');
}

function front_webchat_plugin_page() {
    // --- Handle form submission and save attributes ---
    if (isset($_POST['submit'])) {
        // Sanitize and save the attributes from the admin form
        $attributes = array(
            // --- Text Content Section ---
            'textContent' => array(
                'intro' => array(
                    'title' => sanitize_text_field($_POST['textContent_intro_title'] ?? ''),
                    'text1' => sanitize_text_field($_POST['textContent_intro_text1'] ?? ''),
                    'text2' => sanitize_text_field($_POST['textContent_intro_text2'] ?? ''),
                    'startButton' => sanitize_text_field($_POST['textContent_intro_startButton'] ?? ''),
                ),
                'headerTitle' => sanitize_text_field($_POST['textContent_headerTitle'] ?? ''),
                'headerSubtitle' => sanitize_text_field($_POST['textContent_headerSubtitle'] ?? ''),
                'chatPlaceholder' => sanitize_text_field($_POST['textContent_chatPlaceholder'] ?? ''),
            ),
            // --- Colors Section ---
            'colors' => array(
                'PrimaryColor' => sanitize_hex_color($_POST['colors_PrimaryColor'] ?? '#00639F'),
                'HeaderText' => sanitize_hex_color($_POST['colors_HeaderText'] ?? '#ffffff'),
                'Background' => sanitize_hex_color($_POST['colors_Background'] ?? '#ffffff'),
                'BotBubble' => sanitize_hex_color($_POST['colors_BotBubble'] ?? '#f2f2f2'),
                'BotBubbleBorder' => sanitize_hex_color($_POST['colors_BotBubbleBorder'] ?? '#000000'),
                'BotText' => sanitize_hex_color($_POST['colors_BotText'] ?? '#000000'),
                'UserBubble' => sanitize_hex_color($_POST['colors_UserBubble'] ?? '#00456f'),
                'UserBubbleBorder' => sanitize_hex_color($_POST['colors_UserBubbleBorder'] ?? '#000000'),
                'UserText' => sanitize_hex_color($_POST['colors_UserText'] ?? '#ffffff'),
                'chatDetails' => sanitize_hex_color($_POST['colors_chatDetails'] ?? '#A6A6A6')
            ),
            // --- Policy Link Section ---
            'links' => array(
                'policyLink' => esc_url_raw($_POST['links_policyLink'] ?? ''),
            ),
            // --- Menu Custom Option Section ---
            'menuCustomOption' => array(
                'name' => sanitize_text_field($_POST['menuCustomOption_name'] ?? ''),
            ),
            // --- Toggler Icon Section ---
            'togglerIcon' => sanitize_text_field($_POST['togglerIcon'] ?? ''),
            // --- Toggler Text Section ---
            'togglerText' => array_map('sanitize_text_field', $_POST['togglerText'] ?? []),
            // --- Quick Actions Section ---
            'quickActions' => array(),
            // --- Bot Server Section ---
            'BotServer' => array(),
            // --- User Stored Days Section ---
            'userStoredDays' => sanitize_text_field($_POST['user_storedDays'] ?? '')
        );

        // Handle deletions
        $deletedQuickActions = !empty($_POST['deletedQuickActions']) ? explode(',', rtrim($_POST['deletedQuickActions'], ',')) : [];
        $deletedBotServers = !empty($_POST['deletedBotServers']) ? explode(',', rtrim($_POST['deletedBotServers'], ',')) : [];

        // Save Quick Actions
        for ($i = 0; $i < intval($_POST['quickActions_count']); $i++) {
            if (!in_array($i, $deletedQuickActions)) {  // Skip deleted actions
                $attributes['quickActions'][] = array(
                    'title' => sanitize_text_field($_POST['quickAction_title'][$i]),
                    'icon' => sanitize_text_field($_POST['quickAction_icon'][$i]),
                );
            }
        }

        // Save Bot Server information
        for ($i = 0; $i < intval($_POST['BotServer_count']); $i++) {
            if (!in_array($i, $deletedBotServers)) {  // Skip deleted servers
                $icon_path = '';
                if (isset($_FILES['BotServer_icon']['name'][$i]) && $_FILES['BotServer_icon']['name'][$i] != '') {
                    $uploaded_file = $_FILES['BotServer_icon'];
                    $upload_dir = plugin_dir_path(__FILE__) . 'devFiles/assets/bot_icon/';
                    $upload_file = $upload_dir . basename($uploaded_file['name'][$i]);

                    if (move_uploaded_file($uploaded_file['tmp_name'][$i], $upload_file)) {
                        $icon = basename($uploaded_file['name'][$i]);
                    }
                }else {
                    // Use the existing icon if no new file is uploaded
                    $icon = sanitize_text_field($_POST['existing_BotServer_icon'][$i] ?? '');
                }
    
                $attributes['BotServer'][] = array(
                    'boturl' => esc_url_raw($_POST['BotServer_boturl'][$i]),
                    'name' => sanitize_text_field($_POST['BotServer_name'][$i]),
                    'icon' => $icon,
                    'active' => isset($_POST['BotServer_active'][$i]) ? true : false,
                );

                // Generate the full URL for the icon
                $upload_url = plugins_url('devFiles/assets/bot_icon/', __FILE__);
                $full_icon_url = $upload_url . $attributes['BotServer'][$i]['icon'];;
            }
        }

        // Save Toggler Icon
        if (isset($_FILES['toggler_icon_file']) && $_FILES['toggler_icon_file']['name'] != '') {
            $uploaded_file = $_FILES['toggler_icon_file'];
            $upload_dir = plugin_dir_path(__FILE__) . 'devFiles/assets/bot_icon/';
            $upload_file = $upload_dir . basename($uploaded_file['name']);

            if (move_uploaded_file($uploaded_file['tmp_name'], $upload_file)) {
                $attributes['togglerIcon'] = basename($uploaded_file['name']);
            }
        } else {
            // Use the existing icon if no new file is uploaded
            $attributes['togglerIcon'] = sanitize_text_field($_POST['existing_toggler_Icon'] ?? '');
        }

        $attributes['selectedPage'] = sanitize_text_field($_POST['selectedPage'] ?? '');

        update_option('custom_attributes', json_encode($attributes));
        echo '<div class="updated"><p>Attributes updated!</p></div>';
    }

    // --- Retrieve and count saved attributes for form population ---
    $custom_attributes = json_decode(get_option('custom_attributes', '{}'), true);
    $quickActionsCount = count($custom_attributes['quickActions'] ?? []);
    $botServerCount = count($custom_attributes['BotServer'] ?? []);
    $selectedPage = $custom_attributes['selectedPage'] ?? 'all_pages';

    ?>
    <div class="wrap">
        <h1 style="margin-block: 20px; font-weight: 600;">Front Webchat Plugin</h1>
        <!-- Admin form for configuring chat widget attributes -->
        <form method="post" enctype="multipart/form-data" style="border-radius: 10px; padding: 20px; box-shadow: 0px 0px 5px #1d2327;">
            <!-- TEXT CONTENT: Set intro, header, and chat placeholder text -->
            <h2>Text Content</h2>
            <div style='display:flex;flex-direction:column;'>
				<div style="margin-block: 8px;">
                    <label for="textContent_intro_title">Intro Title</label>
                    <input type="text" name="textContent_intro_title" value="<?php echo esc_attr($custom_attributes['textContent']['intro']['title'] ?? ''); ?>" class="regular-text" required/>
                </div>
                <div style="margin-block: 8px;">
                    <label for="textContent_intro_text1">Intro Text 1</label>
                    <input type="text" name="textContent_intro_text1" value="<?php echo esc_attr($custom_attributes['textContent']['intro']['text1'] ?? ''); ?>" class="regular-text" required/>
                </div>
                <div style="margin-block: 8px;">
                    <label for="textContent_intro_text2">Intro Text 2</label>
                    <input type="text" name="textContent_intro_text2" value="<?php echo esc_attr($custom_attributes['textContent']['intro']['text2'] ?? ''); ?>" class="regular-text" required/>
                </div>
				<div style="margin-block: 8px;">
                    <label for="textContent_intro_startButton">Intro Start Button</label>
                    <input type="text" name="textContent_intro_startButton" value="<?php echo esc_attr($custom_attributes['textContent']['intro']['startButton'] ?? ''); ?>" class="regular-text" required/>
                </div>
                <div style="margin-block: 8px;">
                    <label for="textContent_headerTitle">Header Title</label>
                    <input type="text" name="textContent_headerTitle" value="<?php echo esc_attr($custom_attributes['textContent']['headerTitle'] ?? ''); ?>" class="regular-text" required/>
                </div>
                <div style="margin-block: 8px;">
                    <label for="textContent_headerSubtitle">Header Subtitle</label>
                    <input type="text" name="textContent_headerSubtitle" value="<?php echo esc_attr($custom_attributes['textContent']['headerSubtitle'] ?? ''); ?>" class="regular-text" required/>
                </div>
				<div style="margin-block: 8px;">
                    <label for="textContent_chatPlaceholder">Chat Placeholder</label>
                    <input type="text" name="textContent_chatPlaceholder" value="<?php echo esc_attr($custom_attributes['textContent']['chatPlaceholder'] ?? ''); ?>" class="regular-text" required/>
                </div>
            </div>
            
            
            <!-- COLORS: Set all color options for the chat UI -->
            <h2>Colors</h2>
            <div style='display:flex;flex-direction:column; gap:5px;'>
                <label for="colors_PrimaryColor">Primary Color</label>
                <input type="color" name="colors_PrimaryColor" value="<?php echo esc_attr($custom_attributes['colors']['PrimaryColor'] ?? ''); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_HeaderText">Header Text Color</label>
                <input type="color" name="colors_HeaderText" value="<?php echo esc_attr($custom_attributes['colors']['HeaderText'] ?? '#ffffff'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_Background">Background Color</label>
                <input type="color" name="colors_Background" value="<?php echo esc_attr($custom_attributes['colors']['Background'] ?? '#ffffff'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_BotBubble">Bot Bubble Color</label>
                <input type="color" name="colors_BotBubble" value="<?php echo esc_attr($custom_attributes['colors']['BotBubble'] ?? '#f2f2f2'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_BotBubbleBorder">Bot Bubble Border Color</label>
                <input type="color" name="colors_BotBubbleBorder" value="<?php echo esc_attr($custom_attributes['colors']['BotBubbleBorder'] ?? '#000000'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_BotText">Bot Text Color</label>
                <input type="color" name="colors_BotText" value="<?php echo esc_attr($custom_attributes['colors']['BotText'] ?? '#000000'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_UserBubble">User Bubble Color</label>
                <input type="color" name="colors_UserBubble" value="<?php echo esc_attr($custom_attributes['colors']['UserBubble'] ?? 'gray'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_UserBubbleBorder">User Bubble Border Color</label>
                <input type="color" name="colors_UserBubbleBorder" value="<?php echo esc_attr($custom_attributes['colors']['UserBubbleBorder'] ?? '#000000'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_UserText">User Text Color</label>
                <input type="color" name="colors_UserText" value="<?php echo esc_attr($custom_attributes['colors']['UserText'] ?? '#ffffff'); ?>" width="10" placeholder="use HEX colors" required/>

                <label for="colors_chatDetails">Chat Details Color</label>
                <input type="color" name="colors_chatDetails" value="<?php echo esc_attr($custom_attributes['colors']['chatDetails'] ?? '#A6A6A6'); ?>" width="10" placeholder="use HEX colors" required/>
            </div>
            

            <!-- POLICY LINK: Set the privacy policy or usage policy link -->
            <h2>Links</h2>
            <label for="links_policyLink">Policy Link</label>
            <input type="url" name="links_policyLink" value="<?php echo esc_url($custom_attributes['links']['policyLink'] ?? ''); ?>" class="regular-text" required/>

            <!-- MENU CUSTOM OPTION: Set a custom menu option name -->
            <h2>Menu Custom Option</h2>
            <label for="menuCustomOption_name">Menu Option Name</label>
            <input type="text" name="menuCustomOption_name" value="<?php echo esc_attr($custom_attributes['menuCustomOption']['name'] ?? ''); ?>" class="regular-text" required/>

            <!-- TOGGLER ICON: Upload or select the toggler icon image -->
            <h2>Toggler Icon</h2>
            <div style="margin-block: 8px;">
                <label for="togglerIcon">Toggler Icon</label>
                <?php if (!empty($custom_attributes['togglerIcon'])): ?>
                    <img src="<?php echo plugins_url('devFiles/assets/bot_icon/' . $custom_attributes['togglerIcon'], __FILE__); ?>" alt="Toggler Icon" width="25" />
                    <input type="hidden" name="existing_toggler_Icon" value="<?php echo esc_attr($custom_attributes['togglerIcon']); ?>" />
                <?php endif; ?>
                <input type="file" name="toggler_icon_file" value="<?php echo esc_attr($custom_attributes['togglerIcon'] ?? ''); ?>" style="margin:8px;" accept=".jpg" />
            </div>

            <!-- TOGGLER TEXT: Add/remove toggler button text options -->
            <h2>Toggler Text</h2>
            <label for="togglerText_count">Number of Toggler Texts</label>
            <input type="number" name="togglerText_count" min="0" value="<?php echo count($custom_attributes['togglerText'] ?? []); ?>" readonly/>
            <div id="togglerTextContainer">
                <?php foreach ($custom_attributes['togglerText'] as $index => $text): ?>
                    <div class="togglerTextItem" data-index="<?php echo $index; ?>" style="margin-block:8px;">
                        <label for="togglerText_<?php echo $index; ?>">Toggler Text <?php echo $index + 1; ?></label>
                        <input type="text" name="togglerText[]" value="<?php echo esc_attr($text); ?>" class="regular-text" required/>
                        <button type="button" class="button removeButton" style="margin-left: 20px; margin-block: 8px; border-radius: 25px;">Delete</button>
                    </div>
                <?php endforeach; ?>
            </div>
            <button type="button" id="addTogglerText" class="button">Add Toggler Text</button>

            <!-- QUICK ACTIONS: Add/remove quick action buttons for the chat UI -->
            <h2>Quick Actions</h2>
            <label for="quickActions_count">Number of Quick Actions</label>
            <input type="number" name="quickActions_count" min="0" value="<?php echo $quickActionsCount; ?>" readonly/>
            <div id="quickActionsContainer">
                <?php for ($i = 0; $i < $quickActionsCount; $i++): ?>
                    <div class="quickActionsItem" data-index="<?php echo $i; ?>" style="margin-block:8px;" >
                        <label for="quickAction_title_<?php echo $i; ?>">Title</label>
                        <input type="text" name="quickAction_title[]" value="<?php echo esc_attr($custom_attributes['quickActions'][$i]['title'] ?? ''); ?>" width="50" style="margin-block:8px;" required/>
                        <label for="quickAction_icon_<?php echo $i; ?>">Icon</label>
                        <input type="text" name="quickAction_icon[]" value="<?php echo esc_attr($custom_attributes['quickActions'][$i]['icon'] ?? ''); ?>" width="50" style="margin-block:8px;" required/>
                        <button type="button" class="button removeButton" style="margin-left: 20px; margin-block: 8px; border-radius: 25px;">Delete</button>
                    </div>
                <?php endfor; ?>
            </div>
            <button type="button" id="addQuickAction" class="button">Add Quick Action</button>

            <!-- BOT SERVER: Add/remove bot server endpoints and icons -->
            <h2>Bot Server</h2>
            <label for="BotServer_count">Number of Bot Servers</label>
            <input type="number" id="BotServer_count" name="BotServer_count" min="0" value="<?php echo $botServerCount; ?>" readonly />
            <div id="botServerContainer">
                <?php for ($i = 0; $i < $botServerCount; $i++): ?>
                    <div class="botServerItem" data-index="<?php echo $i; ?>" style="margin-block:8px;" >
                        <label for="BotServer_boturl_<?php echo $i; ?>">Bot Server URL</label>
                        <input type="url" name="BotServer_boturl[]" value="<?php echo esc_url($custom_attributes['BotServer'][$i]['boturl'] ?? ''); ?>" class="regular-text" style="margin-block:8px;" required/>
						<label for="BotServer_name_<?php echo $i; ?>">Bot Server Name</label>
                        <input type="text" name="BotServer_name[]" value="<?php echo esc_attr($custom_attributes['BotServer'][$i]['name'] ?? ''); ?>" width="50" style="margin-block:8px;" required/>
                        <label for="BotServer_icon_<?php echo $i; ?>">Bot Server Icon</label>
                        <?php if (!empty($custom_attributes['BotServer'][$i]['icon'])): ?>
                            <img src="<?php echo plugins_url('devFiles/assets/bot_icon/' . $custom_attributes['BotServer'][$i]['icon'], __FILE__); ?>" alt="Bot Icon" width="25" />
                            <input type="hidden" name="existing_BotServer_icon[]" value="<?php echo esc_attr($custom_attributes['BotServer'][$i]['icon']); ?>" />
                        <?php endif; ?>
                        <input type="file" name="BotServer_icon[]" accept=".jpg" style="margin:8px;" <?php echo empty($custom_attributes['BotServer'][$i]['icon']) ? 'required' : ''; ?> />
                        <label for="BotServer_active_<?php echo $i; ?>">Active</label>
                        <input type="checkbox" name="BotServer_active[]" <?php checked($custom_attributes['BotServer'][$i]['active'] ?? false); ?> />
                        <button type="button" class="button removeButton" style="margin-left: 20px; margin-block: 8px; border-radius: 25px;">Delete</button>
                    </div>
                <?php endfor; ?>
            </div>
            <button type="button" id="addBotServer" class="button">Add Bot Server</button>
            <input type="hidden" id="deletedQuickActions" name="deletedQuickActions" value="" />
            <input type="hidden" id="deletedBotServers" name="deletedBotServers" value="" />

            <!-- USER STORED DAYS: Set how many days user data is stored -->
            <h2>User Stored Days</h2>
            <label for="user_storedDays">Days</label>
            <input type="number" name="user_storedDays" value="<?php echo esc_attr($custom_attributes['userStoredDays'] ?? ''); ?>" class="small-text"  min="1" max="31" required/>

            <!-- SELECT DISPLAY PAGE: Choose which page(s) the chat widget appears on -->
            <h2>Select Display Page</h2>
            <label for="selectedPage">Page</label>
            <select name="selectedPage" class="regular-text">
                <?php
                $pages = get_pages();
                foreach ($pages as $page) {
                    $selected = ($page->ID == $selectedPage) ? 'selected' : '';
                    echo "<option value='{$page->ID}' $selected>{$page->post_title}</option>";
                }
                $allPagesSelected = ($selectedPage == 'all_pages') ? 'selected' : '';
                echo "<option value='all_pages' $allPagesSelected>All Pages</option>";
                ?>
            </select>       


            <br>
            <br>        
            <input type="submit" name="submit" class="button button-primary" value="Save Changes" />
        </form>
    </div>

    <script>

        let quickActionsCount = <?php echo $quickActionsCount; ?>;
        let botServerCount = <?php echo $botServerCount; ?>;
        let togglerTextCount = <?php echo count($custom_attributes['togglerText'] ?? []); ?>;

        // Add Toggler Text
        document.getElementById('addTogglerText').addEventListener('click', function() {
            const container = document.getElementById('togglerTextContainer');
            const newText = document.createElement('div');
            newText.className = 'togglerTextItem';
            newText.setAttribute('data-index', togglerTextCount);
            newText.setAttribute('style', 'margin-block: 8px;');
            newText.innerHTML = `
                <label for="togglerText_${togglerTextCount}">Toggler Text ${togglerTextCount + 1}</label>
                <input type="text" name="togglerText[]" class="regular-text" required/>
                <button type="button" class="button removeButton" style="margin-left: 20px; margin-block: 8px; border-radius: 25px;">Delete</button>
            `;
            container.appendChild(newText);
            togglerTextCount++;

            document.querySelector('input[name="togglerText_count"]').value = togglerTextCount;
        });

        // Add Quick Action
        document.getElementById('addQuickAction').addEventListener('click', function() {
            if (quickActionsCount < 4) {
                const container = document.getElementById('quickActionsContainer');
                const newAction = document.createElement('div');
                newAction.className = 'quickActionsItem';
                newAction.setAttribute('data-index', quickActionsCount);
                newAction.setAttribute('style', 'margin-block: 8px;');
                newAction.innerHTML = `
                    <label for="quickAction_title_${quickActionsCount}">Title</label>
                    <input type="text" name="quickAction_title[]" width="50" required/>
                    <label for="quickAction_icon_${quickActionsCount}">Icon</label>
                    <input type="text" name="quickAction_icon[]" width="50" required/>
                    <button type="button" class="button removeButton" style="margin-left: 20px; margin-block: 8px; border-radius: 25px;">Delete</button>
                `;
                container.appendChild(newAction);
                quickActionsCount++;

                document.querySelector('input[name="quickActions_count"]').value = quickActionsCount;
            } else {
                alert('You can only add up to 4 quick actions.');
            }
        });

        // Add Bot Server
        document.getElementById('addBotServer').addEventListener('click', function() {
            const container = document.getElementById('botServerContainer');
            const newServer = document.createElement('div');
            newServer.className = 'botServerItem';
            newServer.setAttribute('data-index', botServerCount);
            newServer.setAttribute('style', 'margin-block: 8px;');
            newServer.innerHTML = `
                <label for="BotServer_boturl_${botServerCount}">Bot Server URL</label>
                <input type="url" name="BotServer_boturl[]" class="regular-text" required/>
				<label for="BotServer_name_${botServerCount}">Bot Server Name</label>
                <input type="text" name="BotServer_name[]" width="50" style="margin-block:8px;" required/>
                <label for="BotServer_icon_${botServerCount}">Bot Server Icon</label>
                <input type="file" name="BotServer_icon[]" accept=".jpg" style="margin:8px;" required />
                <label for="BotServer_active_${botServerCount}">Active</label>
                <input type="checkbox" name="BotServer_active[]" />
                <button type="button" class="button removeButton" style="margin-left: 20px; margin-block: 8px; border-radius: 25px;">Delete</button>
            `;
            container.appendChild(newServer);
            botServerCount++;

            document.querySelector('input[name="BotServer_count"]').value = botServerCount;
        });

        
        // Delete and removal of Quick Actions and Bot Servers and Toggler Texts

        document.getElementById('quickActionsContainer').addEventListener('click', function(event) {
            if (event.target.classList.contains('removeButton')) {
                const item = event.target.closest('.quickActionsItem');
                const index = item.dataset.index; // Get the index of the item
                item.remove(); // Remove the field
                quickActionsCount--; // Decrement Quick Actions count

                // Update the deletedQuickActions hidden input
                const deletedQuickActionsInput = document.getElementById('deletedQuickActions');
                deletedQuickActionsInput.value += index + ','; // Append index to the hidden field

                document.querySelector('input[name="quickActions_count"]').value = quickActionsCount;
            }
        });

        document.getElementById('botServerContainer').addEventListener('click', function(event) {
            if (event.target.classList.contains('removeButton')) {
                const item = event.target.closest('.botServerItem');
                const index = item.dataset.index; // Get the index of the item
                item.remove(); // Remove the field
                botServerCount--; // Decrement Bot Servers count

                // Update the deletedBotServers hidden input
                const deletedBotServersInput = document.getElementById('deletedBotServers');
                deletedBotServersInput.value += index + ','; // Append index to the hidden field

                document.querySelector('input[name="BotServer_count"]').value = botServerCount;
            }
        });

        document.getElementById('togglerTextContainer').addEventListener('click', function(event) {
            if (event.target.classList.contains('removeButton')) {
                const item = event.target.closest('.togglerTextItem');
                const index = item.dataset.index; // Get the index of the item
                item.remove(); // Remove the field
                togglerTextCount--; // Decrement Toggler Text count

                document.querySelector('input[name="togglerText_count"]').value = togglerTextCount;
            }
        });

    </script>
    <?php
}
?>