'use strict';

/* ---------- settings ---------- */

const recipientName = 'Mom';

// 11:00 AM on Christmas Eve, Central Time (CST is UTC-6 in December).
const unlockTime = Date.parse('2026-12-24T11:00:00-06:00');

// Fetched only once the countdown is over. Nothing in this file, index.html, style.css
// or guesses.js says what the present is, and none of the files below are requested early.
const lockedStyles = ['reveal.css', 'gift.css'];
const lockedScripts = ['reveal.js', 'gift.js'];

/* ---------- preview switches (for whoever is giving the present) ----------
   ?santa=rehearsal  20 seconds before the unlock, then everything plays out
   ?santa=minute     75 seconds before the unlock
   ?santa=open       time is up, present not opened yet
   ?santa=opened     present already opened
   ?warp=2026-12-24T10:59:30-06:00   pretend it is any moment you like
   On the live site every one of these also needs &key=... with the right passphrase.
   Only a fingerprint of the passphrase is stored here, so reading this file does not
   reveal it. Previews keep their own saved guesses and never mark the real present opened. */

const previewKeyFingerprint = 'f28d3ad261f5dbcef920419e08864c3fe3802d4b936c656d39a9cedd415890fa';
const pageParams = new URLSearchParams(window.location.search);
const previewMode = pageParams.get('santa');
const warpTime = Date.parse(pageParams.get('warp') || '');

let isPreview = false;
let clockShift = 0;

async function isPreviewAllowed() {
    if (!previewMode && Number.isNaN(warpTime)) {
        return false;
    }
    if (['localhost', '127.0.0.1', ''].includes(window.location.hostname)) {
        return true;
    }
    const previewKey = pageParams.get('key');
    if (!previewKey || !window.crypto || !window.crypto.subtle) {
        return false;
    }
    const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(previewKey));
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    return fingerprint === previewKeyFingerprint;
}

function applyPreview() {
    isPreview = true;
    storagePrefix = 'giftPreview:';
    if (!Number.isNaN(warpTime)) {
        clockShift = warpTime - Date.now();
    } else if (previewMode === 'rehearsal') {
        clockShift = unlockTime - 20000 - Date.now();
    } else if (previewMode === 'minute') {
        clockShift = unlockTime - 75000 - Date.now();
    } else {
        clockShift = unlockTime + 1000 - Date.now();
    }
}

function now() {
    return Date.now() + clockShift;
}

function wait(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function randomBetween(low, high) {
    return low + Math.random() * (high - low);
}

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- saved state ---------- */

let storagePrefix = 'gift:';

function readStore(key, fallbackValue) {
    try {
        const savedText = window.localStorage.getItem(storagePrefix + key);
        return savedText === null ? fallbackValue : JSON.parse(savedText);
    } catch (storageError) {
        return fallbackValue;
    }
}

function writeStore(key, value) {
    try {
        window.localStorage.setItem(storagePrefix + key, JSON.stringify(value));
    } catch (storageError) {
        // Private browsing can refuse storage. The page still works, it just forgets.
    }
}

/* ---------- honest clock ----------
   The device clock decides nothing on its own. The page asks the server what time it
   really is, and if the device disagrees by more than a minute and a half the server
   wins. Setting a phone's date forward does not open the present. */

const clockTolerance = 90000;
const clockCheckIsFresh = 120000;
let clockCheckedAt = -Infinity;

// Resolves to 'checked' (server time read), 'unavailable' (no server to ask, such as a
// file opened from disk) or 'failed' (the request did not get through).
async function syncClock() {
    if (isPreview || !window.location.protocol.startsWith('http')) {
        clockCheckedAt = performance.now();
        return 'unavailable';
    }
    try {
        const sentAt = Date.now();
        const response = await fetch(`${window.location.pathname}?clock=${sentAt}`, { method: 'HEAD', cache: 'no-store' });
        const receivedAt = Date.now();
        const serverTime = Date.parse(response.headers.get('date') || '');
        if (Number.isNaN(serverTime)) {
            clockCheckedAt = performance.now();
            return 'unavailable';
        }
        const deviceTime = (sentAt + receivedAt) / 2;
        const difference = serverTime + 500 - deviceTime;
        clockShift = Math.abs(difference) > clockTolerance ? difference : 0;
        clockCheckedAt = performance.now();
        return 'checked';
    } catch (networkError) {
        return 'failed';
    }
}

// Keeps asking until the server answers. Used before anything is unlocked.
async function syncClockForCertain() {
    let attempt = 0;
    while (await syncClock() === 'failed') {
        attempt += 1;
        await wait(Math.min(8000, 1500 * attempt));
    }
}

/* ---------- elements ---------- */

const bodyElement = document.body;
const mysteryElement = document.getElementById('mystery');
const presentElement = document.getElementById('present');
const presentButton = document.getElementById('presentButton');
const openButton = document.getElementById('openButton');
const readyCopy = document.getElementById('readyCopy');
const stampElement = document.getElementById('stamp');
const shakeBubble = document.getElementById('shakeBubble');
const shakeHint = document.getElementById('shakeHint');
const finaleNumber = document.getElementById('finaleNumber');
const flashElement = document.getElementById('flash');
const stageElement = document.getElementById('stage');
const giftContainer = document.getElementById('gift');
const soundToggle = document.getElementById('soundToggle');

document.querySelectorAll('.recipient-name').forEach((nameElement) => {
    nameElement.textContent = recipientName;
});


function setPhase(phaseName) {
    bodyElement.className = bodyElement.className.replace(/\bphase-\S+/g, '').trim();
    bodyElement.classList.add(`phase-${phaseName}`);
}

function restartAnimation(element, className) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
}

