const UI = {
    landing: document.getElementById('landing-screen'),
    game: document.getElementById('game-screen'),
    startBtn: document.getElementById('start-btn'),
    exhaust: document.getElementById('exhaust-particles'),
    countdownOverlay: document.getElementById('countdown-overlay'),
    countdownText: document.getElementById('countdown-text'),
    timerCircle: document.getElementById('timer-circle'),
    timerText: document.getElementById('timer-text'),
    objectsCanvas: document.getElementById('objects-canvas'),
    revealContainer: document.getElementById('reveal-container'),
    silhouette: document.getElementById('silhouette'),
    loseOverlay: document.getElementById('lose-overlay'),
    winOverlay: document.getElementById('win-overlay'),
    restartBtns: document.querySelectorAll('.restart-btn, .replay-btn'),
    header: document.getElementById('game-header'),
    celestialBg: document.querySelectorAll('.celestial-bg')
};

let state = {
    rocketsClicked: 0,
    totalRockets: 5,
    timer: 10,
    playing: false,
    startTime: 0,
    timerId: null,
    objects: []
};

// SVG Assets
const rocketSVG = `<svg viewBox="0 0 24 24" fill="#ff3333">
  <path d="M12 2.5C12 2.5 7.5 7 7.5 13.5C7.5 15.6 8.5 17.5 10 18.7L9 21.5L12 20.5L15 21.5L14 18.7C15.5 17.5 16.5 15.6 16.5 13.5C16.5 7 12 2.5 12 2.5M12 16C10.9 16 10 15.1 10 14C10 12.9 10.9 12 12 12C13.1 12 14 12.9 14 14C14 15.1 13.1 16 12 16Z" />
</svg>`;

const starSVG = `<svg viewBox="0 0 24 24" fill="#ffeeaa">
  <path d="M12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.62L12 2L9.19 8.62L2 9.24L7.45 13.97L5.82 21L12 17.27Z"/>
</svg>`;

const asteroidSVG = `<svg viewBox="0 0 24 24" fill="#aaa">
  <circle cx="12" cy="12" r="10" />
  <circle cx="8" cy="10" r="2" fill="#888" />
  <circle cx="14" cy="14" r="3" fill="#888" />
  <circle cx="16" cy="8" r="1.5" fill="#888" />
</svg>`;

// Start Button Sequence
UI.startBtn.addEventListener('click', (e) => {
    e.preventDefault();
    UI.startBtn.classList.add('launching');
    UI.startBtn.disabled = true;

    // Exhaust particles
    for (let i = 0; i < 5; i++) {
        setTimeout(() => {
            const p = document.createElement('div');
            p.className = 'exhaust';
            p.style.left = (Math.random() * 20 - 10) + 'px';
            p.style.background = Math.random() > 0.5 ? '#ffaa00' : '#ff3333';
            UI.exhaust.appendChild(p);
            setTimeout(() => p.remove(), 600);
        }, i * 100);
    }

    setTimeout(() => {
        UI.landing.classList.add('hidden');
        UI.game.classList.add('active');
        startSequence();
    }, 1200);
});

// Restart Buttons
UI.restartBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        UI.loseOverlay.classList.remove('show');
        UI.winOverlay.classList.remove('show');
        setTimeout(() => {
            startSequence();
        }, 500);
    });
});

function startSequence() {
    resetGameUI();
    UI.countdownOverlay.style.display = 'flex';
    UI.countdownOverlay.style.opacity = '1';

    let count = 3;
    UI.countdownText.textContent = count;

    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            UI.countdownText.textContent = count;
        } else if (count === 0) {
            UI.countdownText.textContent = "GO!";
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]); // GO vibration pattern
        } else {
            clearInterval(interval);
            UI.countdownOverlay.style.opacity = '0';
            setTimeout(() => {
                UI.countdownOverlay.style.display = 'none';
                startGame();
            }, 300);
        }
    }, 1000);
}

function resetGameUI() {
    state.rocketsClicked = 0;
    state.playing = false;

    // Reset visual reveals
    UI.revealContainer.style.height = '0%';
    UI.revealContainer.classList.remove('zoom-active');

    UI.objectsCanvas.innerHTML = '';

    UI.timerText.textContent = '10.0';
    UI.timerCircle.style.strokeDashoffset = 0;

    UI.header.style.opacity = '1';
    UI.celestialBg.forEach(bg => bg.style.opacity = '0.3');
    UI.silhouette.classList.remove('shake');
}

function startGame() {
    spawnObjects();
    state.playing = true;
    state.startTime = performance.now();

    // Start loop
    if (state.timerId) cancelAnimationFrame(state.timerId);
    state.timerId = requestAnimationFrame(updateTimer);
}

