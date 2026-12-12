import { attrJS_OBJECT } from './script.js';//for fetching attributes


// Animation for the Toggler to have a Pulse Effect
// Fetches the toggler text from the bot attributes
export function togglerPulse() {
    const togglerTextList = [...attrJS_OBJECT.togglerText]; // Fetching attributes

    const toggler = document.querySelector("#as24rsbot-container .chatbot-toggler");

    function startAnimation() {
        const randomtext=togglerTextList.sort(() => Math.random() - 0.5); // Shuffle the array

        toggler.classList.remove('show-before');
        const animation = gsap.to(toggler, { 
            x: -10,
            y: -100,
            scale: 2,
            duration: 0.7,
            repeat: 6,        
            yoyo: true,           // Reverse the animation back to the original state
            ease: "power1.in", 

            onComplete: () => {   // Reset the properties after all repeats are done
                gsap.to(toggler, {
                    x: 0,        // Reset x position
                    y: 0,        // Reset y position
                    scale: 1,    // Reset scale
                    duration: 0.5, // Smoothly return to original state
                });
                setTimeout(startAnimation, 120000); // Restart the animation after 5 seconds
                toggler.style.setProperty('--dynamic-content', `'${randomtext[Math.floor(Math.random() * randomtext.length)]}'`);
                toggler.classList.add('show-before');
            }
        });

        toggler.addEventListener('click', () => {
            animation.kill(); // Stop the animation
            gsap.to(toggler, { 
                x: 0,        // Reset x position
                y: 0,        // Reset y position
                scale: 1,
            });
            toggler.classList.remove('show-before');
        });
    }

    startAnimation();
}