/* ---------- snow ---------- */

function createSnow(canvas) {
    const drawing = canvas.getContext('2d');
    let flakes = [];
    let frameRequest = null;
    let canvasWidth = 0;
    let canvasHeight = 0;

    function makeFlake(startAnywhere) {
        const depth = Math.random();
        return {
            x: Math.random() * canvasWidth,
            y: startAnywhere ? Math.random() * canvasHeight : -10,
            radius: 0.8 + depth * 2.6,
            fallSpeed: 0.25 + depth * 0.95,
            swayWidth: 0.3 + Math.random() * 0.9,
            swayPhase: Math.random() * Math.PI * 2,
            opacity: 0.25 + depth * 0.6
        };
    }

    function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvasWidth = canvas.clientWidth;
        canvasHeight = canvas.clientHeight;
        canvas.width = canvasWidth * pixelRatio;
        canvas.height = canvasHeight * pixelRatio;
        drawing.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        const flakeCount = Math.min(170, Math.round((canvasWidth * canvasHeight) / 9000));
        flakes = Array.from({ length: flakeCount }, () => makeFlake(true));
        draw();
    }

    function draw() {
        drawing.clearRect(0, 0, canvasWidth, canvasHeight);
        drawing.fillStyle = '#ffffff';
        flakes.forEach((flake) => {
            drawing.globalAlpha = flake.opacity;
            drawing.beginPath();
            drawing.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            drawing.fill();
        });
        drawing.globalAlpha = 1;
    }

    function step() {
        flakes.forEach((flake, flakeIndex) => {
            flake.swayPhase += 0.012;
            flake.y += flake.fallSpeed;
            flake.x += Math.sin(flake.swayPhase) * flake.swayWidth * 0.4;
            if (flake.y > canvasHeight + 10) {
                flakes[flakeIndex] = makeFlake(false);
            }
        });
        draw();
        frameRequest = window.requestAnimationFrame(step);
    }

    function start() {
        if (frameRequest === null && !prefersReducedMotion) {
            frameRequest = window.requestAnimationFrame(step);
        }
    }

    function stop() {
        window.cancelAnimationFrame(frameRequest);
        frameRequest = null;
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stop();
        } else if (!bodyElement.classList.contains('phase-gift')) {
            start();
        }
    });

    resize();
    return { start, stop, resize };
}

const snow = createSnow(document.getElementById('snow'));
snow.start();

/* ---------- string lights ---------- */

const lightColors = ['#ff4d5e', '#ffd24a', '#3fd68b', '#5aa9ff', '#fff3d1'];
const svgNamespace = 'http://www.w3.org/2000/svg';

function makeSvgElement(tagName, attributes) {
    const svgElement = document.createElementNS(svgNamespace, tagName);
    Object.keys(attributes).forEach((attributeName) => {
        svgElement.setAttribute(attributeName, attributes[attributeName]);
    });
    return svgElement;
}

