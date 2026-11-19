<div align="center">

<img src="./public/favicon.svg" width="60" />

# Invictus: Tournament Maker

A football tournament simulator for the browser and Android. Create your own competitions, enter results by hand or let the app simulate them, and track stats across multiple seasons.

</div>

---

## What you can do

### Run seven tournament formats

**Knockout bracket**: teams go into a single-elimination bracket, and each round's loser is out. Ties can be one leg or two legs on aggregate, with extra time and penalty shootouts. A third-place match is optional.

**Double elimination**: a team is only out after its second defeat. Losers drop into a lower bracket that feeds back into the final.

**Group stage + Knockout**: teams play a round-robin in groups, and the top finishers go through to a knockout bracket. The draw can cross groups (1st in Group A vs 2nd in Group B), avoid rematches, or be random. The best third-placed teams can also go through, and a wildcard tab shows them.

**League**: a full round-robin with a standings table. Teams can meet once, twice or up to six times. Run up to 10 tiers with promotion and relegation between them, add promotion play-offs, or turn relegation off. Points per win, draw and loss are your choice.

**League + Knockout**: the top of the table goes on to a play-off bracket that decides the champion.

**Swiss system**: a Champions League–style league phase. Each team plays a set number of opponents drawn from seeding pots, and the top of the single table goes on to a knockout bracket.

**Custom**: build your own competition from phases (group stage, league table, Swiss round, play-off round, final knockout) and wire them together on a canvas. You choose which places move on, and later phases can take teams directly.

Every format has a **draw ceremony**, which can be random, seeded or done by hand. You can also choose venue settings: home advantage per tournament, host nations, and a neutral final.

---

### Simulate or play it out yourself

Enter scores by hand, or hit **Simulate** on a single match, a matchday or the whole tournament. Results come from each team's **power rating**, and optionally from its squad and coach. You can tune:

- **Surprise Factor**: 0 means the stronger team always wins; 100 is pure chaos.
- **Home Advantage**: a power boost for the home side.
- **Form, fatigue, morale, injuries and red cards**: turn each one on or off.

Changed your mind? **Undo Last Simulation** takes it back.

**Monte Carlo**: play the tournament out 10,000 times to see each team's odds of winning and its average stats.

### Watch it live

Hit **Live** to play a match minute by minute. You see shots, big chances, xG, offsides, substitutions, cards and injuries as they happen, and a second yellow means a red. Knockout ties level after 90 minutes go to extra time and then to a kick-by-kick penalty shootout. You can also edit a finished match's events by hand.

### Take charge as manager

Pick one team and manage its matches for the season. Set the formation and play style, pick your starting XI (or let the app pick the best fit side, leaving out injured and suspended players), and make substitutions live. Fatigue and morale carry from one match to the next.

---

### Teams, players and coaches

- **Teams** have a name, abbreviation, colour, power rating and either a flag, an uploaded crest or one made in the **crest builder**. Free-form categories (e.g. Confederation: UEFA) let you filter the list.
- **Players** have a position, power, shirt number and a drawn face or a photo. You can generate whole squads from an editable name pool, or keep players without a team as free agents.
- **Coaches** bring a formation, play style and rating to every match.
- **Compare** two teams head to head, and play **friendlies** between them.
- Each team's page shows its full match history, season-by-season stats and a chart of where it finished each season. Each player's page shows their career totals.

### Market

Load one of 70 built-in datasets (current leagues and cups, classic World Cups, Euros and Champions League seasons, and top-64 club rankings for every confederation) or one of 5 player packs. You can also browse datasets other people have shared, or publish your own.

---

### Run multiple seasons

When a tournament ends, tap **New Season** to run it again. Seasons are numbered (S1, S2, …), and promotion and relegation happen between them. Every past season is kept.

### Look back at history

- **Champions**: titles and finals per team
- **All Finals / All Seasons**: every result, season by season
- **All-Time Table**: league standings added up across seasons
- **Statistics**: total matches and goals, biggest wins, clean sheets, title streaks and top scorers
- **Teams and Players**: all-time records per team and per player

### Share it

Save a bracket as a picture and share it straight from the app. Back up all your teams, players and tournaments to a file and restore them on another device.

---

### Available in 20 languages

English, Turkish, Russian, Spanish, Portuguese, Brazilian Portuguese, Indonesian, Japanese, German, French, Italian, Arabic, Hindi, Vietnamese, Korean, Polish, Thai, Persian, Uzbek and Dutch. Arabic and Persian are shown right to left.

---

### Settings worth knowing

- **Appearance**: light or dark theme and an accent colour of your choice
- **Bracket style**: double-sided, classic left-to-right, or automatic
- **Legs**: single or double legs, set separately for groups, each knockout round and the final
- **Table rules**: head-to-head or overall goal difference as the tiebreaker
- **Auto-advance**: move on to the next stage once every match is played
- **Music**: background music, with the built-in track or your own

---

## License

Invictus: Tournament Maker is **source-available** and released under a custom **Non-Commercial License**.

You are free to:

- View and study the source code.
- Use it for personal and educational projects.
- Modify and fork the project for non-commercial purposes.
- Create derivative works for non-commercial use.

**Commercial use and monetization are not permitted without explicit written permission from the copyright holder.**

This includes, but is not limited to:

- Advertising revenue
- In-app purchases
- Paid features
- Subscriptions
- Selling the application or derivative works
- Paid services
- Sponsorships
- Other forms of direct or indirect commercial revenue

**All commercial rights to Invictus: Tournament Maker are reserved exclusively by Oraz Chollayev.**

For commercial licensing or permission, please contact the copyright holder.

See the full [LICENSE](./LICENSE.md) file for the complete terms.

---

### Available on Android

The app is packaged as a native Android app via Capacitor and is available on the Play Store. It works fully in the browser too — all data is stored locally and survives page refreshes.

<a href="https://play.google.com/store/apps/details?id=com.orazchollaev.invictustournamentmaker">
  <img alt="Get it on Google Play" src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" height="60"/>
</a>

---

## Run locally

```bash
pnpm install
pnpm dev
```

Build for production:

```bash
pnpm build
```
