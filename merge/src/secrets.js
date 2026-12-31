// Secrets: two things that belong together. Put them side by side and something happens. a and b are [kind, level]; b may name several.
const S = (id, name, a, b, hint, story, fx) => ({ id, name, a, b: Array.isArray(b[0]) ? b : [b], hint, story, fx });
export const SECRETS = {
  valley: [
    S('camp', 'Campfire evening', ['home', 2], ['home', 1], 'Sleeping outdoors gets cold without firewood.', 'The logs crackle and somebody tells a story.', 'fire'),
    S('hen', 'Mother and child', ['life', 3], [['life', 2], ['life', 1]], 'A little one is looking for its mother.', 'There you are! Under the wing, quick.', 'hearts'),
    S('lunch', 'Sweet lunch', ['life', 4], ['green', 2], 'Somebody woolly has seen the flowers.', 'Just one tulip. All right, two.', 'petals'),
    S('milk', 'Fresh milk', ['life', 5], ['home', 3], 'A hut without a cow is only half a farm.', 'Breakfast arrives at the door by itself.', 'hearts'),
    S('bread', 'Warm bread', ['home', 5], ['home', 4], 'Where the sails turn, the neighbours have flour.', 'The whole lane smells of warm bread.', 'fire'),
    S('pie', 'Apple pie', ['green', 5], ['home', 4], 'Red fruit, and a kitchen next door.', 'It cools on the window sill. Not for long.', 'petals'),
    S('bride', 'Wedding day', ['home', 6], ['green', 2], 'The bells would ring if somebody brought flowers.', 'Everybody is here and granny is crying.', 'notes'),
    S('tale', 'Once upon a time', ['life', 6], ['green', 6], 'Something with a horn likes to be seen from high up.', 'The children in the tree house will never forget it.', 'stars'),
  ],
  north: [
    S('red', 'Red berries', ['life', 1], ['green', 2], 'A small red bird knows a bush with red berries.', 'One berry for now, one for later.', 'petals'),
    S('ball', 'Snowball fight', ['life', 4], ['home', 1], 'He has twigs for arms. What could he throw?', 'He started it.', 'snow'),
    S('home', 'A house of ice', ['life', 3], ['home', 2], 'Somebody in a scarf is looking for a cold bedroom.', 'Lovely and cold in here, he says.', 'hearts'),
    S('snack', 'Breakfast in the snow', ['life', 2], ['green', 1], 'Long ears, and the first flowers of the year.', 'They were very good flowers.', 'petals'),
    S('sweet', 'Sweet tooth', ['green', 3], ['home', 4], 'The toy maker is always hungry for something striped.', 'That is why the toys are a little sticky.', 'stars'),
    S('skate', 'First time on skates', ['life', 3], ['home', 5], 'A bird that cannot fly would love to glide.', 'He falls, he gets up, he bows.', 'notes'),
    S('nap', 'Who slept in my bed?', ['life', 5], ['home', 3], 'Big, white and tired. Leave the cabin door open.', 'The bed is broken, but the bear is happy.', 'hearts'),
    S('eve', 'The night before', ['life', 6], ['home', 7], 'The one with the red nose belongs to a red house.', 'Bells on, sacks on, and up they go.', 'stars'),
  ],
  nile: [
    S('song', 'The lily pad song', ['life', 2], ['green', 1], 'He sings best when he sits on a flower.', 'The whole pond hums along.', 'notes'),
    S('mouse', 'No more mice', ['life', 3], ['home', 3], 'Every house on the Nile wants one of these.', 'She lives here now. Nobody was asked.', 'hearts'),
    S('beach', 'A day off', ['home', 2], ['green', 4], 'Shade, sand and a small tree. What more is there?', 'The pyramid can wait until tomorrow.', 'petals'),
    S('letter', 'The first letter', ['life', 4], ['green', 2], 'A clever bird, and the plant that paper is made of.', 'He writes: more fish, please.', 'notes'),
    S('market', 'Market day', ['home', 4], ['green', 3], 'The stalls are open, but something round is missing.', 'Two melons for the price of three!', 'petals'),
    S('guard', 'Keeper of the temple', ['life', 3], ['home', 6], 'The priests bow to somebody with whiskers.', 'She has been a goddess since lunch.', 'stars'),
    S('teeth', 'The brave dentist', ['life', 5], ['life', 4], 'So many teeth, and a bird with a long beak.', 'Open wide. Wider. Please do not close.', 'hearts'),
    S('drink', 'A very long drink', ['life', 6], ['green', 6], 'After the desert, somebody could empty a lake.', 'He stops, breathes, and starts again.', 'splash'),
  ],
  mars: [
    S('power', 'Full battery', ['life', 3], ['home', 2], 'It flies slowly. When did it last sit in the sun?', 'A hundred out of a hundred. Bzzz!', 'stars'),
    S('hoard', 'Treasure hunter', ['life', 2], ['green', 3], 'Two claws, and everything that glitters.', 'Mine, says the crab. Mine, mine, mine.', 'stars'),
    S('salad', 'Space salad', ['home', 5], ['green', 2], 'The cook in the glass house wants something new.', 'It glows a little. It tastes of raspberries.', 'petals'),
    S('nest', 'A warm nest', ['life', 1], ['green', 4], 'Whatever is in there needs a roof over its head.', 'Something inside has started to hum.', 'hearts'),
    S('garage', 'New tyres', ['life', 4], ['home', 3], 'Six dusty wheels and a hatch with tools.', 'It drives twice round the pod for joy.', 'fire'),
    S('hello', 'Hello, who is there?', ['life', 6], ['home', 6], 'Somebody up there has been waiting for a call.', 'They only wanted to know the way.', 'notes'),
    S('first', 'The first flower', ['life', 5], ['green', 1], 'A robot has never been given anything green.', 'It has watered it eleven times today.', 'hearts'),
    S('ticket', 'Ticket to the stars', ['life', 5], ['home', 7], 'The little robot has packed its suitcase.', 'A window seat, please.', 'stars'),
  ],
};
export const REWARD = 30; // coins for finding one