function buildLights() {
    const lightsElement = document.getElementById('lights');
    const stringWidth = lightsElement.clientWidth;
    const stringHeight = 84;
    const swagCount = Math.max(2, Math.round(stringWidth / 300));
    const swagWidth = stringWidth / swagCount;
    const anchorHeight = 6;
    const dipHeight = stringWidth < 700 ? 58 : 70;
    const bulbsPerSwag = stringWidth < 700 ? 4 : 5;

    lightsElement.replaceChildren();
    lightsElement.setAttribute('viewBox', `0 0 ${stringWidth} ${stringHeight}`);

    const gradientHolder = makeSvgElement('defs', {});
    lightColors.forEach((lightColor, colorIndex) => {
        const glowGradient = makeSvgElement('radialGradient', { id: `lightGlow${colorIndex}` });
        glowGradient.appendChild(makeSvgElement('stop', { offset: '0', 'stop-color': lightColor, 'stop-opacity': '0.6' }));
        glowGradient.appendChild(makeSvgElement('stop', { offset: '1', 'stop-color': lightColor, 'stop-opacity': '0' }));
        gradientHolder.appendChild(glowGradient);
    });
    lightsElement.appendChild(gradientHolder);

    let wirePath = `M 0 ${anchorHeight}`;
    let bulbNumber = 0;

    for (let swagIndex = 0; swagIndex < swagCount; swagIndex += 1) {
        const swagStart = swagIndex * swagWidth;
        const swagEnd = swagStart + swagWidth;
        const swagMiddle = swagStart + swagWidth / 2;
        wirePath += ` Q ${swagMiddle} ${dipHeight} ${swagEnd} ${anchorHeight}`;

        for (let bulbIndex = 0; bulbIndex < bulbsPerSwag; bulbIndex += 1) {
            const position = (bulbIndex + 0.5) / bulbsPerSwag;
            const bulbX = swagStart + position * swagWidth;
            const bulbY = (1 - position) * (1 - position) * anchorHeight
                + 2 * (1 - position) * position * dipHeight
                + position * position * anchorHeight;
            const colorIndex = bulbNumber % lightColors.length;

            const bulbGroup = makeSvgElement('g', { class: 'bulb' });
            bulbGroup.style.animationDelay = `${(-Math.random() * 3.2).toFixed(2)}s`;
            bulbGroup.style.animationDuration = `${(2.4 + Math.random() * 2.2).toFixed(2)}s`;
            bulbGroup.appendChild(makeSvgElement('circle', { cx: bulbX, cy: bulbY + 11, r: 20, fill: `url(#lightGlow${colorIndex})` }));
            bulbGroup.appendChild(makeSvgElement('ellipse', { cx: bulbX, cy: bulbY + 11, rx: 4.6, ry: 7, fill: lightColors[colorIndex] }));
            lightsElement.appendChild(bulbGroup);
            lightsElement.appendChild(makeSvgElement('rect', { class: 'cap', x: bulbX - 2.6, y: bulbY, width: 5.2, height: 5, rx: 1 }));
            bulbNumber += 1;
        }
    }

    lightsElement.insertBefore(makeSvgElement('path', { class: 'wire', d: wirePath }), lightsElement.children[1]);
}

let lightsResizeTimer = null;
window.addEventListener('resize', () => {
    clearTimeout(lightsResizeTimer);
    lightsResizeTimer = setTimeout(buildLights, 150);
});
buildLights();

/* ---------- confetti ---------- */

function createConfetti(canvas) {
    const drawing = canvas.getContext('2d');
    let pieces = [];
    let frameRequest = null;
    let canvasWidth = 0;
    let canvasHeight = 0;

    function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvasWidth = window.innerWidth;
        canvasHeight = window.innerHeight;
        canvas.width = canvasWidth * pixelRatio;
        canvas.height = canvasHeight * pixelRatio;
        drawing.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    function step() {
        drawing.clearRect(0, 0, canvasWidth, canvasHeight);
        pieces = pieces.filter((piece) => piece.y < canvasHeight + 40 && piece.life > 0);

        pieces.forEach((piece) => {
            piece.velocityX *= 0.985;
            piece.velocityY = piece.velocityY * 0.985 + 0.3;
            piece.x += piece.velocityX + Math.sin(piece.flutter) * 1.2;
            piece.y += piece.velocityY;
            piece.flutter += piece.flutterSpeed;
            piece.rotation += piece.spin;
            piece.life -= 1;

            drawing.save();
            drawing.translate(piece.x, piece.y);
            drawing.rotate(piece.rotation);
            drawing.globalAlpha = Math.min(1, piece.life / 40);
            drawing.fillStyle = piece.color;
            const squash = Math.cos(piece.flutter);
            if (piece.isRound) {
                drawing.beginPath();
                drawing.ellipse(0, 0, piece.size / 2, Math.abs(squash) * piece.size / 2 + 0.5, 0, 0, Math.PI * 2);
                drawing.fill();
            } else {
                drawing.fillRect(-piece.size / 2, -piece.size * 0.3 * squash, piece.size, piece.size * 0.6 * squash);
            }
            drawing.restore();
        });

        if (pieces.length > 0) {
            frameRequest = window.requestAnimationFrame(step);
        } else {
            frameRequest = null;
            drawing.clearRect(0, 0, canvasWidth, canvasHeight);
        }
    }

    function addPiece(x, y, velocityX, velocityY, colors) {
        pieces.push({
            x,
            y,
            velocityX,
            velocityY,
            color: pickRandom(colors),
            size: randomBetween(7, 15),
            isRound: Math.random() < 0.25,
            rotation: Math.random() * Math.PI * 2,
            spin: randomBetween(-0.25, 0.25),
            flutter: Math.random() * Math.PI * 2,
            flutterSpeed: randomBetween(0.08, 0.22),
            life: randomBetween(170, 300)
        });
        if (frameRequest === null) {
            frameRequest = window.requestAnimationFrame(step);
        }
    }

    // x and y are fractions of the screen (0 to 1). angle is in degrees, -90 is straight up.
    function burst({ x = 0.5, y = 0.5, count = 140, colors, angle = -90, spread = 120, power = 17 }) {
        if (prefersReducedMotion) {
            return;
        }
        const pieceCount = Math.round(count * Math.min(1, Math.max(0.5, canvasWidth / 1100)));
        for (let pieceIndex = 0; pieceIndex < pieceCount; pieceIndex += 1) {
            const direction = (angle + randomBetween(-spread / 2, spread / 2)) * Math.PI / 180;
            const speed = power * randomBetween(0.35, 1);
            addPiece(x * canvasWidth, y * canvasHeight, Math.cos(direction) * speed, Math.sin(direction) * speed, colors);
        }
    }

    function shower({ count = 160, colors, duration = 2200 }) {
        if (prefersReducedMotion) {
            return;
        }
        const startedAt = performance.now();
        let dropped = 0;
        function drop() {
            const progress = Math.min(1, (performance.now() - startedAt) / duration);
            const shouldHaveDropped = Math.floor(progress * count);
            while (dropped < shouldHaveDropped) {
                addPiece(Math.random() * canvasWidth, -20, randomBetween(-2, 2), randomBetween(1, 5), colors);
                dropped += 1;
            }
            if (progress < 1) {
                window.requestAnimationFrame(drop);
            }
        }
        drop();
    }

    function clear() {
        pieces = [];
    }

    window.addEventListener('resize', resize);
    resize();
    return { burst, shower, clear };
}

