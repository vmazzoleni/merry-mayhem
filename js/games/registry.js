// To add a minigame later: create js/games/my-game.js with the same shape
// as quick-question.js and register it here.
import quickQuestion from "./quick-question.js";

const games = {
  [quickQuestion.id]: quickQuestion
};

export default games;
