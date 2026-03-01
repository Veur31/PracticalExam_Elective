// Link to your Teachable Machine model folder
const URL = "./tm-my-image-model/";

let model, webcam, labelContainer, maxPredictions;
let lastDetectedReaction = ""; 
let lastEmojiTime = 0;

// Mapping labels to emojis for the effects
const emojiMap = {
    "like": "👍",
    "heart": "💖",
    "clap": "👏",
    "raise hand": "✋",
    "happy": "😄",
    "listening": "👂" 
};

async function init() {
    const modelURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";

    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();

    const flip = true; 
    webcam = new tmImage.Webcam(400, 400, flip); 
    await webcam.setup(); 
    await webcam.play();
    window.requestAnimationFrame(loop);

    document.getElementById("webcam-container").appendChild(webcam.canvas);
    labelContainer = document.getElementById("label-container");
    
    labelContainer.innerHTML = "";
    for (let i = 0; i < maxPredictions; i++) {
        const div = document.createElement("div");
        div.className = "badge bg-light text-dark border";
        labelContainer.appendChild(div);
    }
}

async function loop() {
    webcam.update(); 
    await predict();
    window.requestAnimationFrame(loop);
}

async function predict() {
    const prediction = await model.predict(webcam.canvas);
    
    let highestProb = 0;
    let currentBestAction = "";

    for (let i = 0; i < maxPredictions; i++) {
        const prob = prediction[i].probability;
        const label = prediction[i].className;

        labelContainer.childNodes[i].innerHTML = label + ": " + (prob * 100).toFixed(0) + "%";

        if (prob > highestProb) {
            highestProb = prob;
            currentBestAction = label;
        }
    }

    const cleanAction = currentBestAction.toLowerCase().trim();

    if (highestProb > 0.90 && cleanAction !== "neutral" && cleanAction !== "background") {
        const now = Date.now();
        
        if (cleanAction !== lastDetectedReaction) {
            logToChat(currentBestAction); 
            showEffect(cleanAction);      
            lastDetectedReaction = cleanAction; 
            lastEmojiTime = now;
        } 
        else if (now - lastEmojiTime > 1500) {
            showEffect(cleanAction);
            lastEmojiTime = now;
        }
    } 
    else if (highestProb > 0.90) {
        lastDetectedReaction = "neutral";
    }
}

function showEffect(reaction) {
    // Stop the visual popping effect specifically for the listening label
    if (reaction === "listening") return;

    const emojiSymbol = emojiMap[reaction];
    
    if (!emojiSymbol) return;

    const overlay = document.getElementById("effect-overlay");
    if (!overlay) return; 

    const burstCount = 5; 

    for (let i = 0; i < burstCount; i++) {
        const emoji = document.createElement("div");
        emoji.innerText = emojiSymbol;
        emoji.className = "emoji-effect";
        
        const randomLeft = 10 + (Math.random() * 80);
        emoji.style.left = `${randomLeft}%`;
        emoji.style.animationDelay = `${Math.random() * 0.5}s`;

        overlay.appendChild(emoji);

        setTimeout(() => {
            emoji.remove();
        }, 2500);
    }
}

function logToChat(reaction) {
    const chatBox = document.getElementById("chat-box");
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    const entry = document.createElement("div");
    entry.className = "log-entry";
    
    let actionText = "";
    const lowerReaction = reaction.toLowerCase().trim();
    
    if (lowerReaction === "raise hand") {
        actionText = `is <b>raising their hand</b>`;
    } else if (lowerReaction === "clap") {
        actionText = `is <b>clapping</b>`;
    } else if (lowerReaction === "listening") {
        actionText = `is <b>listening intently</b>`;
    } else {
        actionText = `showed a <b>${reaction}</b> reaction`;
    }

    entry.innerHTML = `<span class="text-muted small">[${timeString}]</span> <br> <strong>User</strong> ${actionText}.`;
    chatBox.prepend(entry);
}