const confetti = createConfetti(document.getElementById('confetti'));
const christmasColors = ['#ffc72c', '#ffe08a', '#e8324f', '#b3122f', '#3fd68b', '#fffaf0'];

/* ---------- sound ---------- */

function createSound() {
    let audioContext = null;
    let masterVolume = null;
    let isEnabled = readStore('sound', true);
    let isResuming = false;

    // Browsers only allow sound after a tap or key press, so this is called from those.
    function unlock() {
        if (!isEnabled) {
            return;
        }
        if (!audioContext) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                return;
            }
            audioContext = new AudioContextClass();
            masterVolume = audioContext.createGain();
            masterVolume.gain.value = 0.55;
            masterVolume.connect(audioContext.destination);
        }
        if (audioContext.state === 'suspended' && !isResuming) {
            isResuming = true;
            const stopResuming = () => {
                isResuming = false;
            };
            audioContext.resume().then(stopResuming, stopResuming);
        }
    }

    function canPlay() {
        return Boolean(isEnabled && audioContext && (audioContext.state === 'running' || isResuming));
    }

    function playTone({ frequency, endFrequency, delay = 0, duration = 0.3, type = 'sine', volume = 0.25, attack = 0.006 }) {
        const startTime = audioContext.currentTime + delay;
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        if (endFrequency) {
            oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
        }
        envelope.gain.setValueAtTime(0.0001, startTime);
        envelope.gain.exponentialRampToValueAtTime(volume, startTime + attack);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        oscillator.connect(envelope);
        envelope.connect(masterVolume);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.05);
    }

    function playNoise({ delay = 0, duration = 0.2, volume = 0.2, filterType = 'bandpass', filterFrequency = 3000 }) {
        const startTime = audioContext.currentTime + delay;
        const sampleCount = Math.ceil(audioContext.sampleRate * duration);
        const noiseBuffer = audioContext.createBuffer(1, sampleCount, audioContext.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
            samples[sampleIndex] = Math.random() * 2 - 1;
        }
        const source = audioContext.createBufferSource();
        const filter = audioContext.createBiquadFilter();
        const envelope = audioContext.createGain();
        source.buffer = noiseBuffer;
        filter.type = filterType;
        filter.frequency.value = filterFrequency;
        envelope.gain.setValueAtTime(volume, startTime);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        source.connect(filter);
        filter.connect(envelope);
        envelope.connect(masterVolume);
        source.start(startTime);
    }

    function playBell(frequency, delay, length) {
        playTone({ frequency, delay, duration: length, volume: 0.22 });
        playTone({ frequency: frequency * 2, delay, duration: length * 0.7, volume: 0.09 });
        playTone({ frequency: frequency * 3.01, delay, duration: length * 0.4, volume: 0.045 });
        playNoise({ delay, duration: 0.05, volume: 0.05, filterType: 'highpass', filterFrequency: 6500 });
    }

    const sounds = {
        tick(isUrgent) {
            playTone({ frequency: isUrgent ? 1320 : 880, duration: 0.09, type: 'triangle', volume: 0.2 });
        },
        rattle() {
            [0, 0.09, 0.2, 0.28].forEach((delay) => {
                playNoise({ delay, duration: 0.06, volume: 0.16, filterFrequency: randomBetween(1800, 3600) });
            });
        },
        thud() {
            playTone({ frequency: 130, endFrequency: 55, duration: 0.18, volume: 0.4 });
            playNoise({ duration: 0.08, volume: 0.14, filterType: 'lowpass', filterFrequency: 900 });
        },
        chime() {
            playBell(523.25, 0, 2.4);
            playBell(659.25, 0.05, 2.2);
            playBell(783.99, 0.1, 2.6);
        },
        // The opening phrase of "Jingle Bells" on sleigh bells.
        jingle() {
            const noteE = 659.25;
            const noteG = 783.99;
            const noteC = 523.25;
            const noteD = 587.33;
            const beat = 0.21;
            [
                [noteE, 0, 0.4], [noteE, 1, 0.4], [noteE, 2, 0.7],
                [noteE, 4, 0.4], [noteE, 5, 0.4], [noteE, 6, 0.7],
                [noteE, 8, 0.4], [noteG, 9, 0.4], [noteC, 10, 0.5], [noteD, 11, 0.4],
                [noteE, 12, 1.6]
            ].forEach(([frequency, beatNumber, length]) => playBell(frequency, beatNumber * beat, length));
        },
        boom() {
            playTone({ frequency: 150, endFrequency: 36, duration: 0.9, volume: 0.6 });
            playNoise({ duration: 0.7, volume: 0.3, filterType: 'lowpass', filterFrequency: 1400 });
            playNoise({ delay: 0.05, duration: 1.4, volume: 0.08, filterType: 'highpass', filterFrequency: 5000 });
        },
        sparkle() {
            [1318.5, 1568, 2093, 2637].forEach((frequency, noteIndex) => {
                playTone({ frequency, delay: noteIndex * 0.07, duration: 0.5, volume: 0.1 });
            });
        },
        // Building blocks for the files that load after the countdown.
        tones(toneList) {
            toneList.forEach(playTone);
        }
    };

    const player = { unlock };
    Object.keys(sounds).forEach((soundName) => {
        player[soundName] = (...soundArguments) => {
            if (canPlay()) {
                sounds[soundName](...soundArguments);
            }
        };
    });

    player.isEnabled = () => isEnabled;
    player.setEnabled = (shouldEnable) => {
        isEnabled = shouldEnable;
        writeStore('sound', isEnabled);
        if (isEnabled) {
            unlock();
        } else if (audioContext) {
            audioContext.suspend();
        }
    };

    return player;
}

