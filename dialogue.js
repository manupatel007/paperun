const dialogue = (() => {
  const lines = {
    slide: [
      ['No need to open the gate!', 'गेट खोलना ही नहीं पड़ा!'],
      ['Arre, what a yorker!', 'अरे वाह, क्या यॉर्कर है!'],
      ['Right under my nose!', 'सीधे मेरी नाक के नीचे!']
    ],
    hook: [
      ['The handle caught it!', 'हैंडल ने कैच पकड़ लिया!'],
      ['Chai is on me!', 'आज चाय मेरी तरफ़ से!'],
      ['Even my gate can catch!', 'मेरा गेट भी कैच पकड़ता है!']
    ],
    bank: [
      ['One bounce, out!', 'एक टप्पा, आउट!'],
      ['Knock, knock! Who’s there?', 'कौन है? अच्छा, अख़बार!']
    ],
    skip: [
      ['Straight to the sofa!', 'सीधे सोफ़े पर!'],
      ['Next time, bring chai!', 'अगली बार चाय भी लाना!']
    ],
    rail: [
      ['Off the rail! Six!', 'रेलिंग से छक्का!'],
      ['What a spin, boss!', 'क्या स्पिन है, बॉस!']
    ],
    loft: [
      ['Air mail, wah!', 'वाह, हवाई डाक!'],
      ['What a sixer!', 'क्या छक्का मारा!'],
      ['Higher than my rent!', 'मेरे किराए से भी ऊँचा!']
    ],
    early: [['Too early, boss!', 'थोड़ा जल्दी फेंक दिया!'], ['Wait for my gate!', 'पहले मेरा गेट तो आने दो!']],
    late: [['That was my house!', 'अरे, मेरा घर पीछे था!'], ['Reverse gear, please!', 'रिवर्स गियर लगाओ!']],
    miss: [['My neighbour says thanks!', 'पड़ोसी ने शुक्रिया बोला है!'], ['The plants can’t read!', 'पौधे नहीं पढ़ते, भैया!'], ['Aim here, champion!', 'इधर निशाना लगाओ, चैंपियन!']],
    skipped: [['Arre, my paper!', 'अरे, मेरा अख़बार!'], ['On holiday today?', 'आज छुट्टी है क्या?']]
  };
  const bubble = document.getElementById('quip');
  const moodIcons = {happy: '😊', sad: '😔', amazed: '🤩'};
  const speech = window.speechSynthesis;
  const previous = new Map();
  let current;
  let voices = [];
  let bubbleWidth = 0;
  let bubbleHeight = 0;

  function loadVoices() {
    voices = speech.getVoices().filter(voice => voice.localService && /^(hi|en)(-|_)/i.test(voice.lang));
  }
  if (speech && window.SpeechSynthesisUtterance) {
    loadVoices();
    speech.addEventListener('voiceschanged', loadVoices);
  }

  function silence() {
    if (current) speech.cancel();
    current = null;
  }

  function speak(line, resident) {
    if (!voices.length) return;
    const language = voices.find(voice => /^hi/i.test(voice.lang))?.lang
      ?? voices.find(voice => /^en[-_]IN/i.test(voice.lang))?.lang ?? voices[0].lang;
    const local = voices.filter(voice => voice.lang === language);
    const male = resident === 'Raman';
    const preference = male ? /ravi|david|mark|prabhat|rishi/i : /heera|zira|neerja|veena/i;
    const lineVoice = local.find(voice => preference.test(voice.name)) ?? local[0];
    const utterance = new SpeechSynthesisUtterance(line[/^hi/i.test(language) ? 1 : 0]);
    utterance.voice = lineVoice;
    utterance.lang = language;
    utterance.pitch = male ? .9 : 1;
    utterance.rate = 1.12;
    utterance.volume = .8;
    utterance.onend = utterance.onerror = () => { if (current === utterance) current = null; };
    current = utterance;
    speech.speak(utterance);
  }

  function respond(paper, index, muted) {
    silence();
    sound.silenceVoice();
    const {resident} = route.stops[index];
    const mood = !paper?.hit ? 'sad' : paper.perfect ? 'amazed' : 'happy';
    const recorded = Boolean(reactions[resident.toLowerCase()]?.[mood]);
    bubble.classList.toggle('recorded', recorded);
    bubble.hidden = false;
    if (recorded) {
      bubble.textContent = moodIcons[mood];
      bubble.setAttribute('aria-label', `${resident} is ${mood}`);
      measure();
      return muted ? 0 : sound.say(resident, mood);
    }
    bubble.removeAttribute('aria-label');
    const key = paper?.error === 'Too early' ? 'early'
      : paper?.error === 'Too late' ? 'late' : paper?.kind ?? 'skipped';
    const options = lines[key];
    const choice = previous.has(key) ? (previous.get(key) + 1) % options.length : Math.floor(Math.random() * options.length);
    previous.set(key, choice);
    const line = options[choice];
    bubble.textContent = line[0];
    measure();
    if (!muted) speak(line, resident);
    return 0;
  }

  function setupPreview() {
    const container = document.getElementById('voice-buttons');
    const residents = new Set(route.stops.map(stop => stop.resident));
    for (const resident of residents) {
      if (!reactions[resident.toLowerCase()]) continue;
      const name = document.createElement('strong');
      name.textContent = resident;
      container.append(name);
      for (const mood of Object.keys(moodIcons)) {
        const button = document.createElement('button');
        button.textContent = mood[0].toUpperCase() + mood.slice(1);
        button.setAttribute('aria-label', `Hear ${resident}: ${mood}`);
        button.setAttribute('aria-pressed', 'false');
        button.onclick = () => {
          if (button.getAttribute('aria-pressed') === 'true') {
            sound.silenceVoice();
            return;
          }
          const clear = () => button.setAttribute('aria-pressed', 'false');
          if (sound.say(resident, mood, clear)) button.setAttribute('aria-pressed', 'true');
        };
        container.append(button);
      }
    }
  }
  setupPreview();

  function preview(muted) {
    const disabled = muted || !window.AudioContext;
    for (const button of document.querySelectorAll('#voice-buttons button')) button.disabled = disabled;
    document.getElementById('voice-tip').textContent = !window.AudioContext ? 'Audio unavailable in this browser.'
      : muted ? 'Turn on sound in the main menu to preview.' : 'Tap a mood to hear the recording.';
  }

  function measure() {
    bubbleWidth = bubble.offsetWidth;
    bubbleHeight = bubble.offsetHeight;
  }

  function position(point, width, height) {
    if (bubble.hidden) return;
    const margin = bubbleWidth / 2 + 10;
    const topLimit = (width <= 680 && height > 480 ? 99 : 65) + bubbleHeight;
    const anchored = point && point.left > 0 && point.left < width && point.top > topLimit + 22;
    const center = anchored ? Math.max(margin, Math.min(width - margin, point.left)) : width / 2;
    const bottom = anchored ? Math.min(height * .52, point.top - Math.max(23, height * .059)) : height * .285;
    bubble.classList.toggle('pointing', !!anchored);
    bubble.style.left = `${center}px`;
    bubble.style.top = `${Math.max(topLimit, bottom)}px`;
    if (anchored) bubble.style.setProperty('--tail', `${Math.min(bubbleWidth - 21, Math.max(21, point.left - center + bubbleWidth / 2))}px`);
  }

  function hide() {
    bubble.hidden = true;
  }
  return { respond, silence, hide, measure, position, preview };
})();
