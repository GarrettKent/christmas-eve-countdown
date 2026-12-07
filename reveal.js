'use strict';

/* The announcement that plays right after the box opens. This file is only fetched
   once the countdown is over. When it finishes, main.js swaps in the game countdown. */

(function () {
    const cityPhoto = 'images/skyline.jpg';
    const arenaPhoto = 'images/msg-court.jpg';

    const warriorsColors = ['#ffc72c', '#1d428a', '#ffe08a', '#ffffff'];
    const knicksColors = ['#f58426', '#006bb4', '#ffb46b', '#ffffff'];
    const everyColor = [...warriorsColors, ...knicksColors];

    // The arena organ "Charge!" call: each note is doubled an octave down and an octave up.
    const chargeFanfare = [
        [392, 0, 0.15], [523.25, 0.16, 0.15], [659.25, 0.32, 0.15],
        [783.99, 0.48, 0.32], [659.25, 0.84, 0.14], [783.99, 1.0, 0.95]
    ].flatMap(([frequency, delay, duration]) => [
        { frequency, delay, duration, type: 'square', volume: 0.09, attack: 0.012 },
        { frequency: frequency / 2, delay, duration, type: 'sawtooth', volume: 0.07, attack: 0.012 },
        { frequency: frequency * 2, delay, duration, type: 'triangle', volume: 0.05, attack: 0.012 }
    ]);

    function wait(milliseconds) {
        return new Promise((resolve) => setTimeout(resolve, milliseconds));
    }

    function makeElement(tagName, className, text) {
        const element = document.createElement(tagName);
        if (className) {
            element.className = className;
        }
        if (text !== undefined) {
            element.textContent = text;
        }
        return element;
    }

    // Each letter gets its own span so they can land one after another.
    function makeLetters(className, text) {
        const wordElement = makeElement('span', className);
        wordElement.setAttribute('aria-label', text);
        Array.from(text).forEach((letter, letterIndex) => {
            const letterElement = makeElement('span', 'reveal-letter', letter === ' ' ? ' ' : letter);
            letterElement.setAttribute('aria-hidden', 'true');
            letterElement.style.setProperty('--letter', letterIndex);
            wordElement.appendChild(letterElement);
        });
        return wordElement;
    }

    function loadPhoto(photoFile) {
        return new Promise((resolve) => {
            const probe = new Image();
            probe.addEventListener('load', () => resolve(photoFile));
            probe.addEventListener('error', () => resolve(null));
            probe.src = photoFile;
        });
    }

    function buildTicket(recipient) {
        const ticket = makeElement('div', 'reveal-ticket');

        const ticketMain = makeElement('div', 'reveal-ticket-main');
        const ticketTop = makeElement('div', 'reveal-ticket-top');
        ticketTop.appendChild(makeElement('span', '', 'NBA Regular Season'));
        ticketTop.appendChild(makeElement('span', '', `Merry Christmas, ${recipient}`));
        ticketMain.appendChild(ticketTop);

        const ticketTeams = makeElement('div', 'reveal-ticket-teams');
        ticketTeams.appendChild(makeElement('span', 'reveal-ticket-away', 'Warriors'));
        ticketTeams.appendChild(makeElement('span', 'reveal-ticket-at', 'at'));
        ticketTeams.appendChild(makeElement('span', 'reveal-ticket-home', 'Knicks'));
        ticketMain.appendChild(ticketTeams);

        ticketMain.appendChild(makeElement('div', 'reveal-ticket-venue', 'Madison Square Garden · New York, NY'));
        ticketMain.appendChild(makeElement('div', 'reveal-ticket-date', 'Sat · Feb 13, 2027 · 8:30 PM ET'));

        const ticketSeats = makeElement('div', 'reveal-ticket-seats');
        [['Sec', 'Best'], ['Row', recipient], ['Seat', 'Ever']].forEach(([seatLabel, seatValue]) => {
            const seatField = makeElement('div', 'reveal-ticket-seat');
            seatField.appendChild(makeElement('span', 'reveal-ticket-seat-label', seatLabel));
            seatField.appendChild(makeElement('span', 'reveal-ticket-seat-value', seatValue));
            ticketSeats.appendChild(seatField);
        });
        ticketMain.appendChild(ticketSeats);

        const ticketStub = makeElement('div', 'reveal-ticket-stub');
        ticketStub.appendChild(makeElement('div', 'reveal-ticket-barcode'));
        ticketStub.appendChild(makeElement('div', 'reveal-ticket-admit', `Admit ${recipient}`));

        ticket.appendChild(ticketMain);
        ticket.appendChild(ticketStub);
        ticket.appendChild(makeElement('div', 'reveal-ticket-shine'));
        return ticket;
    }

    function play({ stage, recipient, confetti, sound, reducedMotion }) {
        return new Promise((resolve) => {
            let isFinished = false;

            const rootElement = makeElement('div', 'reveal');
            const backdrop = makeElement('div', 'reveal-backdrop');
            const cityLayer = makeElement('div', 'reveal-photo');
            const arenaLayer = makeElement('div', 'reveal-photo');
            const wash = makeElement('div', 'reveal-wash');
            const leftBeam = makeElement('div', 'reveal-beam reveal-beam-left');
            const rightBeam = makeElement('div', 'reveal-beam reveal-beam-right');
            const cardHolder = makeElement('div', 'reveal-cards');
            const announcer = makeElement('p', 'reveal-announcer');
            const skipButton = makeElement('button', 'reveal-skip', 'Skip');

            announcer.setAttribute('role', 'status');
            announcer.setAttribute('aria-live', 'polite');
            skipButton.type = 'button';

            backdrop.appendChild(cityLayer);
            backdrop.appendChild(arenaLayer);
            backdrop.appendChild(wash);
            backdrop.appendChild(leftBeam);
            backdrop.appendChild(rightBeam);
            rootElement.appendChild(backdrop);
            rootElement.appendChild(cardHolder);
            rootElement.appendChild(announcer);
            rootElement.appendChild(skipButton);
            stage.replaceChildren(rootElement);

            loadPhoto(cityPhoto).then((photoFile) => {
                if (photoFile) {
                    cityLayer.style.backgroundImage = `url("${photoFile}")`;
                }
            });
            loadPhoto(arenaPhoto).then((photoFile) => {
                if (photoFile) {
                    arenaLayer.style.backgroundImage = `url("${photoFile}")`;
                }
            });

            function finish() {
                if (!isFinished) {
                    isFinished = true;
                    resolve();
                }
            }

            function shakeScreen() {
                if (reducedMotion) {
                    return;
                }
                rootElement.classList.remove('is-shaking');
                void rootElement.offsetWidth;
                rootElement.classList.add('is-shaking');
            }

            let currentCard = null;

            // Shows one card, holds it, and resolves when it is time for the next.
            async function showCard({ name, spokenText, build, holdFor, cues = [] }) {
                if (isFinished) {
                    return;
                }
                if (currentCard) {
                    const leavingCard = currentCard;
                    leavingCard.classList.add('is-out');
                    setTimeout(() => leavingCard.remove(), 700);
                    await wait(reducedMotion ? 200 : 450);
                }
                if (isFinished) {
                    return;
                }
                const card = makeElement('div', `reveal-card reveal-card-${name}`);
                build(card);
                cardHolder.appendChild(card);
                currentCard = card;
                announcer.textContent = spokenText;
                void card.offsetWidth;
                card.classList.add('is-in');
                rootElement.dataset.card = name;

                cues.forEach(([cueDelay, cueAction]) => {
                    setTimeout(() => {
                        if (!isFinished && currentCard === card) {
                            cueAction();
                        }
                    }, cueDelay);
                });

                await wait(holdFor);
            }

            async function runSequence() {
                await showCard({
                    name: 'greeting',
                    spokenText: `Merry Christmas, ${recipient}.`,
                    holdFor: 3000,
                    build(card) {
                        card.appendChild(makeElement('p', 'reveal-script', `Merry Christmas, ${recipient}.`));
                    },
                    cues: [[150, () => sound.chime()]]
                });

                await showCard({
                    name: 'pack',
                    spokenText: 'Pack a bag. You\'re going to',
                    holdFor: 3100,
                    build(card) {
                        card.appendChild(makeElement('p', 'reveal-big', 'Pack a bag.'));
                        card.appendChild(makeElement('p', 'reveal-script reveal-script-small reveal-late', 'you\'re going to…'));
                    },
                    cues: [[100, () => sound.thud()]]
                });

                await showCard({
                    name: 'city',
                    spokenText: 'New York City.',
                    holdFor: 3900,
                    build(card) {
                        const cityName = makeElement('h2', 'reveal-city');
                        cityName.appendChild(makeLetters('reveal-city-line', 'NEW YORK'));
                        cityName.appendChild(makeLetters('reveal-city-line reveal-city-second', 'CITY'));
                        card.appendChild(cityName);
                    },
                    cues: [
                        [0, () => cityLayer.classList.add('is-shown')],
                        [200, () => sound.thud()],
                        [900, () => {
                            sound.sparkle();
                            confetti.burst({ x: 0, y: 0.75, count: 110, colors: knicksColors, angle: -55, spread: 60, power: 24 });
                            confetti.burst({ x: 1, y: 0.75, count: 110, colors: knicksColors, angle: -125, spread: 60, power: 24 });
                        }]
                    ]
                });

                await showCard({
                    name: 'matchup',
                    spokenText: 'To watch the Golden State Warriors take on the New York Knicks at Madison Square Garden.',
                    holdFor: 4700,
                    build(card) {
                        card.appendChild(makeElement('p', 'reveal-script reveal-script-small', 'to see the'));
                        const matchup = makeElement('h2', 'reveal-matchup');
                        matchup.appendChild(makeElement('span', 'reveal-team reveal-team-away', 'Warriors'));
                        matchup.appendChild(makeElement('span', 'reveal-versus', 'vs'));
                        matchup.appendChild(makeElement('span', 'reveal-team reveal-team-home', 'Knicks'));
                        card.appendChild(matchup);
                        card.appendChild(makeElement('p', 'reveal-small reveal-late', 'at Madison Square Garden'));
                    },
                    cues: [
                        [0, () => {
                            cityLayer.classList.remove('is-shown');
                            arenaLayer.classList.add('is-shown');
                        }],
                        [reducedMotion ? 100 : 620, () => {
                            sound.thud();
                            shakeScreen();
                            confetti.burst({ x: 0.3, y: 0.55, count: 130, colors: warriorsColors, angle: -110, spread: 100, power: 20 });
                            confetti.burst({ x: 0.7, y: 0.55, count: 130, colors: knicksColors, angle: -70, spread: 100, power: 20 });
                        }],
                        [1000, () => sound.tones(chargeFanfare)]
                    ]
                });

                await showCard({
                    name: 'ticket',
                    spokenText: 'Saturday, February 13, 2027, 8:30 PM Eastern. The countdown to tipoff starts now.',
                    holdFor: 5600,
                    build(card) {
                        card.appendChild(buildTicket(recipient));
                        card.appendChild(makeElement('p', 'reveal-script reveal-script-small reveal-late', 'new countdown starts now'));
                    },
                    cues: [
                        [300, () => sound.sparkle()],
                        [700, () => confetti.shower({ count: 200, colors: everyColor, duration: 2600 })]
                    ]
                });
            }

            skipButton.addEventListener('click', finish);
            runSequence().then(finish);
        });
    }

    window.Reveal = { play };
}());
