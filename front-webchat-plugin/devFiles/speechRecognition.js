export function speechRecognition(triggerButton,output,text) {

    // Check if the browser supports speech recognition
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
        const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    
        // Set recognition parameters
        recognition.lang = 'el-GR'; // You can change the language here
        recognition.continuous = false; // Keep recognizing until stopped
        recognition.interimResults = true; // Show partial results while speeking
    
        // Start recognition on button click
        triggerButton.addEventListener('click', () => {
            output.placeholder = 'Ξεκινήστε να μιλάτε...';
            output.focus();
            recognition.start();
            console.log('Speech recognition started');
        });
    
        // Handle speech recognition result
        recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            output.value = transcript;
        };
    
        // Handle errors
        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
        };
    
        // Handle when recognition ends
        recognition.onend = () => {
            output.blur();
            output.placeholder = text;
            console.log('Speech recognition ended');

            document.querySelector("#send-btn").click();    
            
        };
    } else {
        console.error('Speech Recognition API not supported in this browser.');
        const svgIcons = document.querySelectorAll('.svg-icon-inputarea');
        svgIcons[1].style.opacity="0";
        svgIcons[1].style.pointerEvents="none";

    }

}