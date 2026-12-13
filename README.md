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

## BruteForce: your fastest way to the next Megaflesh

Once a save is loaded, the **Best run** section under the panel has a
**BruteForce** button. It finds the quickest way from where your save stands
now to the next Megaflesh. A save taken just after a Megaflesh counts as a
fresh run, and a save partway through a run is played on from where it is.

It plays hundreds of whole runs in the background. Each run makes every
decision a player would: pats, buys, gifts, dice, smoker, charisma and the
final reset. Time between your visits is caught up the way the game catches up
time while you are away.

- **Check in every** is how often you play, in minutes. Type any number from
  10 to 1,440 (a day), or pick 15, 30, 60 or 120. Set it to match your habits.
  Fewer visits play worse, because you smoke less, buy later and miss hourly
  refills. More visits make BruteForce slower, because every visit is played.
- **Search size** sets how many runs it plays, from Quick (about 120) to
  Thorough (about 1,000). Luck from double levels, dice and smokes can move a
  single run by days. So every plan is played with the same luck, and a plan
  only wins when the difference is clearly bigger than luck.
- What it searches is your **charisma plan**: how far to take Hustle, Mindful
  and Rizz, and in which order. Everything else follows the best rules found so
  far.
- The result is the expected time to the next Megaflesh, your **charisma
  goals**, what the run looks like at the Megaflesh (pats, gifts, smokes, dice,
  meat per second), and the **next steps**: every action in order, visit by
  visit.

The progress line shows how many runs are done and roughly how long is left.
**Stop** ends the search early.

## The soft cap at Megaflesh 22 ( Dec 2026 )

Each Megaflesh costs 125 times the one before, and late in a run your meat
stops growing fast enough to keep up. These are typical times for a full run
from a fresh reset:

| Next Megaflesh | Typical run |
| --- | --- |
| 17 | about 4 days |
| 18 | about 5 days |
| 19 | about 10 days |
| 20 | about 16 days |
| 21 | about 6 weeks |
| 22 | about a year |
| 23 | not reachable: no run finished within 3,000 days |

Megaflesh 22 is where the wall is. A few things change from 21 up:


- **BruteForce is slow there.** Every visit of a run is played, and a run that
  lasts a year has a lot of visits. One run at Megaflesh 22 takes 20 to 40
  seconds, so a Normal search can take around 15 minutes. Use **Quick** and
  hourly check-ins.
- **Runs are capped at 2,000 days.** A plan that cannot finish by then counts
  as unfinished, and a plan that is clearly losing is stopped early. That is
  why Megaflesh 23 shows no result.
