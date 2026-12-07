/*
 * gift.js: the real gift. A countdown to Warriors at Knicks, shown after the unwrapping.
 *
 * Classic script, no dependencies. Defines one global:
 *
 *   const gift = Gift.mount(container, { now, recipient, guesses, onReplay });
 *   gift.destroy();
 *
 * Styles live in gift.css. The slideshow photos come from images/credits.json.
 */
(function () {
    'use strict';

    // Set this to a path such as 'images/nyk-logo.svg' if a Knicks logo file is ever added.
    // While it is null an original "NY" roundel is drawn instead.
    const knicksLogoFile = null;
    const warriorsLogoFile = 'images/gsw-logo.svg';

    const tipoffTime = new Date('2027-02-14T01:30:00Z').getTime();
    const postGameDelay = 3.5 * 60 * 60 * 1000;

    const creditsFile = 'images/credits.json';
    const slideDuration = 6000;
    const guessDisplayLimit = 40;
    const guessTextLimit = 140;
    const panelGap = 12;

    const svgNamespace = 'http://www.w3.org/2000/svg';

    // Only loaded after the reveal, so the answers can sit here in plain text.
    const closeKeywords = [
        'basketball', 'nba', 'warriors', 'warrior', 'golden state', 'dubs', 'curry', 'steph', 'draymond',
        'knicks', 'knick', 'new york', 'ny', 'nyc', 'manhattan', 'big apple', 'madison square garden', 'msg',
        'the garden'
    ];
    const warmKeywords = [
        'trip', 'vacation', 'travel', 'getaway', 'flight', 'plane', 'ticket', 'tickets', 'game', 'sport',
        'sports', 'sporting event'
    ];
    const closePattern = buildKeywordPattern(closeKeywords);
    const warmPattern = buildKeywordPattern(warmKeywords);

    const verdicts = {
        close: { icon: '\u{1F525}', label: 'Suspiciously close', className: 'gift-verdict-close' },
        warm: { icon: '\u{1F324}\uFE0F', label: 'Warm-ish', className: 'gift-verdict-warm' },
        cold: { icon: '\u{1F9CA}', label: 'Not even close', className: 'gift-verdict-cold' }
    };

    let creditsRequest = null;
    let preloadedImage = null;
    let mountCount = 0;
    const mountedGifts = new WeakMap();

    function createElement(tagName, className, text) {
        const element = document.createElement(tagName);
        if (className) {
            element.className = className;
        }
        if (text !== undefined) {
            element.textContent = text;
        }
        return element;
    }

    function createSvgElement(tagName, attributes) {
        const element = document.createElementNS(svgNamespace, tagName);
        Object.keys(attributes).forEach((attributeName) => {
            element.setAttribute(attributeName, attributes[attributeName]);
        });
        return element;
    }

    function createLinkButton(className, text) {
        const button = createElement('button', `gift-link ${className}`, text);
        button.type = 'button';
        return button;
    }

    function setText(element, newText) {
        if (element.textContent !== newText) {
            element.textContent = newText;
        }
    }

    /* ---------- guesses ---------- */

    function buildKeywordPattern(keywords) {
        const alternatives = keywords.map((keyword) => keyword.replace(/ /g, ' +')).join('|');
        return new RegExp(`(?:^| )(?:${alternatives})s?(?: |$)`);
    }

    function normalizeGuess(text) {
        return String(text)
            .toLowerCase()
            .normalize('NFKD')
            .replace(/[\u0300-\u036F]/g, '')
            .replace(/['\u2018\u2019]/g, '')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function judgeGuess(text) {
        const normalizedText = normalizeGuess(text);
        if (closePattern.test(normalizedText)) {
            return 'close';
        }
        if (warmPattern.test(normalizedText)) {
            return 'warm';
        }
        return 'cold';
    }

    function cleanGuesses(rawGuesses) {
        if (!Array.isArray(rawGuesses)) {
            return [];
        }
        const guesses = [];
        rawGuesses.forEach((rawGuess) => {
            const rawText = rawGuess && typeof rawGuess === 'object' ? rawGuess.text : rawGuess;
            if (typeof rawText !== 'string' && typeof rawText !== 'number') {
                return;
            }
            const text = String(rawText).replace(/\s+/g, ' ').trim();
            if (!text) {
                return;
            }
            const time = rawGuess && typeof rawGuess === 'object' ? Number(rawGuess.at) : NaN;
            guesses.push({ text: text, at: time, verdict: judgeGuess(text) });
        });
        if (guesses.every((guess) => Number.isFinite(guess.at))) {
            guesses.sort((firstGuess, secondGuess) => firstGuess.at - secondGuess.at);
        }
        return guesses;
    }

    function summarizeGuesses(guesses) {
        const closeCount = guesses.filter((guess) => guess.verdict === 'close').length;
        const warmCount = guesses.filter((guess) => guess.verdict === 'warm').length;
        const guessWord = guesses.length === 1 ? 'guess' : 'guesses';
        const warmNote = warmCount > 0 ? `, ${warmCount} warm-ish` : '';
        const ending = closeCount > 0
            ? 'You were onto us. Jingles never cracked.'
            : 'Jingles is proud of you anyway.';
        return `${guesses.length} ${guessWord}. ${closeCount} close${warmNote}. ${ending}`;
    }

    function buildGuessItem(guess, guessNumber) {
        const verdict = verdicts[guess.verdict];
        const shownText = guess.text.length > guessTextLimit
            ? `${guess.text.slice(0, guessTextLimit).trim()}\u2026`
            : guess.text;

        const itemElement = createElement('li', 'gift-guess');
        const numberElement = createElement('span', 'gift-guess-number', String(guessNumber).padStart(2, '0'));
        numberElement.setAttribute('aria-hidden', 'true');
        itemElement.appendChild(numberElement);
        itemElement.appendChild(createElement('span', 'gift-guess-text', shownText));
        itemElement.appendChild(createElement('span', `gift-verdict ${verdict.className}`, `${verdict.icon} ${verdict.label}`));
        return itemElement;
    }

    function fillGuessesPanel(bodyElements, guesses) {
        bodyElements.summary.textContent = summarizeGuesses(guesses);

        const hiddenCount = Math.max(0, guesses.length - guessDisplayLimit);
        if (hiddenCount > 0) {
            bodyElements.list.appendChild(createElement('li', 'gift-guess-earlier', `\u2026and ${hiddenCount} more before these`));
        }
        guesses.slice(hiddenCount).forEach((guess, shownIndex) => {
            bodyElements.list.appendChild(buildGuessItem(guess, hiddenCount + shownIndex + 1));
        });
    }

    /* ---------- photo credits ---------- */

    function resolveImageUrl(file) {
        const path = file.indexOf('/') === -1 ? `images/${file}` : file;
        try {
            return new URL(path, document.baseURI).href;
        } catch (error) {
            return '';
        }
    }

    function readText(value) {
        return typeof value === 'string' ? value.trim() : '';
    }

    function parseCredits(entries) {
        if (!Array.isArray(entries)) {
            return [];
        }
        const slides = [];
        entries.forEach((entry) => {
            const file = entry ? readText(entry.file) : '';
            const url = file ? resolveImageUrl(file) : '';
            if (!url) {
                return;
            }
            const subject = readText(entry.subject) || readText(entry.caption) || readText(entry.commonsTitle) || 'Photo';
            const pageUrl = readText(entry.pageUrl);
            slides.push({
                url: url,
                caption: readText(entry.caption) || subject,
                subject: subject,
                pageUrl: /^https?:\/\//i.test(pageUrl) ? pageUrl : '',
                author: readText(entry.author),
                license: readText(entry.license)
            });
        });
        return slides;
    }

    function loadCredits() {
        if (!creditsRequest) {
            if (typeof fetch !== 'function') {
                return Promise.resolve([]);
            }
            creditsRequest = fetch(creditsFile)
                .then((response) => {
                    if (!response.ok) {
                        throw new Error(`credits.json answered ${response.status}`);
                    }
                    return response.json();
                })
                .then(parseCredits)
                .catch(() => [])
                .then((slides) => {
                    if (slides.length === 0) {
                        // Nothing usable this time: let the next mount try again.
                        creditsRequest = null;
                    }
                    return slides;
                });
        }
        return creditsRequest;
    }

    // Optional warm-up the host can call during the unwrapping so the first photo is ready.
    function preload() {
        return loadCredits().then((slides) => {
            if (slides.length > 0 && !preloadedImage) {
                preloadedImage = new Image();
                preloadedImage.src = slides[0].url;
            }
        });
    }

    function buildCreditItem(slide) {
        const itemElement = createElement('li');
        if (slide.pageUrl) {
            const linkElement = createElement('a', '', slide.subject);
            linkElement.href = slide.pageUrl;
            linkElement.target = '_blank';
            linkElement.rel = 'noopener';
            itemElement.appendChild(linkElement);
        } else {
            itemElement.appendChild(createElement('span', '', slide.subject));
        }
        let attribution = slide.author ? ` by ${slide.author}` : '';
        if (slide.license) {
            attribution += `, ${slide.license}`;
        }
        if (attribution) {
            itemElement.appendChild(document.createTextNode(attribution));
        }
        return itemElement;
    }

    /* ---------- page pieces ---------- */

    function buildBackground() {
        const slideshowElement = createElement('div', 'gift-slideshow');
        slideshowElement.setAttribute('aria-hidden', 'true');
        return {
            backdrop: createElement('div', 'gift-backdrop'),
            slideshow: slideshowElement,
            wash: createElement('div', 'gift-wash'),
            grain: createElement('div', 'gift-grain')
        };
    }

    function buildTopBar() {
        const topBar = createElement('header', 'gift-topbar');
        const leftSide = createElement('div', 'gift-topbar-left');
        leftSide.appendChild(createElement('span', 'gift-tip', 'NBA Regular Season'));
        leftSide.appendChild(createElement('span', 'gift-divider'));
        leftSide.appendChild(createElement('span', '', 'Madison Square Garden, New York'));
        topBar.appendChild(leftSide);
        topBar.appendChild(createElement('div', 'gift-topbar-right', 'Feb 13, 2027 \u00B7 8:30 PM ET'));
        return topBar;
    }

    function buildGiftTag(recipient) {
        const tagElement = createElement('div', 'gift-tag');
        const iconElement = createElement('span', 'gift-tag-icon', '\u{1F381}');
        iconElement.setAttribute('aria-hidden', 'true');
        const textElement = createElement('span', '', 'Merry Christmas, ');
        textElement.appendChild(createElement('span', 'gift-tag-name', recipient));
        tagElement.appendChild(iconElement);
        tagElement.appendChild(textElement);
        return tagElement;
    }

    function buildLogoImage(file, description) {
        const logoElement = createElement('img', 'gift-team-logo');
        logoElement.src = file;
        logoElement.alt = description;
        return logoElement;
    }

    // An original typographic badge, not the team's artwork.
    function buildKnicksMark() {
        const markElement = createSvgElement('svg', {
            'class': 'gift-team-logo gift-team-mark',
            viewBox: '0 0 100 100',
            role: 'img',
            'aria-label': 'New York Knicks'
        });
        markElement.appendChild(createSvgElement('circle', { cx: 50, cy: 50, r: 47, fill: '#006bb4', stroke: '#f58426', 'stroke-width': 6 }));
        markElement.appendChild(createSvgElement('circle', { cx: 50, cy: 50, r: 38.5, fill: 'none', stroke: '#dfe8f5', 'stroke-opacity': 0.35, 'stroke-width': 1 }));
        const lettersElement = createSvgElement('text', { x: 50.5, y: 67, 'text-anchor': 'middle', 'font-size': 48, fill: '#ffffff' });
        lettersElement.textContent = 'NY';
        markElement.appendChild(lettersElement);
        return markElement;
    }

    function buildTeam(team) {
        const teamElement = createElement('div', `gift-team ${team.className}`);
        const textElement = createElement('div', 'gift-team-text');
        textElement.appendChild(createElement('span', 'gift-team-city', team.city));
        textElement.appendChild(createElement('span', 'gift-team-name', team.name));
        teamElement.appendChild(team.logo);
        teamElement.appendChild(textElement);
        return teamElement;
    }

    function buildMatchup() {
        const matchupElement = createElement('div', 'gift-matchup');
        const versusElement = createElement('div', 'gift-versus');
        versusElement.appendChild(createElement('span', '', 'vs'));

        matchupElement.appendChild(buildTeam({
            className: 'gift-team-warriors',
            city: 'Golden State',
            name: 'Warriors',
            logo: buildLogoImage(warriorsLogoFile, 'Golden State Warriors logo')
        }));
        matchupElement.appendChild(versusElement);
        matchupElement.appendChild(buildTeam({
            className: 'gift-team-knicks',
            city: 'New York',
            name: 'Knicks',
            logo: knicksLogoFile ? buildLogoImage(knicksLogoFile, 'New York Knicks logo') : buildKnicksMark()
        }));
        return matchupElement;
    }

    function buildClock() {
        const clockElement = createElement('div', 'gift-clock');
        clockElement.setAttribute('role', 'timer');
        clockElement.setAttribute('aria-label', 'Countdown to tipoff');

        const valueElements = {};
        const units = [
            { key: 'day', label: 'Days', zero: '000' },
            { key: 'hour', label: 'Hours', zero: '00' },
            { key: 'minute', label: 'Minutes', zero: '00' },
            { key: 'second', label: 'Seconds', zero: '00' }
        ];
        units.forEach((unit, unitIndex) => {
            if (unitIndex > 0) {
                clockElement.appendChild(createElement('div', 'gift-colon', ':'));
            }
            const unitElement = createElement('div', 'gift-unit');
            const valueElement = createElement('div', 'gift-value');
            valueElements[unit.key] = createElement('span', '', unit.zero);
            valueElement.appendChild(valueElements[unit.key]);
            unitElement.appendChild(valueElement);
            unitElement.appendChild(createElement('div', 'gift-label', unit.label));
            clockElement.appendChild(unitElement);
        });
        return { element: clockElement, values: valueElements };
    }

    function buildPanel(panelName, titleText, closeLabel, titleId) {
        const panelElement = createElement('div', `gift-panel gift-panel-${panelName}`);
        panelElement.setAttribute('role', 'dialog');
        panelElement.setAttribute('aria-labelledby', titleId);
        panelElement.tabIndex = -1;

        const closeButton = createElement('button', 'gift-panel-close', '\u00D7');
        closeButton.type = 'button';
        closeButton.setAttribute('aria-label', closeLabel);

        const titleElement = createElement('h2', '', titleText);
        titleElement.id = titleId;

        panelElement.appendChild(closeButton);
        panelElement.appendChild(titleElement);
        return { element: panelElement, closeButton: closeButton, toggleButton: null };
    }

    /* ---------- mount ---------- */

    function mount(container, options) {
        if (mountedGifts.has(container)) {
            mountedGifts.get(container).destroy();
        }

        const settings = options || {};
        const currentTime = typeof settings.now === 'function' ? settings.now : () => Date.now();
        const recipient = readText(settings.recipient) || 'Mom';
        const guesses = cleanGuesses(settings.guesses);
        const cleanupTasks = [];
        let isDestroyed = false;

        mountCount += 1;
        const mountId = mountCount;

        function listen(target, eventName, handler) {
            target.addEventListener(eventName, handler);
            cleanupTasks.push(() => target.removeEventListener(eventName, handler));
        }

        /* ----- structure ----- */

        const background = buildBackground();
        const topBar = buildTopBar();
        const clock = buildClock();
        const taglineElement = createElement('div', 'gift-tagline', 'Countdown to tipoff in New York City');

        const stageElement = createElement('main', 'gift-stage');
        stageElement.appendChild(buildGiftTag(recipient));
        stageElement.appendChild(buildMatchup());
        stageElement.appendChild(clock.element);
        stageElement.appendChild(taglineElement);

        const bottomBar = createElement('footer', 'gift-bottombar');
        const captionElement = createElement('div', 'gift-caption');
        const captionText = createElement('span', 'gift-caption-text');
        captionElement.appendChild(createElement('span', 'gift-caption-dot'));
        captionElement.appendChild(captionText);
        const dotsElement = createElement('div', 'gift-dots');
        const linksElement = createElement('div', 'gift-links');
        bottomBar.appendChild(captionElement);
        bottomBar.appendChild(dotsElement);
        bottomBar.appendChild(linksElement);

        const creditsPanel = buildPanel('credits', 'Photo Credits', 'Close credits', `gift-credits-title-${mountId}`);
        const creditsList = createElement('ul');
        creditsPanel.element.appendChild(creditsList);

        const guessesPanel = buildPanel('guesses', 'For the record, you guessed', 'Close guesses', `gift-guesses-title-${mountId}`);
        const guessesBody = { summary: createElement('p', 'gift-guess-summary'), list: createElement('ol') };
        guessesPanel.element.appendChild(guessesBody.summary);
        guessesPanel.element.appendChild(guessesBody.list);

        /* ----- panels: one open at a time ----- */

        let openPanel = null;

        function updatePanelOffset() {
            container.style.setProperty('--gift-panel-bottom', `${bottomBar.offsetHeight + panelGap}px`);
        }

        function closeOpenPanel(returnFocus) {
            if (!openPanel) {
                return;
            }
            const closingPanel = openPanel;
            openPanel = null;
            closingPanel.element.classList.remove('gift-open');
            closingPanel.toggleButton.setAttribute('aria-expanded', 'false');
            if (returnFocus) {
                closingPanel.toggleButton.focus();
            }
        }

        function showPanel(panel) {
            closeOpenPanel(false);
            updatePanelOffset();
            openPanel = panel;
            panel.element.classList.add('gift-open');
            panel.toggleButton.setAttribute('aria-expanded', 'true');
            panel.closeButton.focus();
        }

        function connectPanel(panel, toggleButton) {
            panel.toggleButton = toggleButton;
            toggleButton.setAttribute('aria-haspopup', 'dialog');
            toggleButton.setAttribute('aria-expanded', 'false');
            listen(toggleButton, 'click', () => {
                if (openPanel === panel) {
                    closeOpenPanel(true);
                } else {
                    showPanel(panel);
                }
            });
            listen(panel.closeButton, 'click', () => closeOpenPanel(true));
        }

        if (guesses.length > 0) {
            const guessesToggle = createLinkButton('gift-link-guesses', 'Your guesses');
            fillGuessesPanel(guessesBody, guesses);
            connectPanel(guessesPanel, guessesToggle);
            linksElement.appendChild(guessesToggle);
        }

        const replayButton = createLinkButton('gift-link-replay', 'Replay the unwrapping');
        listen(replayButton, 'click', () => {
            if (typeof settings.onReplay === 'function') {
                settings.onReplay();
            }
        });
        linksElement.appendChild(replayButton);

        const creditsToggle = createLinkButton('gift-link-credits', 'Photo credits');
        connectPanel(creditsPanel, creditsToggle);
        linksElement.appendChild(creditsToggle);

        listen(document, 'keydown', (event) => {
            if (event.key === 'Escape' && openPanel) {
                closeOpenPanel(true);
            }
        });

        listen(container, 'click', (event) => {
            if (!openPanel) {
                return;
            }
            const clickedInsidePanel = openPanel.element.contains(event.target);
            const clickedToggle = linksElement.contains(event.target);
            if (!clickedInsidePanel && !clickedToggle) {
                closeOpenPanel(false);
            }
        });

        listen(window, 'resize', () => {
            if (openPanel) {
                updatePanelOffset();
            }
        });

        /* ----- countdown ----- */

        function setValue(valueElement, newText) {
            if (valueElement.textContent !== newText) {
                valueElement.textContent = newText;
                valueElement.classList.remove('gift-tick');
                void valueElement.offsetWidth;
                valueElement.classList.add('gift-tick');
            }
        }

        function updateCountdown() {
            const timeLeft = tipoffTime - currentTime();

            if (timeLeft <= 0) {
                setValue(clock.values.day, '000');
                setValue(clock.values.hour, '00');
                setValue(clock.values.minute, '00');
                setValue(clock.values.second, '00');
                clock.element.classList.add('gift-final');
                setText(taglineElement, -timeLeft > postGameDelay
                    ? `Final buzzer. Hope New York was everything, ${recipient}.`
                    : 'Tipoff! Warriors and Knicks are live from Madison Square Garden');
                return;
            }

            const second = 1000;
            const minute = second * 60;
            const hour = minute * 60;
            const day = hour * 24;

            clock.element.classList.remove('gift-final');
            setText(taglineElement, 'Countdown to tipoff in New York City');
            setValue(clock.values.day, String(Math.floor(timeLeft / day)).padStart(3, '0'));
            setValue(clock.values.hour, String(Math.floor((timeLeft % day) / hour)).padStart(2, '0'));
            setValue(clock.values.minute, String(Math.floor((timeLeft % hour) / minute)).padStart(2, '0'));
            setValue(clock.values.second, String(Math.floor((timeLeft % minute) / second)).padStart(2, '0'));
        }

        /* ----- slideshow ----- */

        let slides = [];
        let slideElements = [];
        let slideStates = [];
        let dotButtons = [];
        let creditItems = [];
        let probeImages = [];
        let currentSlideIndex = -1;
        let wantedSlideIndex = -1;
        let slideTimer = null;

        function findNextUsableSlide(fromIndex) {
            for (let step = 1; step <= slides.length; step += 1) {
                const candidateIndex = (fromIndex + step) % slides.length;
                if (slideStates[candidateIndex] !== 'failed') {
                    return candidateIndex;
                }
            }
            return -1;
        }

        function stopSlideshow() {
            clearInterval(slideTimer);
            slideTimer = null;
            wantedSlideIndex = -1;
            container.classList.remove('gift-has-slides');
        }

        function retireSlide(slideIndex) {
            slideStates[slideIndex] = 'failed';
            dotButtons[slideIndex].hidden = true;
            creditItems[slideIndex].hidden = true;
        }

        // Like the original, only the current photo and the one after it are ever fetched ahead of time.
        function preloadUpcomingSlide() {
            if (currentSlideIndex === -1) {
                return;
            }
            const upcomingSlideIndex = findNextUsableSlide(currentSlideIndex);
            if (upcomingSlideIndex !== -1) {
                probeSlide(upcomingSlideIndex);
            }
        }

        // Fetches a slide's photo off-screen first, so a missing file never shows as a blank slide.
        function probeSlide(slideIndex) {
            if (slideStates[slideIndex] !== 'idle') {
                return;
            }
            slideStates[slideIndex] = 'loading';
            const probeImage = new Image();
            probeImages[slideIndex] = probeImage;

            probeImage.onload = () => {
                if (isDestroyed) {
                    return;
                }
                if (!probeImage.naturalWidth) {
                    probeImage.onerror();
                    return;
                }
                slideStates[slideIndex] = 'ready';
                const imageUrl = `url("${slides[slideIndex].url}")`;
                slideElements[slideIndex].querySelectorAll('div').forEach((layerElement) => {
                    layerElement.style.backgroundImage = imageUrl;
                });
                if (wantedSlideIndex === slideIndex) {
                    showSlide(slideIndex);
                }
            };

            probeImage.onerror = () => {
                if (isDestroyed) {
                    return;
                }
                retireSlide(slideIndex);
                if (wantedSlideIndex === slideIndex) {
                    requestSlide(findNextUsableSlide(slideIndex));
                } else {
                    preloadUpcomingSlide();
                }
            };

            probeImage.src = slides[slideIndex].url;
        }

        function showSlide(slideIndex) {
            currentSlideIndex = slideIndex;
            wantedSlideIndex = slideIndex;

            slideElements.forEach((slideElement, elementIndex) => {
                slideElement.classList.toggle('gift-active', elementIndex === slideIndex);
            });
            dotButtons.forEach((dotButton, dotIndex) => {
                dotButton.classList.toggle('gift-on', dotIndex === slideIndex);
                dotButton.setAttribute('aria-pressed', String(dotIndex === slideIndex));
            });
            captionText.textContent = slides[slideIndex].caption;
            container.classList.add('gift-has-slides');
            preloadUpcomingSlide();
        }

        function requestSlide(slideIndex) {
            if (slideIndex === -1) {
                stopSlideshow();
                return;
            }
            wantedSlideIndex = slideIndex;
            if (slideStates[slideIndex] === 'ready') {
                showSlide(slideIndex);
            } else {
                probeSlide(slideIndex);
            }
        }

        function restartSlideTimer() {
            clearInterval(slideTimer);
            slideTimer = setInterval(() => {
                const nextSlideIndex = findNextUsableSlide(currentSlideIndex);
                if (nextSlideIndex !== -1 && nextSlideIndex !== currentSlideIndex) {
                    requestSlide(nextSlideIndex);
                }
            }, slideDuration);
        }

        function startSlideshow(loadedSlides) {
            slides = loadedSlides;
            slideStates = slides.map(() => 'idle');

            slides.forEach((slide, slideIndex) => {
                const slideElement = createElement('div', 'gift-slide');
                slideElement.appendChild(createElement('div', 'gift-slide-blur'));
                slideElement.appendChild(createElement('div', 'gift-slide-fit'));
                background.slideshow.appendChild(slideElement);
                slideElements.push(slideElement);

                const dotButton = createElement('button');
                dotButton.type = 'button';
                dotButton.setAttribute('aria-label', `Show photo of ${slide.caption}`);
                listen(dotButton, 'click', () => {
                    requestSlide(slideIndex);
                    restartSlideTimer();
                });
                dotsElement.appendChild(dotButton);
                dotButtons.push(dotButton);

                const creditItem = buildCreditItem(slide);
                creditsList.appendChild(creditItem);
                creditItems.push(creditItem);
            });

            requestSlide(0);
            restartSlideTimer();
        }

        /* ----- go ----- */

        container.classList.add('gift');
        [
            background.backdrop, background.slideshow, background.wash, background.grain,
            topBar, stageElement, bottomBar, creditsPanel.element, guessesPanel.element
        ].forEach((pieceElement) => container.appendChild(pieceElement));

        updateCountdown();
        const countdownTimer = setInterval(updateCountdown, 1000);

        loadCredits().then((loadedSlides) => {
            if (!isDestroyed && loadedSlides.length > 0) {
                startSlideshow(loadedSlides);
            }
        });

        // Restarts the staggered rise, for a host that mounts early and fades the container in later.
        function playEntrance() {
            if (isDestroyed) {
                return;
            }
            container.classList.add('gift-entrance-reset');
            void container.offsetWidth;
            container.classList.remove('gift-entrance-reset');
        }

        function destroy() {
            if (isDestroyed) {
                return;
            }
            isDestroyed = true;
            clearInterval(countdownTimer);
            clearInterval(slideTimer);
            slideTimer = null;
            probeImages.forEach((probeImage) => {
                if (probeImage) {
                    probeImage.onload = null;
                    probeImage.onerror = null;
                }
            });
            cleanupTasks.forEach((cleanupTask) => cleanupTask());
            cleanupTasks.length = 0;
            openPanel = null;
            slideElements = [];
            dotButtons = [];
            creditItems = [];
            probeImages = [];
            while (container.firstChild) {
                container.removeChild(container.firstChild);
            }
            container.classList.remove('gift', 'gift-has-slides', 'gift-entrance-reset');
            container.style.removeProperty('--gift-panel-bottom');
            mountedGifts.delete(container);
        }

        const giftHandle = { destroy: destroy, playEntrance: playEntrance };
        mountedGifts.set(container, giftHandle);
        return giftHandle;
    }

    window.Gift = { mount: mount, preload: preload };
})();