const sound = createSound();

function renderSoundToggle() {
    soundToggle.setAttribute('aria-pressed', String(sound.isEnabled()));
    soundToggle.querySelector('.sound-icon').textContent = sound.isEnabled() ? '🔔' : '🔕';
    soundToggle.querySelector('.sound-label').textContent = sound.isEnabled() ? 'Sound on' : 'Sound off';
}

soundToggle.addEventListener('click', () => {
    sound.setEnabled(!sound.isEnabled());
    renderSoundToggle();
    sound.sparkle();
});
renderSoundToggle();

['pointerdown', 'keydown'].forEach((gestureName) => {
    document.addEventListener(gestureName, () => sound.unlock(), { passive: true });
});

/* ---------- countdown ---------- */

const dayValue = document.getElementById('dayValue').firstElementChild;
const hourValue = document.getElementById('hourValue').firstElementChild;
const minuteValue = document.getElementById('minuteValue').firstElementChild;
const secondValue = document.getElementById('secondValue').firstElementChild;

const secondLength = 1000;
const minuteLength = secondLength * 60;
const hourLength = minuteLength * 60;
const dayLength = hourLength * 24;

let countdownTimer = null;
let lastEarlyCheckAt = -Infinity;
let lastFinaleSecond = null;
let wasCountingDown = false;

function setValue(valueElement, newText) {
    if (valueElement.textContent !== newText) {
        valueElement.textContent = newText;
        restartAnimation(valueElement, 'tick');
    }
}

function updateCountdown() {
    const timeLeft = unlockTime - now();

    if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        confirmUnlock();
        return;
    }

    // Check the real time once more just before the end, so zero can unlock without a pause.
    if (timeLeft <= 40 * secondLength && performance.now() - lastEarlyCheckAt > 20000) {
        lastEarlyCheckAt = performance.now();
        syncClock();
    }

    wasCountingDown = true;
    setValue(dayValue, String(Math.floor(timeLeft / dayLength)).padStart(2, '0'));
    setValue(hourValue, String(Math.floor((timeLeft % dayLength) / hourLength)).padStart(2, '0'));
    setValue(minuteValue, String(Math.floor((timeLeft % hourLength) / minuteLength)).padStart(2, '0'));
    setValue(secondValue, String(Math.floor((timeLeft % minuteLength) / secondLength)).padStart(2, '0'));

    if (timeLeft <= 10 * secondLength) {
        setPhase('ten');
        const finaleSecond = Math.ceil(timeLeft / secondLength);
        if (finaleSecond !== lastFinaleSecond) {
            lastFinaleSecond = finaleSecond;
            finaleNumber.textContent = String(finaleSecond);
            restartAnimation(finaleNumber, 'is-pop');
            sound.tick(finaleSecond <= 3);
        }
    } else if (timeLeft <= minuteLength) {
        setPhase('final');
    } else {
        setPhase('waiting');
    }
}

