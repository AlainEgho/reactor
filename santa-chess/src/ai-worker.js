import { Game, Search, choose } from './engine.js';
const search = new Search();
onmessage = ({ data }) => {
  const game = new Game(data.moves);
  const move = data.hint ? search.best(game, { ms: 900 }).move : choose(search, game, data.level);
  postMessage({ id: data.id, move });
};
