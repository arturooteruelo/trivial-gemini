const modules = import.meta.glob('../questions/*.json', { eager: true });

// Parse available modules to build a map of color -> available levels
// modules will look like: {'../questions/cat_blue_2.json': {default: [...]}, ...}

const questionsData = {};

Object.keys(modules).forEach(path => {
  const match = path.match(/cat_([a-z]+)_(\d+)\.json/);
  if (match) {
    const color = match[1];
    const level = parseInt(match[2], 10);
    if (!questionsData[color]) {
      questionsData[color] = {};
    }
    questionsData[color][level] = modules[path].default || modules[path];
  }
});

// Helper to extract numeric level from difficulty string
const parseDifficulty = (difficulty) => {
  if (difficulty === 'adult') return 99;
  if (difficulty && difficulty.startsWith('kid-')) {
    return parseInt(difficulty.split('-')[1], 10);
  }
  return 99; // default to adult if unknown
};

export const getRandomQuestion = (color, difficulty) => {
  const targetLevel = parseDifficulty(difficulty);
  const colorData = questionsData[color];

  if (!colorData) {
    return { 
      pregunta: `No questions found for ${color}`, 
      respuesta: 'Missing Data' 
    };
  }

  // Get available levels for this color, sorted descending
  const availableLevels = Object.keys(colorData).map(Number).sort((a, b) => b - a);
  
  if (availableLevels.length === 0) {
    return { 
      pregunta: `No questions found for ${color}`, 
      respuesta: 'Missing Data' 
    };
  }

  // Find the closest level <= targetLevel
  let chosenLevel = null;
  for (const level of availableLevels) {
    if (level <= targetLevel) {
      chosenLevel = level;
      break;
    }
  }

  // If all available levels are > targetLevel (e.g. they only have level 4 and we asked for 2),
  // pick the lowest available level as fallback.
  if (chosenLevel === null) {
    chosenLevel = availableLevels[availableLevels.length - 1]; // the smallest one
  }

  const questionList = colorData[chosenLevel];
  if (!questionList || questionList.length === 0) {
    return { 
      pregunta: `Empty question list for ${color} level ${chosenLevel}`, 
      respuesta: 'Missing Data' 
    };
  }

  const randomIndex = Math.floor(Math.random() * questionList.length);
  return {
    ...questionList[randomIndex],
    _loadedLevel: chosenLevel // for debugging/UI to know what was loaded
  };
};