function startCountdown() {
    clearInterval(countdownTimer);
    countdownTimer = setInterval(updateCountdown, 200);
    updateCountdown();
}

// Zero on the device clock is not enough. Unless the server's time was checked in the
// last couple of minutes, ask again (and wait for a real answer) before unlocking.
async function confirmUnlock() {
    if (performance.now() - clockCheckedAt > clockCheckIsFresh) {
        if (!wasCountingDown) {
            setPhase('loading');
        }
        await syncClockForCertain();
    }
    if (unlockTime - now() > 0) {
        startCountdown();
    } else {
        unlockPresent();
    }
}

/* ---------- the locked files ---------- */

let lockedFilesPromise = null;

function loadStyle(fileName) {
    return new Promise((resolve, reject) => {
        const linkElement = document.createElement('link');
        linkElement.rel = 'stylesheet';
        linkElement.href = fileName;
        linkElement.addEventListener('load', resolve);
        linkElement.addEventListener('error', () => reject(new Error(`Could not load ${fileName}`)));
        document.head.appendChild(linkElement);
    });
}

function loadScript(fileName) {
    return new Promise((resolve, reject) => {
        const scriptElement = document.createElement('script');
        scriptElement.src = fileName;
        scriptElement.addEventListener('load', resolve);
        scriptElement.addEventListener('error', () => reject(new Error(`Could not load ${fileName}`)));
        document.head.appendChild(scriptElement);
    });
}

function loadLockedFiles() {
    if (!lockedFilesPromise) {
        lockedFilesPromise = Promise.all([...lockedStyles.map(loadStyle), ...lockedScripts.map(loadScript)])
            .catch((loadError) => {
                lockedFilesPromise = null;
                throw loadError;
            });
    }
    return lockedFilesPromise;
}

/* ---------- time is up ---------- */

let giftHandle = null;
let isOpening = false;
const readyNote = document.getElementById('readyNote');
const readyNoteText = readyNote.textContent;

function showReadyToOpen(noteText) {
    setPhase('ready');
    readyCopy.hidden = false;
    openButton.hidden = false;
    readyNote.textContent = noteText || readyNoteText;
    presentButton.setAttribute('aria-label', 'Open your present');
    shakeBubble.classList.remove('is-shown');
}

function unlockPresent() {
    const alreadyOpened = isPreview ? previewMode === 'opened' : readStore('opened', false);

    if (alreadyOpened) {
        showGift().catch(() => showReadyToOpen('that did not load, try again'));
        return;
    }

    showReadyToOpen();
    loadLockedFiles().catch(() => {});

    if (wasCountingDown) {
        restartAnimation(flashElement, 'is-on');
        sound.chime();
        confetti.burst({ x: 0.5, y: 0.55, count: 120, colors: christmasColors, spread: 360, power: 15 });
        openButton.focus({ preventScroll: true });
    }
}

async function openGift() {
    if (isOpening) {
        return;
    }
    isOpening = true;
    sound.unlock();
    setPhase('opening');
    sound.jingle();

    try {
        const filesReady = loadLockedFiles().then(() => {
            // Start fetching the first photo now so it is there when the curtain lifts.
            if (window.Gift.preload) {
                window.Gift.preload();
            }
        });
        await wait(prefersReducedMotion ? 300 : 1500);

        presentElement.classList.add('is-open');
        restartAnimation(flashElement, 'is-on');
        sound.boom();
        confetti.burst({ x: 0.5, y: 0.5, count: 240, colors: christmasColors, spread: 150, power: 22 });

        await Promise.all([filesReady, wait(prefersReducedMotion ? 400 : 1700)]);

        stageElement.hidden = false;
        void stageElement.offsetWidth;
        stageElement.classList.add('is-visible');

        await window.Reveal.play({
            stage: stageElement,
            recipient: recipientName,
            confetti,
            sound,
            reducedMotion: prefersReducedMotion
        });

        if (!isPreview) {
            writeStore('opened', true);
        }
        await showGift();
    } catch (openError) {
        // Most likely the connection dropped. Put the box back so it can be tried again.
        presentElement.classList.remove('is-open');
        stageElement.classList.remove('is-visible');
        stageElement.hidden = true;
        showReadyToOpen('that did not load, try again');
    }
    isOpening = false;
}

async function showGift() {
    await loadLockedFiles();
    giftContainer.hidden = false;
    giftHandle = window.Gift.mount(giftContainer, {
        now,
        recipient: recipientName,
        guesses: readStore('guesses', []),
        onReplay: replayUnwrapping
    });
    void giftContainer.offsetWidth;
    giftContainer.classList.add('is-visible');
    await wait(1300);
    setPhase('gift');
    snow.stop();
    stageElement.classList.remove('is-visible');
    stageElement.hidden = true;
    stageElement.replaceChildren();
    presentElement.classList.remove('is-open');
}

