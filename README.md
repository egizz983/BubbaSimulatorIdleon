# Bubba Simulator

Plan a Megaflesh reset for Bubba in Legends of Idleon. The simulator works on a
copy of your save, so nothing you do here touches your game.

## Use it online

Open **https://egizz983.github.io/BubbaSimulatorIdleon/** - nothing to install.

## Or run it on your PC

1. Install [Node.js](https://nodejs.org).
2. Download this repository (**Code → Download ZIP**) and unzip it, or clone it.
3. In that folder run:

   ```
   npm start
   ```

4. Open http://localhost:5179. To use another port: `PORT=8080 npm start`.

Opening `index.html` straight from your files will not work: browsers only run
the page when it is served, which is what `npm start` does.

## Using it

1. Paste your save data into the box and press **Load**. It stays in your
   browser and is never sent anywhere.
2. Pick your **Companion 51**: don't have, have (3x) or have+ (5x). The save
   does not include it.
3. Play the panel as you would in game: pat Bubba, click an upgrade to select
   it and again to buy it, or hold the button down to buy faster.

The buttons beside **Load**:

- **Skip minutes** lets that many minutes pass, the way the game catches up
  time while you are away.
- **Hourly reset** runs the hourly reset now: pats refill and Dice Roll goes
  back to level 1.
- **Restore save** undoes everything and goes back to the save as loaded.
- **Forget save** removes the save from your browser.

The cards under the panel show the numbers behind it: meat per second, pats
left, charisma, dice, smoker odds, coins, Megaflesh and the bonuses that come
from outside Bubba.