function updateTimer(timestamp) {
    if (!state.playing) return;

    const elapsed = (timestamp - state.startTime) / 1000;
    const remaining = Math.max(0, 10 - elapsed);

    UI.timerText.textContent = remaining.toFixed(1);

    const dashoffset = 157 * (1 - remaining / 10);
    UI.timerCircle.style.strokeDashoffset = dashoffset;

    if (remaining <= 0) {
        loseGame();
    } else {
        state.timerId = requestAnimationFrame(updateTimer);
    }
}

function spawnObjects() {
    state.objects = [];
    const types = Array(5).fill('rocket').concat(Array(15).fill('other'));
    types.sort(() => Math.random() - 0.5);

    const sizePercent = UI.silhouette.offsetWidth ? (44 / UI.silhouette.offsetWidth * 100) : 15;

    types.forEach(type => {
        let placed = false, attempts = 0, x, y;
        let minRadius = 15; // Starting strict

        while (!placed && attempts < 150) {
            attempts++;
            if (attempts > 50) minRadius = 10;
            if (attempts > 100) minRadius = 5;

            x = Math.random() * (100 - sizePercent);
            y = Math.random() * (100 - sizePercent);

            let overlap = false;
            for (const obj of state.objects) {
                const dist = Math.sqrt((obj.x - x) ** 2 + ((obj.y - y) * 1.33) ** 2); // 1.33 for 3:4 aspect ratio correction
                if (dist < minRadius) {
                    overlap = true;
                    break;
                }
            }
            if (!overlap) placed = true;
        }

        state.objects.push({ x, y, type: type === 'rocket' ? 'rocket' : (Math.random() > 0.5 ? 'star' : 'asteroid') });
    });

    state.objects.forEach(obj => createObjectDOM(obj));
}

function createObjectDOM(obj) {
    const el = document.createElement('div');
    el.className = `game-object ${obj.type}`;

    if (obj.type === 'rocket') el.innerHTML = rocketSVG;
    else if (obj.type === 'star') el.innerHTML = starSVG;
    else el.innerHTML = asteroidSVG;

    el.style.left = `${obj.x}%`;
    el.style.top = `${obj.y}%`;

    const rot = Math.random() * 360;
    el.dataset.rot = rot;
    el.style.transform = `rotate(${rot}deg)`;

    el.addEventListener('pointerdown', handleObjectClick);

    UI.objectsCanvas.appendChild(el);
}

function handleObjectClick(e) {
    if (!state.playing) return;

    const el = e.currentTarget;
    if (el.classList.contains('clicked')) return; // Prevent double click

    el.classList.add('clicked');
    if (navigator.vibrate) navigator.vibrate(50);

    if (el.classList.contains('rocket')) {
        state.rocketsClicked++;

        // Burst particles around clicked rocket
        createBurst(e.clientX, e.clientY);

        const percent = state.rocketsClicked * 20;
        UI.revealContainer.style.height = `${percent}%`;

        if (state.rocketsClicked === 5) {
            winGame();
        }
    } else {
        // Wrong object clicked logic (optional, just wiggle via CSS)
    }
}

function createBurst(x, y) {
    for (let i = 0; i < 8; i++) {
        const p = document.createElement('div');
        p.style.position = 'fixed';
        p.style.left = x + 'px';
        p.style.top = y + 'px';
        p.style.width = '6px';
        p.style.height = '6px';
        p.style.background = '#fff';
        p.style.borderRadius = '50%';
        p.style.pointerEvents = 'none';
        p.style.zIndex = '100';

        const angle = (Math.PI * 2 / 8) * i;
        const dist = 30 + Math.random() * 20;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist;

        p.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: `translate(${tx}px, ${ty}px) scale(0)`, opacity: 0 }
        ], { duration: 500, easing: 'ease-out' });

        document.body.appendChild(p);
        setTimeout(() => p.remove(), 500);
    }
}

function winGame() {
    state.playing = false;
    UI.revealContainer.style.height = '100%';

    // 1. Zoom animation after 1s delay
    setTimeout(() => {
        UI.revealContainer.classList.add('zoom-active');

        // 2. Fade out UI after zoom (which takes 2s)
        setTimeout(() => {
            UI.header.style.opacity = '0';
            UI.celestialBg.forEach(bg => bg.style.opacity = '0');
            // Animate canvas objects out
            Array.from(UI.objectsCanvas.children).forEach((child, i) => {
                setTimeout(() => { child.style.opacity = '0'; }, i * 30);
            });

            // 3. Show glowing text after 1s more
            setTimeout(() => {
                UI.winOverlay.classList.add('show');
                if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]); // Win pattern
            }, 1000);

        }, 2000);

    }, 1000);
}

function loseGame() {
    state.playing = false;
    UI.silhouette.classList.add('shake');
    UI.celestialBg.forEach(bg => bg.style.opacity = '0.05');
    if (navigator.vibrate) navigator.vibrate(400); // long buzz

    setTimeout(() => {
        UI.loseOverlay.classList.add('show');
    }, 500);
}