function replayUnwrapping() {
    if (giftHandle) {
        giftHandle.destroy();
        giftHandle = null;
    }
    giftContainer.classList.remove('is-visible');
    giftContainer.hidden = true;
    giftContainer.replaceChildren();
    showReadyToOpen();
    snow.resize();
    snow.start();
    window.scrollTo(0, 0);
    openGift();
}

openButton.addEventListener('click', openGift);

/* ---------- shaking the box ---------- */

const fallbackGuesser = {
    respond: () => ({ mood: 'no', text: 'No.' }),
    shake: () => '*rattle rattle*',
    placeholders: ['A pony?'],
    taunts: []
};
const guesser = window.GiftGuesser || fallbackGuesser;

let shakeCount = 0;
let shakeBubbleTimer = null;

presentButton.addEventListener('click', () => {
    if (bodyElement.classList.contains('phase-ready')) {
        openGift();
        return;
    }
    if (!bodyElement.classList.contains('phase-waiting') && !bodyElement.classList.contains('phase-final')) {
        return;
    }
    shakeCount += 1;
    writeStore('shakes', shakeCount);
    restartAnimation(presentElement, 'is-shaking');
    sound.rattle();
    shakeHint.classList.add('is-used');
    shakeBubble.textContent = guesser.shake(shakeCount);
    shakeBubble.classList.add('is-shown');
    clearTimeout(shakeBubbleTimer);
    shakeBubbleTimer = setTimeout(() => shakeBubble.classList.remove('is-shown'), 3600);
});

/* ---------- the guess box ---------- */

const guessSection = document.querySelector('.guess');
const guessForm = document.getElementById('guessForm');
const guessInput = document.getElementById('guessInput');
const guessSubmit = document.getElementById('guessSubmit');
const guessCount = document.getElementById('guessCount');
const elfFace = document.getElementById('elfFace');
const bubbleElement = document.getElementById('bubble');
const bubbleEcho = document.getElementById('bubbleEcho');
const bubbleText = document.getElementById('bubbleText');
const bubbleLive = document.getElementById('bubbleLive');

const elfFaces = {
    idle: '🧝',
    laugh: '🤣',
    mock: '😏',
    no: '🙅',
    maybe: '🤔',
    suspicious: '🤨',
    sweet: '🥹',
    hint: '🤫'
};
const stampWords = ['Nope', 'No.', 'Denied', 'Nice try', 'Wrong'];
const maximumSavedGuesses = 500;

let guessHistory = [];
let isAnswering = false;
let answerNumber = 0;
let elfResetTimer = null;
let lastInteractionAt = Date.now();

function renderGuessCount() {
    guessCount.textContent = guessHistory.length > 0 ? `Guess #${guessHistory.length}` : '';
}

function setElfFace(mood) {
    elfFace.textContent = elfFaces[mood] || elfFaces.idle;
    restartAnimation(elfFace, 'is-swapped');
    clearTimeout(elfResetTimer);
    if (mood !== 'idle') {
        elfResetTimer = setTimeout(() => setElfFace('idle'), 8000);
    }
}

function setMood(mood) {
    guessSection.className = guessSection.className.replace(/\bmood-\S+/g, '').trim();
    void guessSection.offsetWidth;
    guessSection.classList.add(`mood-${mood}`);
    setElfFace(mood);
}

function floatEmoji(emojiList, emojiCount) {
    if (prefersReducedMotion) {
        return;
    }
    const elfBox = elfFace.getBoundingClientRect();
    for (let emojiIndex = 0; emojiIndex < emojiCount; emojiIndex += 1) {
        const floatingEmoji = document.createElement('span');
        floatingEmoji.className = 'floaty';
        floatingEmoji.textContent = pickRandom(emojiList);
        floatingEmoji.style.left = `${elfBox.left + randomBetween(-6, 20)}px`;
        floatingEmoji.style.top = `${elfBox.top + randomBetween(-10, 10)}px`;
        floatingEmoji.style.setProperty('--drift', `${randomBetween(-50, 90)}px`);
        floatingEmoji.style.setProperty('--spin', `${randomBetween(-40, 40)}deg`);
        floatingEmoji.style.animationDelay = `${emojiIndex * 0.09}s`;
        floatingEmoji.addEventListener('animationend', () => floatingEmoji.remove());
        document.body.appendChild(floatingEmoji);
    }
}

function playMoodEffects(mood) {
    if (mood === 'no') {
        stampElement.textContent = pickRandom(stampWords);
        restartAnimation(stampElement, 'is-hit');
        sound.thud();
    } else if (mood === 'laugh') {
        floatEmoji(['😂', '🤣', '😆'], 7);
    } else if (mood === 'sweet') {
        floatEmoji(['❤️', '💛', '🎄'], 6);
    } else if (mood === 'suspicious') {
        floatEmoji(['👀'], 2);
    } else if (mood === 'hint') {
        floatEmoji(['🤫', '✨'], 3);
    }
}

