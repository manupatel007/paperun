const dialogue = (() => {
  const bubble = document.getElementById('quip');
  const moodIcons = {happy: '😊', sad: '😔', amazed: '🤩'};
  let bubbleWidth = 0;
  let bubbleHeight = 0;

  function respond(paper, index, muted) {
    const {resident} = route.stops[index];
    const mood = !paper?.hit ? 'sad' : paper.perfect ? 'amazed' : 'happy';
    bubble.textContent = moodIcons[mood];
    bubble.setAttribute('aria-label', `${resident} is ${mood}`);
    bubble.hidden = false;
    measure();
    return muted ? 0 : sound.say(resident, mood);
  }

  function setupPreview() {
    const container = document.getElementById('voice-buttons');
    const residents = new Set(route.stops.map(stop => stop.resident));
    for (const resident of residents) {
      const name = document.createElement('strong');
      name.textContent = resident;
      container.appendChild(name);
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
        container.appendChild(button);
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
  return { respond, hide, measure, position, preview };
})();
