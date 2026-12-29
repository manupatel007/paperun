const trips = (() => {
  const catalogue = {
    morning: {
      id: 'morning',
      title: 'Morning Route',
      menuLabel: 'Start Route',
      speed: [3.45, .135],
      green: 1.28,
      night: false,
      ghosts: false,
      points: 1,
      shareTag: 'Paper run Daily'
    },
    express: {
      id: 'express',
      title: 'Express delivery',
      menuLabel: 'Express trip',
      shortLabel: 'Express',
      blurb: 'Faster bike · tighter green window · +20% score',
      speed: [4.02, .172],
      green: 1.02,
      night: false,
      ghosts: false,
      points: 1.2,
      shareTag: 'Paper run Express',
      needsRuns: 1
    },
    night: {
      id: 'night',
      title: 'Early morning',
      menuLabel: 'Early morning',
      shortLabel: 'Early morning',
      blurb: 'Pre-dawn lights · diyas · ghosts · +35% score',
      speed: [3.58, .152],
      green: 1.16,
      night: true,
      ghosts: true,
      points: 1.35,
      shareTag: 'Paper run Early morning',
      needsRuns: 1
    }
  };

  function get(id) {
    return catalogue[id] ?? catalogue.morning;
  }

  function unlocked(id, completedRuns) {
    const need = catalogue[id]?.needsRuns;
    return !need || completedRuns >= need;
  }

  return { get, unlocked, catalogue, defaultId: 'morning' };
})();