async function typeOut(fullText, thisAnswer) {
    bubbleLive.textContent = fullText;
    if (prefersReducedMotion) {
        bubbleText.textContent = fullText;
        return;
    }
    const characters = Array.from(fullText);
    bubbleText.textContent = '';
    for (let characterIndex = 0; characterIndex < characters.length; characterIndex += 1) {
        if (thisAnswer !== answerNumber) {
            return;
        }
        bubbleText.textContent += characters[characterIndex];
        await wait(/[.,!?…]/.test(characters[characterIndex]) ? 110 : 17);
    }
}

async function sayLine({ mood, text, echo }) {
    answerNumber += 1;
    const thisAnswer = answerNumber;
    isAnswering = true;
    guessSubmit.disabled = true;
    bubbleEcho.textContent = echo || '';
    bubbleElement.classList.add('is-typing');

    // The pause is the same whatever the answer is, so it never gives anything away.
    await wait(randomBetween(650, 1400));
    if (thisAnswer !== answerNumber) {
        return;
    }

    bubbleElement.classList.remove('is-typing');
    setMood(mood);
    playMoodEffects(mood);
    await typeOut(text, thisAnswer);

    if (thisAnswer === answerNumber) {
        isAnswering = false;
        guessSubmit.disabled = false;
    }
}

function handleGuess(rawGuess) {
    const guessText = rawGuess.trim().slice(0, 200);
    lastInteractionAt = Date.now();

    if (guessText) {
        guessHistory.push({ text: guessText, at: Date.now() });
        guessHistory = guessHistory.slice(-maximumSavedGuesses);
        writeStore('guesses', guessHistory);
        renderGuessCount();
    }

    const timeLeft = Math.max(0, unlockTime - now());
    let answer;
    try {
        answer = guesser.respond(rawGuess, {
            name: recipientName,
            guessNumber: Math.max(1, guessHistory.length),
            previous: guessHistory.slice(0, guessText ? -1 : undefined).map((savedGuess) => savedGuess.text),
            daysLeft: Math.floor(timeLeft / dayLength),
            hoursLeft: Math.floor(timeLeft / hourLength)
        });
    } catch (guesserError) {
        answer = null;
    }
    if (!answer || !answer.text) {
        answer = { mood: 'no', text: 'No.' };
    }

    sayLine({
        mood: answer.mood,
        text: answer.text,
        echo: guessText ? `You: “${guessText}”` : ''
    });
}

guessForm.addEventListener('submit', (submitEvent) => {
    submitEvent.preventDefault();
    if (isAnswering) {
        return;
    }
    const rawGuess = guessInput.value;
    guessInput.value = '';
    handleGuess(rawGuess);
});

guessInput.addEventListener('input', () => {
    lastInteractionAt = Date.now();
});

function greet() {
    const guessTotal = guessHistory.length;
    bubbleText.textContent = guessTotal > 0
        ? `Back again? That's ${guessTotal} ${guessTotal === 1 ? 'guess' : 'guesses'} so far and I have confirmed nothing. Go on.`
        : `I'm Jingles. I guard the box. Guess all you want, ${recipientName}, I'm not telling.`;
    bubbleLive.textContent = bubbleText.textContent;
    renderGuessCount();
}

let placeholderIndex = 0;
setInterval(() => {
    if (document.activeElement === guessInput || guessInput.value || guesser.placeholders.length === 0) {
        return;
    }
    placeholderIndex = (placeholderIndex + 1) % guesser.placeholders.length;
    guessInput.placeholder = guesser.placeholders[placeholderIndex];
}, 4500);

// If she just sits there looking at it, Jingles gets bored and says something.
setInterval(() => {
    const isIdle = Date.now() - lastInteractionAt > 50000;
    const isWaiting = bodyElement.classList.contains('phase-waiting');
    if (!isIdle || !isWaiting || isAnswering || document.hidden || guesser.taunts.length === 0) {
        return;
    }
    lastInteractionAt = Date.now();
    sayLine({ mood: 'mock', text: pickRandom(guesser.taunts), echo: '' });
}, 10000);

/* ---------- start ---------- */

async function start() {
    if (await isPreviewAllowed()) {
        applyPreview();
        document.getElementById('previewBadge').hidden = false;
    }
    guessHistory = readStore('guesses', []);
    shakeCount = readStore('shakes', 0);
    greet();

    if (unlockTime - now() <= 0) {
        // The device says time is up. Show nothing until the server agrees.
        setPhase('loading');
        await syncClockForCertain();
    } else {
        syncClock().then(() => {
            if (countdownTimer !== null) {
                updateCountdown();
            }
        });
    }
    startCountdown();
}

start();

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && countdownTimer !== null) {
        syncClock().then(updateCountdown);
    }
});
