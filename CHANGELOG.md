# Changelog

## [4.7.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.6.0...v4.7.0) (2026-12-30)

### 🚀 New Features

- **ui:** redesign screens with tournament and team colors ([911d207](https://github.com/orazchollaev/invictus-tournament-maker/commit/911d207cfb89420957f6da769974e5c66a29aebc))
- **ui:** add a slim custom scrollbar on desktop ([a656364](https://github.com/orazchollaev/invictus-tournament-maker/commit/a656364b3d5eeabc9b657f1b526a5587971a0090))
- **nav:** move the bottom nav into the header on desktop ([fb01bf3](https://github.com/orazchollaev/invictus-tournament-maker/commit/fb01bf34e932216247868a7956c42da2013d9928))
- **settings:** show Oraz Chollaev and the bear logo in About ([23ee5b8](https://github.com/orazchollaev/invictus-tournament-maker/commit/23ee5b8ff6b84323259f8386af86a7737f634094))

## [4.6.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.5.1...v4.6.0) (2026-12-29)

### 🚀 New Features

- **market:** show team crests on community datasets ([86cc4ec](https://github.com/orazchollaev/invictus-tournament-maker/commit/86cc4ecb7b3f2fc277f0ec2b51df576a008210a3))
- **manager:** add tactic matchups, opponent card, half-time stop and injury picks ([eb7802b](https://github.com/orazchollaev/invictus-tournament-maker/commit/eb7802ba686515a9fa955f44fb7bed9d244f5f26))
- **custom:** add undo, phase copy and unfinished save to the editor ([8a74718](https://github.com/orazchollaev/invictus-tournament-maker/commit/8a74718f280bc15cd4141d506fe8cfbdc7869a11))
- **onboarding:** replace slide cards with a single animated cup bracket ([5421d1b](https://github.com/orazchollaev/invictus-tournament-maker/commit/5421d1b8b49670bed3c11bba810e7b04137db5a1))

### 🐛 Bug Fixes

- **scripts:** refresh creator totals after market boost ([231174c](https://github.com/orazchollaev/invictus-tournament-maker/commit/231174c718349c3a0228c7c81b1c3218f9ab750e))
- **settings:** redraw a swiss fixture when only its draw type changes ([7e47a2d](https://github.com/orazchollaev/invictus-tournament-maker/commit/7e47a2d8cfede166d7f228569b27a212d72f2bf4))
- **teams:** check current tournaments before deleting a team ([1345307](https://github.com/orazchollaev/invictus-tournament-maker/commit/13453079e20b1bc40758566b927fdb10da68df9c))
- **custom:** lock drawn phases and fix swiss and double elimination bugs ([6106c66](https://github.com/orazchollaev/invictus-tournament-maker/commit/6106c66bae9c0aafbf9d33b3251b1bdeb5a2730f))

### ♻️ Refactoring

- split the tournament forms and the score window by job ([1da2d03](https://github.com/orazchollaev/invictus-tournament-maker/commit/1da2d0322103df989533eaabcc104733f9e4b638))
- **settings:** keep every setting and its default in one place ([01c91dc](https://github.com/orazchollaev/invictus-tournament-maker/commit/01c91dcb0784bfd35595fcad39e36161454b70d9))
- **tournament:** split the store and saving, end the teams and tournament cycle ([009a317](https://github.com/orazchollaev/invictus-tournament-maker/commit/009a317987c18f31f6d4d491bc2c13bc32555f8a))
- split src into app, pages, features, data and shared, move tests to the root ([7cd8b9c](https://github.com/orazchollaev/invictus-tournament-maker/commit/7cd8b9c30b619f6652feb69c5cad282695778f95))
- **tournament:** play every format through one set of actions ([c677d7e](https://github.com/orazchollaev/invictus-tournament-maker/commit/c677d7ecc2b56fe15e8e3deb55653259a83266a0))
- **domain:** move the engine and shared types into src/domain ([5788f67](https://github.com/orazchollaev/invictus-tournament-maker/commit/5788f677d1fe73e892f960380d23edbd3503956a))

### 🔧 Maintenance

- list performance changes in the changelog ([d00b486](https://github.com/orazchollaev/invictus-tournament-maker/commit/d00b486db60b787b46558c8a6f44485be23c657c))
- switch from release-it to shipeasy ([c28f6f7](https://github.com/orazchollaev/invictus-tournament-maker/commit/c28f6f74c25551019133de861d796e07ecca2412))


## [4.5.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.5.0...v4.5.1) (2026-12-24)

### 🚀 New Features

* **ads:** add an ad-free window after a rewarded ad ([d0f75fd](https://github.com/orazchollaev/invictus-tournament-maker/commit/d0f75fdcc97f0edf5b60785085febb7973db5fd3))
* **i18n:** add pro strings to all locales ([f1f45f7](https://github.com/orazchollaev/invictus-tournament-maker/commit/f1f45f7ae6013fed9aa7ed58dfc4939f72c7e95b))
* **poster:** add poster styles, background photo and signature with a live preview ([b86b3b2](https://github.com/orazchollaev/invictus-tournament-maker/commit/b86b3b2520746fbdc147b5ba0aaa4900a878159c))
* **pro:** add a 24 hour pro pass with app themes and any accent color ([e46f72f](https://github.com/orazchollaev/invictus-tournament-maker/commit/e46f72ff71262f8f264447401ee59ccabe2a5918))
* **pro:** use the dedicated pro rewarded ad unit ([fdb9faa](https://github.com/orazchollaev/invictus-tournament-maker/commit/fdb9faae1a224f2733c62fc366642986bc6d1354))

### 🐛 Bug Fixes

* **history:** stop the history page freezing on large libraries ([0e215a3](https://github.com/orazchollaev/invictus-tournament-maker/commit/0e215a3ad7b70a9005b633d41d09299c29b910b3))

### 🔧 Maintenance

* **android:** move the native project to capacitor 9 ([9de46cd](https://github.com/orazchollaev/invictus-tournament-maker/commit/9de46cd134de9dd1f4d24c3540b6cbfec7477ac5))
* bump gradle ([64e8da4](https://github.com/orazchollaev/invictus-tournament-maker/commit/64e8da47ab88fd9b20ddb978f2ec0b3c07f1e9e8))

## [4.5.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.4.0...v4.5.0) (2026-12-23)

### 🚀 New Features

* **tournament:** add manager career, season summary and saved formats ([4dd0583](https://github.com/orazchollaev/invictus-tournament-maker/commit/4dd05838f14ee414ccb3b32825d93448ada546e2))

### 🐛 Bug Fixes

* **data:** make saving, restoring and backups safer ([e5153af](https://github.com/orazchollaev/invictus-tournament-maker/commit/e5153af1d6e2b414dbc2e97897fb89f4900a59e9))
* **ui:** improve confetti, screen height, small text and accessibility ([b676764](https://github.com/orazchollaev/invictus-tournament-maker/commit/b6767645fce258991237154d3d2ae8aa09cdf1f7))

### ♻️ Refactoring

* **engine:** group engine files into topic folders ([ff6a8ce](https://github.com/orazchollaev/invictus-tournament-maker/commit/ff6a8ce13c1e1a7f84c0bc49cefa3a90889f0be1))
* **tournament:** split large files and fix reusing last season's draw ([de1166f](https://github.com/orazchollaev/invictus-tournament-maker/commit/de1166f36f26f8eaba1e67c1972b780f0e982ed8))
* **ui:** declutter the phone layout and flatten nested cards ([6acc8d6](https://github.com/orazchollaev/invictus-tournament-maker/commit/6acc8d6becc2a3be144f40367beaee50fe1bef83))

### 🔧 Maintenance

* **deps:** update dependencies ([667e370](https://github.com/orazchollaev/invictus-tournament-maker/commit/667e3703f0f5d787558f3770c2d338b02b42d737))

### 📚 Documentation

* update architecture notes and stop tracking build info ([a7020b9](https://github.com/orazchollaev/invictus-tournament-maker/commit/a7020b943b929454a30cce6f9ea0b38a9c5ff0cd))

## [4.4.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.3.0...v4.4.0) (2026-11-23)

### 🚀 New Features

- **engine:** compute season awards and a team of the tournament from played matches ([0289682](https://github.com/orazchollaev/invictus-tournament-maker/commit/0289682d8aee86ec8e308c01fd833bb2aeea5b90))
- **engine:** draw each knockout round afresh from the previous round's winners ([915e111](https://github.com/orazchollaev/invictus-tournament-maker/commit/915e111505aa3fa14be1bda0728daafa2dfc3892))
- **engine:** draw groups and first knockout rounds under category rules with backtracking ([5189e4c](https://github.com/orazchollaev/invictus-tournament-maker/commit/5189e4c655fcf6335926cdfc928ab44b151604df))
- **engine:** replay an Elo rating per team from every played match ([ce61cf1](https://github.com/orazchollaev/invictus-tournament-maker/commit/ce61cf1b24a415095398721b419c852af52bec30))
- **teams:** add a power ranking page and a dynamic power setting driven by Elo ([8ad3488](https://github.com/orazchollaev/invictus-tournament-maker/commit/8ad34886bf2a2bfd50d21e48a432ee93ab0707b8))
- **tournament:** add a draw each round knockout option with a live draw reveal ([5452378](https://github.com/orazchollaev/invictus-tournament-maker/commit/545237836d2a3a443e0099ab578bccef7a373e10))
- **tournament:** add draw rules by team category to the create and settings pages ([a916d38](https://github.com/orazchollaev/invictus-tournament-maker/commit/a916d387b79cc6bcb0fe06140011b35e9432c412))
- **tournament:** show a season awards sheet with a shareable image and an awards history tab ([9b2d40b](https://github.com/orazchollaev/invictus-tournament-maker/commit/9b2d40b1c0d0b260fa7210386d5ab04c18dffd46))
- **tournament:** show linked entrants by source and warn when a source season is unfinished ([9879129](https://github.com/orazchollaev/invictus-tournament-maker/commit/98791292c0394b41b6507e79687e2d1f186cff61))
- **ui:** close the top sheet, dialog or menu on Android back before navigating ([d6ed857](https://github.com/orazchollaev/invictus-tournament-maker/commit/d6ed857d178f1c021772855036660a046d9298ee))

### 🐛 Bug Fixes

- **bracket:** draw knockout connector lines towards the next round in right-to-left languages ([6906808](https://github.com/orazchollaev/invictus-tournament-maker/commit/69068088f457e9fa184aa93ad20e09edc4ae5ff9))
- **calendar:** date custom phases by the phase graph and drop byes and pending ties from days ([1cd98ce](https://github.com/orazchollaev/invictus-tournament-maker/commit/1cd98ce495f920f784517df70f7b6963bfea83ae))
- **create:** confirm before a template replaces an edited phase graph ([c342b57](https://github.com/orazchollaev/invictus-tournament-maker/commit/c342b573d684adc0e1f0529602bc86a97848a54e))
- **i18n:** stop letter spacing from breaking arabic and persian letters ([959c493](https://github.com/orazchollaev/invictus-tournament-maker/commit/959c4930df6ef81ca9b7bd96ed22c84f227f6c38))
- **predictions:** build pick codes from team names so they work across devices ([c0826e5](https://github.com/orazchollaev/invictus-tournament-maker/commit/c0826e587a84c81f9643e6705f6894768fdf5adb))
- **predictions:** score first rounds with byes and cap picks at the real field ([aa6a6b4](https://github.com/orazchollaev/invictus-tournament-maker/commit/aa6a6b4fa1b8dfca4ee0146386fec94ed6bff664))
- **settings:** keep winter effects off once turned off by hand ([1ef2da5](https://github.com/orazchollaev/invictus-tournament-maker/commit/1ef2da5d485dc772bdd1b4eacf839e8d0b08d96c))
- **tournament:** apply competition links in every new-season flow ([e6af9e2](https://github.com/orazchollaev/invictus-tournament-maker/commit/e6af9e2ec9bff377ed5b66c9ff22339f98dcf7c2))
- **tournament:** keep regulars who also qualify through a link out of the linked-in list ([66f6d93](https://github.com/orazchollaev/invictus-tournament-maker/commit/66f6d93d6859ae6712d6ec13957de68057261409))
- **tournament:** queue the end-of-season review prompt and ad behind the awards sheet ([fdf8429](https://github.com/orazchollaev/invictus-tournament-maker/commit/fdf842948581d9d5ebdeca426456c299d05b26ef))
- **tournament:** save every season and linked competition a rename touches ([99619a0](https://github.com/orazchollaev/invictus-tournament-maker/commit/99619a000c702643714bdcded542ae9110c37fba))
- **transfers:** scope the right-to-left arrow flip so it no longer mirrors the whole page ([12f79a2](https://github.com/orazchollaev/invictus-tournament-maker/commit/12f79a2841576ea3282af99f18517fbefd0e586e))
- **ui:** mirror layout with logical css properties in right-to-left languages ([e8ccb23](https://github.com/orazchollaev/invictus-tournament-maker/commit/e8ccb23cd88af706a53dea652b035594ad712768))
- **ui:** point back, next and skip icons the reading way in right-to-left languages ([d111fb8](https://github.com/orazchollaev/invictus-tournament-maker/commit/d111fb82a8503d6a6580787a9aefacc42cefcfc2))
- **ui:** swipe tab panes the same way the tabs read in right-to-left languages ([604fa63](https://github.com/orazchollaev/invictus-tournament-maker/commit/604fa6376bad195881e0620d903bfa4c3464f603))

### 🔧 Maintenance

- update gradle version ([8b92b02](https://github.com/orazchollaev/invictus-tournament-maker/commit/8b92b025159b6624f5d3a4a66df8c320006a3a39))

## [4.3.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.2.0...v4.3.0) (2026-11-20)

### 🚀 New Features

- **core:** ask once each winter whether to keep the snow, with a hint to the setting ([eb2a18f](https://github.com/orazchollaev/invictus-tournament-maker/commit/eb2a18fd4c9f36a7d85cd5ae0ce3dc083b7732cd))
- **core:** snowflakes and Christmas lights from 20 November to 9 January ([75ab0ee](https://github.com/orazchollaev/invictus-tournament-maker/commit/75ab0ee13990060bf33b213dde1341292548e312))
- **core:** suggest Invictus: National Manager now and then on launch ([5fd376b](https://github.com/orazchollaev/invictus-tournament-maker/commit/5fd376ba7e04e7f0244293f344f27f4070575874))
- **music:** replace the built-in track with a CC0 one ([aa22b62](https://github.com/orazchollaev/invictus-tournament-maker/commit/aa22b62d654196eee6060f1fb94ea215f0dbb6cd))
- **settings:** show Invictus: National Manager in About with a Google Play link ([232f88a](https://github.com/orazchollaev/invictus-tournament-maker/commit/232f88af43f4827f8a8f9f03bc0e858c719833ef))
- **settings:** switch to turn the winter effects off, shown only in season ([0cb99d0](https://github.com/orazchollaev/invictus-tournament-maker/commit/0cb99d04c99de179a2905ed6d862a247577ec98f))
- **tournament:** add 9:16 story export for the poster, champion card and title odds ([6044bf4](https://github.com/orazchollaev/invictus-tournament-maker/commit/6044bf4d148cb69d42464e9199dbdd36e96e00fb))
- **tournament:** add a fixture calendar with matchday dates and host venues ([1185d7b](https://github.com/orazchollaev/invictus-tournament-maker/commit/1185d7b259e3218ab29e48e73440681616c6f46a))
- **tournament:** add a predictions game with scoring and shareable pick codes ([8206b6b](https://github.com/orazchollaev/invictus-tournament-maker/commit/8206b6b0bceac526b80bacd25f3ee24cb42ba893))
- **tournament:** add an orderable tiebreaker list and an away goals rule ([36cb468](https://github.com/orazchollaev/invictus-tournament-maker/commit/36cb4683fef03493d2484238baa5b555fc976e2a))
- **tournament:** add built-in format templates to the create page ([95aa83c](https://github.com/orazchollaev/invictus-tournament-maker/commit/95aa83c5c067456b891cd9c12981e9400434dd63))
- **tournament:** add round odds, positions, top finals and from-now runs to simulation ([aed1ef7](https://github.com/orazchollaev/invictus-tournament-maker/commit/aed1ef756b068dad66a812bf3b8dc046d98241b7))
- **tournament:** link competitions so ranked places enter another's next season ([a807f01](https://github.com/orazchollaev/invictus-tournament-maker/commit/a807f01d194e6d610a645480c4aa54018f15bf89))

### 🐛 Bug Fixes

- **engine:** alternate home and away in league and group fixtures ([7caec9a](https://github.com/orazchollaev/invictus-tournament-maker/commit/7caec9aa2523a9eff7e73467868bfefac070be09))
- **engine:** balance bracket halves so wildcards never leave an empty match ([df5872b](https://github.com/orazchollaev/invictus-tournament-maker/commit/df5872b8721babe1f898dcd897f21bbb030b6fdb))
- **engine:** clear the third-place tie when any round before the final changes ([03c5695](https://github.com/orazchollaev/invictus-tournament-maker/commit/03c56956108180f19a7ff7234a516403b4b21aa7))
- **engine:** count monte carlo top four in three- and four-team brackets ([a072690](https://github.com/orazchollaev/invictus-tournament-maker/commit/a07269006cc0da6d97606f762ec786a9a80e1c45))
- **engine:** keep later knockout rounds when an edited score keeps the same winner ([606ad7b](https://github.com/orazchollaev/invictus-tournament-maker/commit/606ad7beb3603aacc0d11f35b6895a32a4e82630))
- **engine:** name groups past Z as AA, AB and so on ([8d73389](https://github.com/orazchollaev/invictus-tournament-maker/commit/8d7338925bd55162480bd262c56decb659647f4a))
- **engine:** rank best thirds and wildcards like-for-like across uneven groups ([602005b](https://github.com/orazchollaev/invictus-tournament-maker/commit/602005b994613b82164536a432fa9c63275253d2))
- **engine:** rank custom knockout third and fourth by the third-place match ([74e2db8](https://github.com/orazchollaev/invictus-tournament-maker/commit/74e2db8aae8a67caf63a2d1d66774b78638a18b2))
- **engine:** re-apply head-to-head among teams a mini-table leaves level ([2c902db](https://github.com/orazchollaev/invictus-tournament-maker/commit/2c902dbb8e0c2bd219cc3fa92a39bdfe55e7aeab))
- **engine:** stop promotion places overlapping relegation in middle divisions ([ed2248c](https://github.com/orazchollaev/invictus-tournament-maker/commit/ed2248c943c843c57ff6bfbaff19efcefc2fa053))
- **i18n:** translate promotion and relegation strings in every locale and drop unused keys ([640a2dc](https://github.com/orazchollaev/invictus-tournament-maker/commit/640a2dce9a3061530dc5fa15486b93f2e4c11532))
- **settings:** keep the market account status line under the account row ([838c047](https://github.com/orazchollaev/invictus-tournament-maker/commit/838c047954ef1365516919cf18cd10bfe3161a9c))
- **tournament:** apply power adjustments to knockout, third-place and phase draws ([77efcd6](https://github.com/orazchollaev/invictus-tournament-maker/commit/77efcd60ca1e19abd395da9f6d25925b93bfccba))
- **tournament:** drop the league champion when a result is cleared ([8fc22c6](https://github.com/orazchollaev/invictus-tournament-maker/commit/8fc22c64bc813311667fece9656713c9cb9c5f8c))
- **tournament:** keep byes and clear the third-place second leg when resetting results ([a7061eb](https://github.com/orazchollaev/invictus-tournament-maker/commit/a7061eb7a13c7d68f4cfe85a8d3a71048b0146d3))
- **tournament:** keep point adjustments in standings after resetting results ([6fc8f6b](https://github.com/orazchollaev/invictus-tournament-maker/commit/6fc8f6ba53ff87dcb5acb786ee7a605b0a1c4db1))
- **tournament:** rebuild divisions on team changes and lock the custom field ([bd0705b](https://github.com/orazchollaev/invictus-tournament-maker/commit/bd0705b9bc7574379eb08d60e54bef81aefe7e1f))
- **tournament:** redraw promotion play-offs when scoring settings re-rank a table ([efdfece](https://github.com/orazchollaev/invictus-tournament-maker/commit/efdfece21835f97f2c12da239132e9b2bc7fadc0))
- **tournament:** run monte carlo on player power and power adjustments ([ae2a343](https://github.com/orazchollaev/invictus-tournament-maker/commit/ae2a3439827db533f6501cc90987933c3ef3c3e2))
- **tournament:** wait for a two-legged third-place tie's leg 2 before finishing ([73407b6](https://github.com/orazchollaev/invictus-tournament-maker/commit/73407b60e91484739f067c52cb6641832658ea1b))

### ♻️ Refactoring

- **settings:** drop the info buttons and description texts from settings rows ([7f3dfc1](https://github.com/orazchollaev/invictus-tournament-maker/commit/7f3dfc1f9375416eb12b5f22f8a51131f65a4162))

### 🔧 Maintenance

- bump gradle version to 4.3.0 ([3a4e225](https://github.com/orazchollaev/invictus-tournament-maker/commit/3a4e2258139880d0b05deb6317ade2f884c8ee2d))
- **i18n:** drop the settings description texts no longer shown ([97b7708](https://github.com/orazchollaev/invictus-tournament-maker/commit/97b7708a8535542deed891159e00e5a1cebe6c47))

### ✅ Tests

- **tournament:** type the custom tournament in the draw test ([0386372](https://github.com/orazchollaev/invictus-tournament-maker/commit/0386372607bad03cc7b5fdbb3af7387e0f12bb7d))

## [4.2.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.1.0...v4.2.0) (2026-11-19)

### 🚀 New Features

- **engine:** plan a transfer window of position-for-position swaps ([4a69691](https://github.com/orazchollaev/invictus-tournament-maker/commit/4a6969116a8836a4360d6ba1eb14f00b907eb4a3))
- **market:** add five teamless player packs to the built-in list ([25e0f68](https://github.com/orazchollaev/invictus-tournament-maker/commit/25e0f68d3920feb54b90ce6515b4476c8713d9a8))
- **nav:** solid floating icon nav with round active indicator ([cd74ca3](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd74ca3166bc9bf6f7f22bf417ac93a2cea29692))
- **players:** allow players without a team as free agents ([03b9d3f](https://github.com/orazchollaev/invictus-tournament-maker/commit/03b9d3f21148f3510132db586ca34e86e772f56f))
- **players:** give player pack players their shirt numbers ([8c49911](https://github.com/orazchollaev/invictus-tournament-maker/commit/8c499110efe8a743cd2553fe4369b9ee7fb8da4e))
- **teams:** add friendly match entries to the team menu and detail header ([561b524](https://github.com/orazchollaev/invictus-tournament-maker/commit/561b5249c23fbf5de4b24ca4eb8d90622dfec134))
- **teams:** add friendly matches to team compare page ([ad3c857](https://github.com/orazchollaev/invictus-tournament-maker/commit/ad3c8579ce69efe7e6d479ca8dbbb23479a625cd))
- **teams:** keep friendlies until the app closes ([d9cde8c](https://github.com/orazchollaev/invictus-tournament-maker/commit/d9cde8cc9283c5525959c2ae7d0b36ede2b7d33f))
- **teams:** pick several players from the player list into a squad ([d655072](https://github.com/orazchollaev/invictus-tournament-maker/commit/d655072599ed2441ec8a0e58e473a241fdeb2222))
- **tournament:** add phases from one menu instead of a button grid ([496d0e0](https://github.com/orazchollaev/invictus-tournament-maker/commit/496d0e0010fd4985ee10e88af4efe5496a1a6704))
- **tournament:** add play-off round phase and direct entrants to custom tournaments ([c9ad773](https://github.com/orazchollaev/invictus-tournament-maker/commit/c9ad773f75bd745ac60e5163605b363d2da1b149))
- **tournament:** optional automatic transfers before each new season ([919e992](https://github.com/orazchollaev/invictus-tournament-maker/commit/919e9922b26236ab28954575adf11da5ccacef9d))
- **tournament:** share the whole tournament as one image ([2f25866](https://github.com/orazchollaev/invictus-tournament-maker/commit/2f25866b3f44bd74b3ddb46c2a7fe77b31a4e82b))
- **tournament:** undo the last simulation from the tournament menu ([7fc7dab](https://github.com/orazchollaev/invictus-tournament-maker/commit/7fc7dab557c6f5924ba90ec730cd9f7a65e648a6))

### 🐛 Bug Fixes

- **build:** pin the vite root to an upper-case drive letter on windows ([2ad274a](https://github.com/orazchollaev/invictus-tournament-maker/commit/2ad274ac1e7782bab760ff41560118f480dbcbd5))
- **history:** translate the runner-up column header ([809e01e](https://github.com/orazchollaev/invictus-tournament-maker/commit/809e01eb868b1a6a21c8e323bc80c008cd8e8892))
- **i18n:** translate numbered winners and losers round names ([0e0d7a4](https://github.com/orazchollaev/invictus-tournament-maker/commit/0e0d7a4e1761bf0bf634605c67de67f907e7863d))
- **players:** fall back to a free name once random draws keep hitting taken ones ([d4792aa](https://github.com/orazchollaev/invictus-tournament-maker/commit/d4792aa0751c0a8713d30c64a839d76ae7b1f91f))
- **settings:** confirm before restoring a backup ([a446100](https://github.com/orazchollaev/invictus-tournament-maker/commit/a446100d3dd435ef338c23c47b3528503f6ad20f))
- **simulation:** share Monte Carlo exports through the native share sheet ([eda31ba](https://github.com/orazchollaev/invictus-tournament-maker/commit/eda31baaba4e5320286529e389bcc299ecd50571))
- **tournament:** let the create page name input fill its row ([143d6b6](https://github.com/orazchollaev/invictus-tournament-maker/commit/143d6b692909941b92f92898e759a5abd2c4b503))
- **tournament:** save unsaved tournaments when the app goes to the background ([b10f96e](https://github.com/orazchollaev/invictus-tournament-maker/commit/b10f96e93279fed29348bc3cada78de64b77c9c5))
- **tournament:** stop config sheet cards from being squeezed and clipped ([4228092](https://github.com/orazchollaev/invictus-tournament-maker/commit/4228092c6eeddd9e2829358e36050c550fe883f1))
- **tournament:** wrap phase bracket so its layout class applies ([792ab6d](https://github.com/orazchollaev/invictus-tournament-maker/commit/792ab6d4e3932a60c2068b01d3e06f960602935f))

### 🔧 Maintenance

- bump gradle version ([a3ddfb5](https://github.com/orazchollaev/invictus-tournament-maker/commit/a3ddfb5fa7c070edbda1a4841f40f4d445284557))

### 📚 Documentation

- **guide:** list all seven formats and the undo option ([8ddcdad](https://github.com/orazchollaev/invictus-tournament-maker/commit/8ddcdad0f852ab1ee831248e11675fca5648499c))
- **readme:** describe all seven formats, 20 languages and current features ([925b3fc](https://github.com/orazchollaev/invictus-tournament-maker/commit/925b3fcacbbab6b3c6bb740e2a73716d7b338894))

### 🎨 Styles

- **market:** lead player pack rows with their top three players ([7d7e68a](https://github.com/orazchollaev/invictus-tournament-maker/commit/7d7e68a2b3198d71751aa7ee6394c5b185107cea))
- **market:** make the market button solid ([04784f7](https://github.com/orazchollaev/invictus-tournament-maker/commit/04784f730fef85d90be5bc441dbdff7dafa83784))
- move market, guide, squad picker and settings lists onto shared cards ([5b4fab9](https://github.com/orazchollaev/invictus-tournament-maker/commit/5b4fab956511dd42a9c7a26d87a877a1de975ae9))
- **teams:** merge the compare page matchup into one card and card its sections ([5b11c22](https://github.com/orazchollaev/invictus-tournament-maker/commit/5b11c2239240c9eb65f04277c479a70ad74fb2fa))
- **tournament:** align the create page with the settings page cards and action bar ([ed782a8](https://github.com/orazchollaev/invictus-tournament-maker/commit/ed782a894276d81d96ff7221a089b6a0170351d2))
- **tournament:** move config modals and phase sheets onto titled cards and option rows ([7ddd0e9](https://github.com/orazchollaev/invictus-tournament-maker/commit/7ddd0e91517db2edf5e1134f5072ad5b580a1221))
- **tournament:** rebuild simulation results and empty states on the shared cards and table ([385d643](https://github.com/orazchollaev/invictus-tournament-maker/commit/385d643242b043f0ea709ef88a2cfb85d7f08116))
- **tournament:** use shared cards, chips and buttons in season, draw and match modals ([3c4e54b](https://github.com/orazchollaev/invictus-tournament-maker/commit/3c4e54b9c09b0833608a42fd4b38661cfe936df6))

### ✅ Tests

- **engine:** seed the statistical live match tests ([76e3fee](https://github.com/orazchollaev/invictus-tournament-maker/commit/76e3fee67bac86f8c016a6e5638b40a36afc2884))

## [4.1.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.0.1...v4.1.0) (2026-11-14)

### 🚀 New Features

- **ads:** add interstitials at tournament end and after a simulation ([e2aa34d](https://github.com/orazchollaev/invictus-tournament-maker/commit/e2aa34da8fcb4bf3975ab3e413cd9a1989ed5580))
- **ads:** share one full-screen ad clock tuned by Remote Config ([12f5422](https://github.com/orazchollaev/invictus-tournament-maker/commit/12f542294acb1aaa0c3f10baf438d568bb2e445a))
- **announcements:** add admin panel for managing announcements ([03e5566](https://github.com/orazchollaev/invictus-tournament-maker/commit/03e556686d22dbe8aa02312e93f31cd6c5be716d))
- **announcements:** show scheduled multilingual announcements from Firestore ([fb3f8f6](https://github.com/orazchollaev/invictus-tournament-maker/commit/fb3f8f6560a8e845a8e565df662e52534467f21f))
- **crashlytics:** report JS errors to Crashlytics as non-fatals ([c9f44f8](https://github.com/orazchollaev/invictus-tournament-maker/commit/c9f44f89d9fcafb83da02f89dcb6f53c72846ae4))
- **engine:** per-tournament home advantage and neutral final ([83c2389](https://github.com/orazchollaev/invictus-tournament-maker/commit/83c2389595dc101b279d95b0e7d92507b3ad7350))
- **i18n:** translate new market strings ([451de66](https://github.com/orazchollaev/invictus-tournament-maker/commit/451de664280f31e0f63504c6b46b2c267bd04557))
- **league:** add promotion play-offs and optional relegation ([c72b3ba](https://github.com/orazchollaev/invictus-tournament-maker/commit/c72b3ba04fa47a76f7ff3429d0282e563e9241b0))
- **market:** add creators list and weekly top creator badge ([ba94372](https://github.com/orazchollaev/invictus-tournament-maker/commit/ba943726abbdb0368b5c3bd3784d62999b5346c9))
- **market:** filter datasets by type ([4923a32](https://github.com/orazchollaev/invictus-tournament-maker/commit/4923a32c510212a7e1fd7a5a5103a109829c46f3))
- **market:** preview and pick teams before downloading ([0f1b89e](https://github.com/orazchollaev/invictus-tournament-maker/commit/0f1b89e05440e04576c7dbae0651f1290c07cbee))
- **market:** share team pictures in low quality ([20d7481](https://github.com/orazchollaev/invictus-tournament-maker/commit/20d74812a82b483037ec2c9e3e6f26509fcaa382))
- **nav:** highlight settings tab on the market page ([461979c](https://github.com/orazchollaev/invictus-tournament-maker/commit/461979c4448d3d3288633f39510eaf52f69a8247))
- **nav:** icon-only liquid glass bottom nav with draggable lens ([474a786](https://github.com/orazchollaev/invictus-tournament-maker/commit/474a786869a0187ecfdcbb06f71a08762d4dd296))
- **scripts:** add pnpm announce to publish announcements ([d8fad86](https://github.com/orazchollaev/invictus-tournament-maker/commit/d8fad86314130437e537e7bdbddc27ff7f460df7))
- **settings:** turn team abbreviations off by default ([e4590ce](https://github.com/orazchollaev/invictus-tournament-maker/commit/e4590ce9cd5ce847d37dd73a2ec946132a4f47ce))
- **support:** lead with a watch-an-ad option and log wallet steps ([72ad796](https://github.com/orazchollaev/invictus-tournament-maker/commit/72ad7962ee75e390baedd7825c83b1380d726797))
- **support:** show one way to give at a time in the support modal ([ae89ded](https://github.com/orazchollaev/invictus-tournament-maker/commit/ae89ded1062fb30b39facf3815e6182df282c9a7))
- **support:** show the Binance Pay ID ([e99a23a](https://github.com/orazchollaev/invictus-tournament-maker/commit/e99a23a0824f4c32fb259952f83f7c774cb8fa78))
- **tournament:** open draw ceremony and full bracket view in AppModal ([9929fb5](https://github.com/orazchollaev/invictus-tournament-maker/commit/9929fb58e65e880303788d841ad94caf2fa7e791))
- **tournament:** simplify settings page and move Monte Carlo to the detail menu ([f1203cb](https://github.com/orazchollaev/invictus-tournament-maker/commit/f1203cbf1d38b01e5b102424b7a3c0cfa0f7b123))
- **tournament:** venue settings on create and settings pages ([30d5097](https://github.com/orazchollaev/invictus-tournament-maker/commit/30d50971fa199614608a51060a213e5bc2c28f31))
- **ui:** add AppCollapsible for the create page team adjustments ([c2c6ccf](https://github.com/orazchollaev/invictus-tournament-maker/commit/c2c6ccfa59b2cfc1ce9647d05930ea2e5a71bb24))
- **ui:** add AppSlider and use it for the power sliders ([8e2ec98](https://github.com/orazchollaev/invictus-tournament-maker/commit/8e2ec9861060e75083ed26cd0a57829de5045403))
- **ui:** redesign list page cards ([e0aeed8](https://github.com/orazchollaev/invictus-tournament-maker/commit/e0aeed84ebeb7f56ed213525a86b81a1df87b787))
- **ui:** share one page header across detail pages ([97c11c2](https://github.com/orazchollaev/invictus-tournament-maker/commit/97c11c29e6dab101860036c0d3e5ae2902ec96ec))

### 🐛 Bug Fixes

- **ads:** show an interstitial for sample data instead of a forced rewarded ad ([5372461](https://github.com/orazchollaev/invictus-tournament-maker/commit/5372461e2852e05bfd45a4c652d3a46d26ae70ca))
- **analytics:** stop reporting ResizeObserver loop notices as errors ([7e1757d](https://github.com/orazchollaev/invictus-tournament-maker/commit/7e1757d0dbc2ddcf683c4655753a8505d1b0ac87))
- **bracket:** open large brackets at a readable scale ([176a521](https://github.com/orazchollaev/invictus-tournament-maker/commit/176a52199267beae93ac55e144e1a0270155f9de))
- **market:** list first-time creators before their first download ([d25eb73](https://github.com/orazchollaev/invictus-tournament-maker/commit/d25eb737d5e8902696bddc310433b68ac4f8c790))
- **simulation:** send simulation settings to the Monte Carlo worker ([975e56a](https://github.com/orazchollaev/invictus-tournament-maker/commit/975e56a6adf3572eed63ca834ccf289165507c48))
- **tournament:** keep double elimination playoff on new season ([b8b1ca2](https://github.com/orazchollaev/invictus-tournament-maker/commit/b8b1ca21140b538b8f995bf275ea0a035517533c))

### ♻️ Refactoring

- **settings:** move the mobile category menu onto AppMenu ([5cb11fe](https://github.com/orazchollaev/invictus-tournament-maker/commit/5cb11fe0e3581ffce6d13ffbb2999e39c3f2c2e1))
- **ui:** build AppButtonGroup on reka ToggleGroup ([6bff6ad](https://github.com/orazchollaev/invictus-tournament-maker/commit/6bff6adf0a1002960e6a7b4892e95c07161ce10b))

### 🔧 Maintenance

- bump gradle version ([261f2e1](https://github.com/orazchollaev/invictus-tournament-maker/commit/261f2e1cc3a16dd2c4dc3665bb13d84972aa9947))
- bump gradle version ([a177eec](https://github.com/orazchollaev/invictus-tournament-maker/commit/a177eec1cc573010c347521d16f02af62e39c04e))
- **deps:** remove unused jspdf, jspdf-autotable, sharp and workbox-window ([2d15fa9](https://github.com/orazchollaev/invictus-tournament-maker/commit/2d15fa9409ff2e32ae847ab867d9af5709d1d569))

## [4.0.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v4.0.0...v4.0.1) (2026-11-05)

### 🐛 Bug Fixes

- **android:** enable the Google sign-in provider ([a0aa11a](https://github.com/orazchollaev/invictus-tournament-maker/commit/a0aa11a669815c08d393243bf2531dd6e3b11f31))

## [4.0.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.8.0...v4.0.0) (2026-11-04)

### 🚀 New Features

- **i18n:** fill in every missing translation ([9a82077](https://github.com/orazchollaev/invictus-tournament-maker/commit/9a8207714b8d09f90443c7d720733ae9617ca63b))
- **market:** add community dataset market ([33d7955](https://github.com/orazchollaev/invictus-tournament-maker/commit/33d7955e2544149a3226ad21f87faaca6b15096d))
- **market:** add market shortcut bubble to list pages ([ca1ff01](https://github.com/orazchollaev/invictus-tournament-maker/commit/ca1ff01b3cbedc47de735168cadf57a89d69fd29))
- **market:** enable the market on the web ([a3b8a1b](https://github.com/orazchollaev/invictus-tournament-maker/commit/a3b8a1b814e95d773cd0ff81a91f66b7c73986c6))
- **market:** move the built-in datasets into the market ([5efdcbc](https://github.com/orazchollaev/invictus-tournament-maker/commit/5efdcbc3cb0c18de08c91630b3489b33fff85a46))
- **market:** one market button for every list page ([fdf1a15](https://github.com/orazchollaev/invictus-tournament-maker/commit/fdf1a159d6cf46211a2bf2d84b68c684eea5dfdd))
- **market:** share builder crests ([0944d1e](https://github.com/orazchollaev/invictus-tournament-maker/commit/0944d1e496f4098840c14a43de1346acb54f6a5f))
- **market:** show sign-in errors and progress ([06d774d](https://github.com/orazchollaev/invictus-tournament-maker/commit/06d774da13f40919cc47c4deb27db4111de63661))
- **settings:** add market tab ([75f486d](https://github.com/orazchollaev/invictus-tournament-maker/commit/75f486d39636f6637d45b7eba0a52d90e7db94e1))
- **settings:** drop the Android design language option ([45c0939](https://github.com/orazchollaev/invictus-tournament-maker/commit/45c0939013c1b87a8ff81d803c4ef88770e47edd))
- **settings:** turn gradual reveal off by default ([31fe075](https://github.com/orazchollaev/invictus-tournament-maker/commit/31fe07555e24cf6e0b270abec0a0d030176c8b63))
- **tournament:** compact detail page header ([dd019ff](https://github.com/orazchollaev/invictus-tournament-maker/commit/dd019fff646d00aa48d38d5f40ebdb30c4ddf51f))
- **ui:** add AppMenu overflow menu ([92b1c7a](https://github.com/orazchollaev/invictus-tournament-maker/commit/92b1c7aa398b08ce582389cccaee8ec229f836c6))

### 🐛 Bug Fixes

- **android:** ignore missing Facebook classes in R8 ([b0a1fed](https://github.com/orazchollaev/invictus-tournament-maker/commit/b0a1fedac06a7bb982fee7f50025beb7ac746d49))
- **i18n:** shorten the Turkish clear-all label ([4a8f5aa](https://github.com/orazchollaev/invictus-tournament-maker/commit/4a8f5aa43b81ebf10baf66e57433a7bb6ff168b6))
- keep fixed buttons in place during page transition and shorten it ([1af6849](https://github.com/orazchollaev/invictus-tournament-maker/commit/1af684904f9cd977b1f01e2fbdb8acb9c4d5021f))
- **market:** keep web sign-in after reload ([f7746c8](https://github.com/orazchollaev/invictus-tournament-maker/commit/f7746c853e90ced3cd6f53a2c7b62e259b14d096))
- **market:** show account check instead of signed-out state ([16243db](https://github.com/orazchollaev/invictus-tournament-maker/commit/16243db9dec1a5a9b1a44ecb0364cd6d37bb7a96))
- **market:** stop returning capacitor plugins from async helpers ([33513d8](https://github.com/orazchollaev/invictus-tournament-maker/commit/33513d8ba409655317880c13c43b1b2f73637d41))
- **ui:** keep sheets within the viewport ([c54424c](https://github.com/orazchollaev/invictus-tournament-maker/commit/c54424c1bc7f965c09f0c5477af2e05817524a93))

### ♻️ Refactoring

- **market:** simplify market page and cards ([39b3be9](https://github.com/orazchollaev/invictus-tournament-maker/commit/39b3be9e2feab6ed66678c195b28ff3cd45edfdd))
- **settings:** simplify sample data list ([713bea1](https://github.com/orazchollaev/invictus-tournament-maker/commit/713bea1907a703f747782db460405099017d7917))
- share gzip helpers and dataset id remapping ([16d04b2](https://github.com/orazchollaev/invictus-tournament-maker/commit/16d04b28f66fa76ee188c35ffef47957c7b86e98))
- **style:** fold the design-language layer into base rules ([33f4bd9](https://github.com/orazchollaev/invictus-tournament-maker/commit/33f4bd992f6083ad2206806214d349f8339b8970))

### 🔧 Maintenance

- **android:** bump version to 3.9.0 (60) for closed testing ([951999a](https://github.com/orazchollaev/invictus-tournament-maker/commit/951999a00403913d3ae4f2b70100aa1e7fb3201d))
- bump gradle version ([4592803](https://github.com/orazchollaev/invictus-tournament-maker/commit/459280388b65ac8b4ee29c58103aa38ea8d80e69))
- **deps:** update dependencies ([c15b4a8](https://github.com/orazchollaev/invictus-tournament-maker/commit/c15b4a8e54c7b73322bb9bfa96681ac48900257f))
- update app branding name ([87f28ae](https://github.com/orazchollaev/invictus-tournament-maker/commit/87f28ae3a65bc6b07b0bc420e8180c3e2e93c4bc))
- update tsbuildinfo ([02d45ac](https://github.com/orazchollaev/invictus-tournament-maker/commit/02d45ac75f6e5fc9f507bab1f4fc762a41a86956))
- update tsbuildinfo ([38b2548](https://github.com/orazchollaev/invictus-tournament-maker/commit/38b254863e24d27410b82e043203a4ce52c13120))

### 📚 Documentation

- update brending name in README.md ([7e68618](https://github.com/orazchollaev/invictus-tournament-maker/commit/7e68618e125b0ea5fcff26b74b0d4d2a111bd374))
- update privacy policy for sign-in and community market ([8fa2ed3](https://github.com/orazchollaev/invictus-tournament-maker/commit/8fa2ed33251f7b8e82667fbaeb722794ccca3b01))

### 🎨 Styles

- **layout:** tighten the detail page header ([e43fd5a](https://github.com/orazchollaev/invictus-tournament-maker/commit/e43fd5a2b1c5dec558bdbee04f8e1ad386789c4b))
- **settings:** simplify support card ([eff1d37](https://github.com/orazchollaev/invictus-tournament-maker/commit/eff1d3780dde94ba00249f558a4834576a6b4be1))

## [3.8.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.7.1...v3.8.0) (2026-11-03)

### 🚀 New Features

- add double elimination knockout format ([6e4d6ba](https://github.com/orazchollaev/invictus-tournament-maker/commit/6e4d6ba2404359de04b21e35bb0a943ea77bac0c))
- **league:** replace 0.5x mode with 6x ([2e3762f](https://github.com/orazchollaev/invictus-tournament-maker/commit/2e3762f6f92e2749172a58889e4961a791607ff9))
- modernize mobile-first UI shell ([5c5acff](https://github.com/orazchollaev/invictus-tournament-maker/commit/5c5acff6206525c58b895fb551c5fde2a9ead619))

### 🔧 Maintenance

- bump gradle version ([07acd1f](https://github.com/orazchollaev/invictus-tournament-maker/commit/07acd1f97be131446d528f81a6cc25a9710f1c79))

## [3.7.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.7.0...v3.7.1) (2026-10-27)

### 🐛 Bug Fixes

- **support:** wallet connect not reflected in UI, modal closing, add funnel events ([f120369](https://github.com/orazchollaev/invictus-tournament-maker/commit/f12036950ca81ab4e673125d424afcb39c1a2b10))

### 🔧 Maintenance

- bump gradle version ([a448d6d](https://github.com/orazchollaev/invictus-tournament-maker/commit/a448d6dfd126f1ae90f7ac9b164901981a776df7))

## [3.7.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.6.3...v3.7.0) (2026-10-27)

### 🚀 New Features

- add minute-by-minute match event editor ([9e5327c](https://github.com/orazchollaev/invictus-tournament-maker/commit/9e5327c7df891135b026e00dc02ac967c4a00e89))
- **examples:** add CONIFA nations dataset ([6227601](https://github.com/orazchollaev/invictus-tournament-maker/commit/6227601b23f2357e492efd4f97091055e0710e78))
- **examples:** add Russian Premier League dataset ([a6901ea](https://github.com/orazchollaev/invictus-tournament-maker/commit/a6901ea7ba81db9c9f6e34d42bc9fd5bc152ad31))
- **i18n:** translate team comparison into all locales ([5b94860](https://github.com/orazchollaev/invictus-tournament-maker/commit/5b94860ff00f09bed4c9f5ceb277fd3666a61236))
- **onboarding:** add animated slide visuals and background glow ([c296a07](https://github.com/orazchollaev/invictus-tournament-maker/commit/c296a07c66aa2a065f8953c3d2e14f8ad991c283))
- **teams:** add head-to-head team comparison ([768839f](https://github.com/orazchollaev/invictus-tournament-maker/commit/768839fe371d2eb69e1d7a565f1e966d1bd8fcdb))

### 🔧 Maintenance

- bump gradle version ([e2a660f](https://github.com/orazchollaev/invictus-tournament-maker/commit/e2a660fc06d69916e5b1fe199e288a6d7573d190))

### 🎨 Styles

- fix small design issues ([479ff22](https://github.com/orazchollaev/invictus-tournament-maker/commit/479ff225ba9a22482d7753a55032d7424e22dc63))

## [3.6.3](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.6.2...v3.6.3) (2026-10-23)

### 🚀 New Features

- **settings:** log support analytics events ([1b6fefb](https://github.com/orazchollaev/invictus-tournament-maker/commit/1b6fefb65212e09ed61789396f758ef78abc2385))

### 🔧 Maintenance

- bump gradle version ([94ed15c](https://github.com/orazchollaev/invictus-tournament-maker/commit/94ed15c575d8f6687fc32ef554edd3b132b02f2f))

## [3.6.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.6.1...v3.6.2) (2026-10-23)

### 🚀 New Features

- **settings:** add support dialog with wallet, QR and address donations ([52be259](https://github.com/orazchollaev/invictus-tournament-maker/commit/52be259c36de55114db90395a4592365e663e81f))

### 🔧 Maintenance

- bump gradle version ([d35914d](https://github.com/orazchollaev/invictus-tournament-maker/commit/d35914da9f11034045c3411d5b5e832d17b57708))

## [3.6.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.6.0...v3.6.1) (2026-10-22)

### 🚀 New Features

- **branding:** replace ShiftFn logo with new design ([ecdabee](https://github.com/orazchollaev/invictus-tournament-maker/commit/ecdabeee2797a88fbfdb561a56bdb1d2dd2abeb8))
- **branding:** use square ShiftFn logo ([007d720](https://github.com/orazchollaev/invictus-tournament-maker/commit/007d720c274309f4f20dd958529d6091c8f5885a))
- open notification link on tap ([c1e8b67](https://github.com/orazchollaev/invictus-tournament-maker/commit/c1e8b674b601616f88449e0e9589de1a1eb9e4d7))

### ♻️ Refactoring

- remove excel export and exceljs dependency ([677727d](https://github.com/orazchollaev/invictus-tournament-maker/commit/677727d49113db2accaffa9fc730c36a5d0a10e9))

### 🔧 Maintenance

- **deps:** update minor dependencies ([e184016](https://github.com/orazchollaev/invictus-tournament-maker/commit/e184016cd2a2f5b0ab8d3ee997cd101e702677d4))

## [3.6.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.5.0...v3.6.0) (2026-10-21)

### 🚀 New Features

- **teams:** add optional key/value categories with filtering ([d5e6654](https://github.com/orazchollaev/invictus-tournament-maker/commit/d5e665479b9487401c7f84b925ddf37fd8fdc3e3))

## [3.5.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.6...v3.5.0) (2026-10-15)

### 🚀 New Features

- **teams:** add crest builder with position and size options ([5767ae9](https://github.com/orazchollaev/invictus-tournament-maker/commit/5767ae979ac8aa93c5e1bff5b80f70ed3f5f0fb6))

### 🔧 Maintenance

- bump gradle version ([6a4567f](https://github.com/orazchollaev/invictus-tournament-maker/commit/6a4567f5b567d139d64c120693bec1aea5e9b7b0))

## [3.4.6](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.5...v3.4.6) (2026-10-11)

### 🐛 Bug Fixes

- **android:** remove title bar shown on launch ([dbaec93](https://github.com/orazchollaev/invictus-tournament-maker/commit/dbaec93d8658b602a7635b61375716335b3e4af6))

### 🔧 Maintenance

- bump gradle version ([cba2869](https://github.com/orazchollaev/invictus-tournament-maker/commit/cba2869e30d553ac2a29b1433f9218e751ae9d12))

## [3.4.5](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.4...v3.4.5) (2026-10-11)

### 🚀 New Features

- **tournament:** save by hand with unsaved-changes prompt ([05dd5e9](https://github.com/orazchollaev/invictus-tournament-maker/commit/05dd5e96eb961292be77c4eabc5f909208fef2e8))

### 🐛 Bug Fixes

- **android:** enable edge-to-edge and drop deprecated status bar APIs ([3b0bbac](https://github.com/orazchollaev/invictus-tournament-maker/commit/3b0bbacd5eaac269fab062e5c957d07a82539409))
- **ui:** stop stats chart buttons flashing on tab tap ([6aee3b2](https://github.com/orazchollaev/invictus-tournament-maker/commit/6aee3b28747feca19e5cff5cdc0e0c5412f0b4ae))

## [3.4.4](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.3...v3.4.4) (2026-10-10)

### 🔧 Maintenance

- bump gradle version ([4529ced](https://github.com/orazchollaev/invictus-tournament-maker/commit/4529ced172915cd9fff7d18ccc95087daac24fde))

## [3.4.3](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.2...v3.4.3) (2026-10-10)

### 🐛 Bug Fixes

- **ads:** load ads on demand to stop WebView memory starvation on Android ([3fc0ecb](https://github.com/orazchollaev/invictus-tournament-maker/commit/3fc0ecbb1963680fc5b5300f696562516e574119))

### 🔧 Maintenance

- bump gradle ([ae75fe3](https://github.com/orazchollaev/invictus-tournament-maker/commit/ae75fe3c884ac59b13c754fd25218fbb33c1b757))

## [3.4.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.1...v3.4.2) (2026-10-10)

### 🚀 New Features

- **ads:** show an app-open ad when returning after a long absence ([2e4cfce](https://github.com/orazchollaev/invictus-tournament-maker/commit/2e4cfce0c40b5d99087de74b7ccab916bc5c4520))
- **i18n:** default to device language on first launch ([efb47c1](https://github.com/orazchollaev/invictus-tournament-maker/commit/efb47c14f7c7a765180cb1d7ed0bb213dc2c408c))
- **onboarding:** add swipeable first-launch walkthrough ([297510d](https://github.com/orazchollaev/invictus-tournament-maker/commit/297510dfcb6e9baa7578d2c288177b6135bb331c))

### 🐛 Bug Fixes

- **ads:** remove banner ads, show interstitial every 3 tournaments ([609fa49](https://github.com/orazchollaev/invictus-tournament-maker/commit/609fa49ef115998fe21bf23d3c637fef17245306))

## [3.4.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.4.0...v3.4.1) (2026-10-09)

### 🔧 Maintenance

- bump gradle version ([5cc7751](https://github.com/orazchollaev/invictus-tournament-maker/commit/5cc775110fc50d77e37e1a0c2dad31214f51339b))

## [3.4.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.3.0...v3.4.0) (2026-10-09)

### 🚀 New Features

- **examples:** add AFC, CAF, CONCACAF, OFC, CONMEBOL top 64 club datasets ([c862ded](https://github.com/orazchollaev/invictus-tournament-maker/commit/c862ded732ec0d88a4658caae9853bf6406e9dd2))
- **players:** add photo via gallery or URL, show in avatars ([c88890d](https://github.com/orazchollaev/invictus-tournament-maker/commit/c88890dbdd4bd9251ea0084af65fcf9c5f198155))
- **players:** random facesjs faces with an editor ([5e69abb](https://github.com/orazchollaev/invictus-tournament-maker/commit/5e69abbafa442edb8fcccee4ce9327315889f5ac))

### 🐛 Bug Fixes

- **ads:** hide draw ceremony banner once the draw is done ([4c8132a](https://github.com/orazchollaev/invictus-tournament-maker/commit/4c8132a99815105bf9355f06d4783faa86933883))

### 🔧 Maintenance

- bump gradle version ([9f13eb7](https://github.com/orazchollaev/invictus-tournament-maker/commit/9f13eb7a577842431bdcf004efbc3594ed367756))

## [3.3.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.2.0...v3.3.0) (2026-10-02)

### 🚀 New Features

- **ads:** preload full-screen ads, adaptive banners and UMP consent ([66a480f](https://github.com/orazchollaev/invictus-tournament-maker/commit/66a480f70c1c7c338ef77063882bfaf965991aa8))
- **create:** compact two-column format picker on mobile ([06c4929](https://github.com/orazchollaev/invictus-tournament-maker/commit/06c4929a6fcabd735c4c2393e43bd7c7d3d65267))
- **create:** open team selection from a summary button ([6ae030a](https://github.com/orazchollaev/invictus-tournament-maker/commit/6ae030a9908d4c7471b124e365123da31209b058))
- **sample-data:** add 21 historical and current datasets ([a3414d6](https://github.com/orazchollaev/invictus-tournament-maker/commit/a3414d6033f9d7afca09be3fb032962598a138b8))
- **sample-data:** browse categories as horizontal rails ([3155740](https://github.com/orazchollaev/invictus-tournament-maker/commit/3155740a5a84ffe4192a65341e6146036a81990b))
- **team-adjustments:** open point and power adjustments in a modal ([398fa71](https://github.com/orazchollaev/invictus-tournament-maker/commit/398fa7115801e0116810525930f8ea57e94ea168))
- **team-selector:** compact minimal redesign with segmented sort ([b851e46](https://github.com/orazchollaev/invictus-tournament-maker/commit/b851e468b41ace72c041fcad71d95374fd5fd28a))
- **team-selector:** letter sections, power tier pills and done button ([a8fc44d](https://github.com/orazchollaev/invictus-tournament-maker/commit/a8fc44dc54585e2494cc8c44b59d180542af08be))
- **team-selector:** use summary button in settings and draw ceremony ([79c7903](https://github.com/orazchollaev/invictus-tournament-maker/commit/79c7903bdbed6ae53acece87e510c885286a8f52))

### 🐛 Bug Fixes

- **ads:** recover banners after a failed load ([e632c78](https://github.com/orazchollaev/invictus-tournament-maker/commit/e632c78cc6ad339575c92ca774876ddd09e40d7e))
- **team-selector:** show sort controls in fullscreen modal ([20cbf0a](https://github.com/orazchollaev/invictus-tournament-maker/commit/20cbf0a957f0302fd1531f4943d51ce5e1d5c348))

### 🔧 Maintenance

- **ads:** show interstitial every 4 tournaments instead of 5 ([cb53c68](https://github.com/orazchollaev/invictus-tournament-maker/commit/cb53c68f7bd860acd000dadc5f9d085244d60bdd))
- bump gradle ([cba8dc8](https://github.com/orazchollaev/invictus-tournament-maker/commit/cba8dc86f25bd3e9130e779ad7089f169a27933a))
- merge ([ca6ee73](https://github.com/orazchollaev/invictus-tournament-maker/commit/ca6ee732b0757322ae2a882fe04356263bd44bd7))

## [3.2.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.1.0...v3.2.0) (2026-09-30)

### 🚀 New Features

- **sample-data:** add CAF CL and top-64 club datasets, search and category filter ([a0a9055](https://github.com/orazchollaev/invictus-tournament-maker/commit/a0a905537fa6b7722748945e3cf8dcc3b9ee69a9))

### 🐛 Bug Fixes

- **android:** recover from WebView renderer crashes instead of dying ([49ed70e](https://github.com/orazchollaev/invictus-tournament-maker/commit/49ed70e8ee91f35cd23c40d516abe4f4ca6359bb))
- **draw:** skip reveals result without per-slot animations ([b99db48](https://github.com/orazchollaev/invictus-tournament-maker/commit/b99db481908f1a731565edda6a433d3faed948a4))
- **layout:** remove stray scroll on android caused by 100vh ([b6c0d56](https://github.com/orazchollaev/invictus-tournament-maker/commit/b6c0d56a6b16e443e640085821318cfc9e968c15)), references [#app](https://github.com/orazchollaev/invictus-tournament-maker/issues/app)

### 🔧 Maintenance

- **gradle:** bump gradle version ([1409ce9](https://github.com/orazchollaev/invictus-tournament-maker/commit/1409ce911d0ee5e92e5417b52b4fd03da83df081))

## [3.1.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.0.1...v3.1.0) (2026-09-26)

### 🚀 New Features

- **ads:** add draw ceremony banner ([5567b79](https://github.com/orazchollaev/invictus-tournament-maker/commit/5567b7960f860a3e23bf0c37ebef4079d45b5a68))
- **analytics:** track draw ceremonies, creation, settings and sessions ([b219074](https://github.com/orazchollaev/invictus-tournament-maker/commit/b2190741e7e452c5f3ad38e6459ac48cd47a152a))
- **manager:** open on manager tab, status panel, team highlight, locked bracket ([5c64306](https://github.com/orazchollaev/invictus-tournament-maker/commit/5c64306554154f193f139319bf845b24d5fddc6b))
- **sample-data:** add leagues, classic World Cups, Euros and CL seasons ([40c452c](https://github.com/orazchollaev/invictus-tournament-maker/commit/40c452c242ff1bef4c15fb8f4babf497ad1b36b7))
- **sample-data:** add Süper Lig, Liga Portugal and Eredivisie ([c492c7e](https://github.com/orazchollaev/invictus-tournament-maker/commit/c492c7e877c3ff054d5b7a6c3d6267ec55344140))
- **teams:** add edit icon to crest ([7f2b9b8](https://github.com/orazchollaev/invictus-tournament-maker/commit/7f2b9b820725ea63b4804ddfba251f94eac0f521))

### 🐛 Bug Fixes

- **boot:** polyfill Object.hasOwn and add hydration timeout for old WebViews ([ba9b8e5](https://github.com/orazchollaev/invictus-tournament-maker/commit/ba9b8e526c65efe85610a06ada59edb6d28eb235))
- **examples:** play Champions League group stages home and away ([d87a0d3](https://github.com/orazchollaev/invictus-tournament-maker/commit/d87a0d366394305ea02040ef6740df69ad010c04))
- **stats:** dropdown for many groups, readable progress chart ([f41aef6](https://github.com/orazchollaev/invictus-tournament-maker/commit/f41aef6f0ead308158babd353f906e430fc1d087))
- **tournament:** detail knockout phase config, fix row spacing, view phases in settings ([22a709d](https://github.com/orazchollaev/invictus-tournament-maker/commit/22a709d84e3fc75141e42b75239199c77a7ef281))
- **tournament:** phases blueprint was invisible in settings ([5599e98](https://github.com/orazchollaev/invictus-tournament-maker/commit/5599e983947ea2027119aaca9f28caba4b179239))
- **ui:** defer ResizeObserver callbacks to next frame ([fb1c258](https://github.com/orazchollaev/invictus-tournament-maker/commit/fb1c258115ded630d3ed1784d51ee9a3f789f1e3))

### ♻️ Refactoring

- **ads:** share AdMob init ([c513b0f](https://github.com/orazchollaev/invictus-tournament-maker/commit/c513b0f7159e9ebe3bf0b5c36fdf8ca51058b1ee))
- **ui:** replace swiper with AppSwipeView ([5b59a37](https://github.com/orazchollaev/invictus-tournament-maker/commit/5b59a379830d5440fdf676bcbb92ff69a2d47473))

### 🔧 Maintenance

- **gradle:** bump gradle version ([6b47132](https://github.com/orazchollaev/invictus-tournament-maker/commit/6b47132c187b98749ead9a6294b8b832e13c8178))
- **gradle:** bump gradle version ([2e120bd](https://github.com/orazchollaev/invictus-tournament-maker/commit/2e120bd7fa921ddd52cb00799bb30cf3e73906a0))
- **release:** v3.0.2 ([8149add](https://github.com/orazchollaev/invictus-tournament-maker/commit/8149add46acd24c8538706dd56620fdf8392ece1))

### 🎨 Styles

- **forms:** space label and control apart in .form-row ([4948a97](https://github.com/orazchollaev/invictus-tournament-maker/commit/4948a97d35d564473f27515c3c2c98b5760968dc))

## [3.0.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.0.1...v3.0.2) (2026-09-21)

### 🐛 Bug Fixes

- **boot:** polyfill Object.hasOwn and add hydration timeout for old WebViews ([ba9b8e5](https://github.com/orazchollaev/invictus-tournament-maker/commit/ba9b8e526c65efe85610a06ada59edb6d28eb235))

### 🔧 Maintenance

- **gradle:** bump gradle version ([2e120bd](https://github.com/orazchollaev/invictus-tournament-maker/commit/2e120bd7fa921ddd52cb00799bb30cf3e73906a0))

## [3.0.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v3.0.0...v3.0.1) (2026-09-21)

### 🐛 Bug Fixes

- **persistence:** hydrate teams/players/settings before mount to stop data-loss race ([3007df7](https://github.com/orazchollaev/invictus-tournament-maker/commit/3007df74a5978c453508b3c0b1d280ad64f6241a))

### 🔧 Maintenance

- **gradle:** bump gradle version ([9533e36](https://github.com/orazchollaev/invictus-tournament-maker/commit/9533e36b7cedfeaf62b2aa89346af7aac53b88b3))

## [3.0.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.10.0...v3.0.0) (2026-09-21)

### 🚀 New Features

- **analytics:** log which sample dataset was selected ([f94a312](https://github.com/orazchollaev/invictus-tournament-maker/commit/f94a3123c2190cce383f7afff9d5d1cd4e7b65c2))
- **examples:** add AFC Champions League Elite 26/27 dataset ([7893759](https://github.com/orazchollaev/invictus-tournament-maker/commit/7893759c76b25cb484f03ba3fcb0bf27bdc12db4))
- **examples:** add Concacaf Champions Cup, Libertadores and Sudamericana datasets ([fb3c2e5](https://github.com/orazchollaev/invictus-tournament-maker/commit/fb3c2e5859122b4ad289efb138e69e58c0da485e))
- **examples:** relabel ACL Two dataset and add real ACL Elite 26/27 roster ([874f268](https://github.com/orazchollaev/invictus-tournament-maker/commit/874f268a8a649e38fe332c0e0bd4a5d9a36d7015))
- **langs:** added persian, dutch and uzbek languages ([61ab28d](https://github.com/orazchollaev/invictus-tournament-maker/commit/61ab28d15ff9d7d5fc4abb3fa6e5ecdfb0a73cb5))
- **manager:** add player fatigue and team morale to manager mode ([f8f8b90](https://github.com/orazchollaev/invictus-tournament-maker/commit/f8f8b90be103196ca8924a833100888f1f9a91d5))
- **settings:** add unofficial fan-made disclaimer to about modal ([6601984](https://github.com/orazchollaev/invictus-tournament-maker/commit/6601984bc54bc3c00b2b17deb0646bac9bc80890))
- **settings:** show a rewarded ad every 2nd sample dataset load ([cd2a195](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd2a19588dafa7866434cc52df951bbee519ab4f))
- **settings:** support deep-linking to a category via query param ([6550e65](https://github.com/orazchollaev/invictus-tournament-maker/commit/6550e659a7893457dacc7f8246810fe5d0ebcbf6))
- **teams:** add dataset fab and empty state dataset button ([18468aa](https://github.com/orazchollaev/invictus-tournament-maker/commit/18468aaefa7fd9e04df6364b162f7c0e28bc7c32))
- **tournaments:** add select dataset button to empty state ([26819f6](https://github.com/orazchollaev/invictus-tournament-maker/commit/26819f63f2cb1e8991faf2991f69e8126127be22))

### 🐛 Bug Fixes

- **app:** recover from stale chunks and report crashes instead of swallowing them ([ead0346](https://github.com/orazchollaev/invictus-tournament-maker/commit/ead0346701d609399986c60b5a17b99c94ec9e76))
- **examples:** match Champions League label to UEFA detection set ([9ea8b90](https://github.com/orazchollaev/invictus-tournament-maker/commit/9ea8b9042c76b35857333197351b8970541d1f79))
- **i18n:** correct group config title key and fill in 9 locales ([09466fc](https://github.com/orazchollaev/invictus-tournament-maker/commit/09466fc8c0687581bb804877e77f1242f4ec91bc))
- **langs:** translate sample dataset ad and section strings ([0265c3a](https://github.com/orazchollaev/invictus-tournament-maker/commit/0265c3a2e274bc47b6e7a845a0075d889e8be39c))
- **manager:** honor the picked starting XI and make substitutions actually apply ([bfb20b6](https://github.com/orazchollaev/invictus-tournament-maker/commit/bfb20b685ed5591d064cc843bed64d0f6c56f453))
- **manager:** stop redundant lineup writes and validate stored manager state ([7b5cf79](https://github.com/orazchollaev/invictus-tournament-maker/commit/7b5cf7912150f01155118ace6e8144be1c2c0d04))
- **settings:** append sample datasets instead of wiping existing data ([70d84a9](https://github.com/orazchollaev/invictus-tournament-maker/commit/70d84a900d14cea6ec1c2455dea926f96499c4d8))
- **settings:** keep backup export, import and dataset swap consistent ([2787bcd](https://github.com/orazchollaev/invictus-tournament-maker/commit/2787bcda9c64f4f7f563668c4c805ffa893af14c))
- **teams:** remove default seed teams on first launch ([09141e1](https://github.com/orazchollaev/invictus-tournament-maker/commit/09141e190a003f048c3b55c5cc018c8e94c69ab9))
- **ui:** clear pending timers, blob urls and stale simulation results ([2b64cf1](https://github.com/orazchollaev/invictus-tournament-maker/commit/2b64cf1fd3619d247220c09e9ab4c7f613af38af))
- **ui:** keep unprefixed backdrop-filter in prod build ([b6eb331](https://github.com/orazchollaev/invictus-tournament-maker/commit/b6eb33199310fe29b8051a52f7faec2e28580e03))

### ♻️ Refactoring

- **manager:** redesign starting XI picker as a tap-to-fill pitch ([cdf6dfc](https://github.com/orazchollaev/invictus-tournament-maker/commit/cdf6dfc84af29aef8d9a0107ef5d34634a9c4e89))
- **settings:** redesign sample dataset picker cards ([cd10cbe](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd10cbed417f00aa030ad248c5c80218d07a610c))

### 🔧 Maintenance

- **ads:** raise new-season interstitial ad weight to 0.75 ([e76004e](https://github.com/orazchollaev/invictus-tournament-maker/commit/e76004e2a356e645af4a9fba7211d4c3680dbe2d))
- **examples:** remove old duplicate sample datasets ([fe16bc0](https://github.com/orazchollaev/invictus-tournament-maker/commit/fe16bc053c0e95e9ac03dde6f005b33b8a787fcb))
- **gradle:** bump gradle version ([bfedbbe](https://github.com/orazchollaev/invictus-tournament-maker/commit/bfedbbef134d9506f69f8bc7d1877f18fa8bd6e5))

### 🎨 Styles

- phase sections style fixed ([33a19f3](https://github.com/orazchollaev/invictus-tournament-maker/commit/33a19f314042afd3731e26d30c68e3411db67648))

## [2.10.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.9.4...v2.10.0) (2026-09-19)

### 🚀 New Features

- **lists:** add 24-per-page pagination with jump-to-page select ([c4eaf65](https://github.com/orazchollaev/invictus-tournament-maker/commit/c4eaf6565f2930a545a6a3132758236c27d3ca7a))
- **tournament:** add custom format with blueprint phase graph ([c780f77](https://github.com/orazchollaev/invictus-tournament-maker/commit/c780f779db48281f96101fce5f10f31e92cbe8bf))

### 🐛 Bug Fixes

- **tournament:** make create-page back button icon-only like other pages ([c6c3f38](https://github.com/orazchollaev/invictus-tournament-maker/commit/c6c3f3897c6a354f0340c5a95e90eb717fde847f))

### 🔧 Maintenance

- **ads:** show AdMob interstitial every 5 tournament/season creations ([768f860](https://github.com/orazchollaev/invictus-tournament-maker/commit/768f8604aa4cc7926a2225056682c0e79786a79f))
- **gradle:** bump gradle version ([ede11bc](https://github.com/orazchollaev/invictus-tournament-maker/commit/ede11bcf200e77303af452b0f47ab828a416fd5c))

### 📚 Documentation

- update privacy-policy ([513d71e](https://github.com/orazchollaev/invictus-tournament-maker/commit/513d71e4057db381e38874512a9a7424c510615f))

## [2.9.4](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.9.3...v2.9.4) (2026-09-19)

### 🐛 Bug Fixes

- **tournament:** don't let one bad tournament crash the app on launch ([71ee632](https://github.com/orazchollaev/invictus-tournament-maker/commit/71ee63290d8f374469ab38fb11e6058d01cfdf1c))

## [2.9.3](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.9.2...v2.9.3) (2026-09-18)

### 🚀 New Features

- update background music ([b2d47cb](https://github.com/orazchollaev/invictus-tournament-maker/commit/b2d47cb40584634f70e46122380c7a2be869aaee))

### 🐛 Bug Fixes

- **manager:** field only the manager's own picks, never a benched player ([ae6c470](https://github.com/orazchollaev/invictus-tournament-maker/commit/ae6c4706cce2423feb75e4cc1dbb4acad237d698))
- **music:** curve volume so low slider values are actually quiet ([07ab4db](https://github.com/orazchollaev/invictus-tournament-maker/commit/07ab4dba4ce4824b3cc27b532fa899e76a129daf))
- **players:** remember an uploaded name file across reopening Generate Players ([d4d7079](https://github.com/orazchollaev/invictus-tournament-maker/commit/d4d7079be7163b38078196dae4b887df11b6c800))

### 🔧 Maintenance

- **deps:** update minor dependencies ([dfebf9d](https://github.com/orazchollaev/invictus-tournament-maker/commit/dfebf9d3f9a1bb353ab75ea1c18ea95cfbbe3568))
- **gradle:** bump gradle version ([9084e31](https://github.com/orazchollaev/invictus-tournament-maker/commit/9084e313d7b3bcceaaf5e49ef3410d2e93c76de4))

## [2.9.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.9.1...v2.9.2) (2026-09-17)

### 🐛 Bug Fixes

- **tournament:** only auto-settle a seeded knockout for a managed tournament ([a5c8999](https://github.com/orazchollaev/invictus-tournament-maker/commit/a5c8999f01d0972eb84f8f98dd69386e5cf6c14b))

### 🔧 Maintenance

- **gradle:** bump gradle version ([13f1d6b](https://github.com/orazchollaev/invictus-tournament-maker/commit/13f1d6b4e4067e5e30055e90602c232737ec415e))

## [2.9.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.9.0...v2.9.1) (2026-09-16)

### 🚀 New Features

- **players:** add delete-all FAB with confirm dialog ([f3d172e](https://github.com/orazchollaev/invictus-tournament-maker/commit/f3d172ea6e0749b657f9371bbaa589288d1035b5))

### 🐛 Bug Fixes

- **music:** add spacing to tracks sheet body and footer ([b6c3ee0](https://github.com/orazchollaev/invictus-tournament-maker/commit/b6c3ee008cb07ea0586329d7406d7ba08baf4b63))

### 🔧 Maintenance

- **gradle:** bump gradle version ([510b848](https://github.com/orazchollaev/invictus-tournament-maker/commit/510b8486f583c9b119597e726e1d7d4959e841b0))

### 📚 Documentation

- add README license section ([7b5fd29](https://github.com/orazchollaev/invictus-tournament-maker/commit/7b5fd2954dc71c9188e92eefea038cbed042f0e0))
- add README license section ([77c9421](https://github.com/orazchollaev/invictus-tournament-maker/commit/77c9421a3efaded8e88f5c005edeb41f93e36eb9))
- **license:** add non-commercial license ([952863f](https://github.com/orazchollaev/invictus-tournament-maker/commit/952863f6732b4a05f282075927bf307747aa1c90))
- **license:** update lastname in license.md ([949fa95](https://github.com/orazchollaev/invictus-tournament-maker/commit/949fa95afdac60359c280aaad7dc1b424d3224a3))
- update license and add README license section ([e619e29](https://github.com/orazchollaev/invictus-tournament-maker/commit/e619e2962a0f7f82a5bfeaa8ecb48bbf5055bbaf))

## [2.9.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.8.1...v2.9.0) (2026-09-14)

### 🚀 New Features

- **i18n:** add Italian and Brazilian Portuguese locales ([deacfe4](https://github.com/orazchollaev/invictus-tournament-maker/commit/deacfe4845e6b58c21d788c9819b3b778a1e3d0e))
- **players:** load names from txt file without lag ([851454d](https://github.com/orazchollaev/invictus-tournament-maker/commit/851454da12f90ee8ae005f25ef6aea062b1cc6e4))

### 🔧 Maintenance

- **gradle:** bump gradle version ([569c735](https://github.com/orazchollaev/invictus-tournament-maker/commit/569c73524f09ad4e97dd760c07b2560be3d56574))

## [2.8.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.8.0...v2.8.1) (2026-09-13)

### 🐛 Bug Fixes

- **music:** guard against a missing \ on init ([c1fce09](https://github.com/orazchollaev/invictus-tournament-maker/commit/c1fce09df447587256a35ee0afe6deaf88b23894))

## [2.8.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.7.0...v2.8.0) (2026-09-13)

### 🚀 New Features

- add new manager mode ([ffdbdff](https://github.com/orazchollaev/invictus-tournament-maker/commit/ffdbdff2e97b65bf91a53185165078f71787c126))
- **coach:** add managers with formation, play style and rating ([6db1038](https://github.com/orazchollaev/invictus-tournament-maker/commit/6db10388d36306166388f0e31a407e6087f00f69))
- **engine:** play a managed match forward, minute by minute ([71758e7](https://github.com/orazchollaev/invictus-tournament-maker/commit/71758e77fa6b4b871ed41b812eda162cb9179b76))
- **manager:** auto-pick the best starting XI when taking charge of a team ([a4e2aa6](https://github.com/orazchollaev/invictus-tournament-maker/commit/a4e2aa6d84ea7af8852dcca6ccef4775af227751))
- **manager:** manage your own matches, live ([de2b45e](https://github.com/orazchollaev/invictus-tournament-maker/commit/de2b45ed5e1db29b8695ca5764834b8efa0abe81))
- **manager:** realistic starting XI picker with injury/suspension gating ([f66fbde](https://github.com/orazchollaev/invictus-tournament-maker/commit/f66fbdedff14b46b891ee4edc92feb25ae405d07))
- **manager:** take charge of one team for a whole season ([801353a](https://github.com/orazchollaev/invictus-tournament-maker/commit/801353ae186c9b806bb1b5472eb0c22eb96a1774))
- **music:** background music with your own tracks ([293d576](https://github.com/orazchollaev/invictus-tournament-maker/commit/293d5764ac1a2c53f248114cf6e4397277687f6c))
- **music:** switch built-in theme track to ogg ([61cf055](https://github.com/orazchollaev/invictus-tournament-maker/commit/61cf0556b40b0a255c56f0230d8a77510f5f0229))
- **settings:** split music into its own settings section ([0531ff8](https://github.com/orazchollaev/invictus-tournament-maker/commit/0531ff8c08082d3eb4ebb8d33baeead4904f3c76))

### 🐛 Bug Fixes

- **engine:** send off a player on a second yellow in a live-managed match ([1631d49](https://github.com/orazchollaev/invictus-tournament-maker/commit/1631d49f35e19bd0fda72c64dfb4d73427614216))
- **music:** cancel pending gesture retry when playback stops ([25acc4e](https://github.com/orazchollaev/invictus-tournament-maker/commit/25acc4e7b50bc4956ff0b48fef503f41527cba41))
- **music:** wait for persisted state before deciding to autoplay ([340241a](https://github.com/orazchollaev/invictus-tournament-maker/commit/340241a45079c44be9df614d347f77e6a3484004))

### 🔧 Maintenance

- **i18n:** add missing coach, manager, and music translations to all locales ([8aafdc6](https://github.com/orazchollaev/invictus-tournament-maker/commit/8aafdc6b250d44b2b8f99a1a5f7e6270bae0efbe))

### 📚 Documentation

- list the music module alongside the others ([fccdb40](https://github.com/orazchollaev/invictus-tournament-maker/commit/fccdb40aa9ec551573a7c106d372e28734fae4a6))

## [2.7.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.6.1...v2.7.0) (2026-09-12)

### 🚀 New Features

- **engine:** add realistic shot variance, xG/big chances/offsides, and substitutions ([f581920](https://github.com/orazchollaev/invictus-tournament-maker/commit/f581920a59eb53cd535c8b6d457fbbfab2f7c575))
- **engine:** raise score cap dynamically for lopsided matches ([9ca9989](https://github.com/orazchollaev/invictus-tournament-maker/commit/9ca99898f22a78530bff417005f918a6dfc99e5d))
- **players:** add bulk Generate Players with editable name pool ([52a9741](https://github.com/orazchollaev/invictus-tournament-maker/commit/52a9741b5d9b22e1ffe46abc5d6a2ab35601d706))
- **players:** add fill-all-understaffed-teams option to Generate Players, with i18n ([9a853d6](https://github.com/orazchollaev/invictus-tournament-maker/commit/9a853d67d6df248338c7dd232dcb3f4d9d792ff2))
- remove team limit and increase max tier count to 10 ([f42e3fd](https://github.com/orazchollaev/invictus-tournament-maker/commit/f42e3fdb22ea5801e3a7367c03a66ee8d392565c))
- **tournament:** add season switcher and icon-only back buttons to detail pages ([49ec64a](https://github.com/orazchollaev/invictus-tournament-maker/commit/49ec64a919517147f94504aa8d22e4711786b6a4))

### 🐛 Bug Fixes

- **engine:** strip reactivity from stats-worker jobs to fix DataCloneError ([020d818](https://github.com/orazchollaev/invictus-tournament-maker/commit/020d81848583ab27aa719caad5bb88d61faf4335))
- **lineup:** fill empty slots from the bench ([63f8b83](https://github.com/orazchollaev/invictus-tournament-maker/commit/63f8b83e764db40ae783dfe2ec8edf929bcef7e6))
- **match-stats:** send off on a second yellow, and close the injury-modal gap ([36a8dcc](https://github.com/orazchollaev/invictus-tournament-maker/commit/36a8dccee319294760f37792314e57f098587252))
- **match-stats:** switch live match to a side drawer and fix event-list scroll direction ([8025d57](https://github.com/orazchollaev/invictus-tournament-maker/commit/8025d57be07c9aa8d70b216052cd1e952ceeaafd))
- **subs:** draw substitutes from the whole bench ([bfee3cd](https://github.com/orazchollaev/invictus-tournament-maker/commit/bfee3cd1c427a28854bbdffcce35b190efcec040))
- **ui:** shrink live match modal text on very narrow screens ([0f6fcd8](https://github.com/orazchollaev/invictus-tournament-maker/commit/0f6fcd82ffc5e3335687b78d3dba94db6ae0fbdf))

### 🔧 Maintenance

- **gradle:** bump gradle version ([94b3eca](https://github.com/orazchollaev/invictus-tournament-maker/commit/94b3ecaa70d77742784d63eb98743cd7dc2cd357))

### 🎨 Styles

- drop left-border rail accents and fix match report header stacking ([d10c138](https://github.com/orazchollaev/invictus-tournament-maker/commit/d10c138a8d6410f0179a288ef51b17fae8558a11))
- fix small style issues ([7bb4296](https://github.com/orazchollaev/invictus-tournament-maker/commit/7bb429636d6fa467e320144e8715e6ec8fbfd1d1))

## [2.6.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.6.0...v2.6.1) (2026-09-09)

### 🚀 New Features

- add new red card system ([7a77f92](https://github.com/orazchollaev/invictus-tournament-maker/commit/7a77f92f5eb7371e11558b8b68c2816528b454ed))

## [2.6.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.5.2...v2.6.0) (2026-09-07)

### 🚀 New Features

- **match:** add live match event type filter and show newest events first ([d5fe310](https://github.com/orazchollaev/invictus-tournament-maker/commit/d5fe3101ebc905b9478b8c25f5b89da350ab0440))
- **settings:** add auto-advance toggle for fixture stage simulation ([a894b1c](https://github.com/orazchollaev/invictus-tournament-maker/commit/a894b1c4a1e61b57ccd71c3265fa258db1acf2fb))
- **teams:** add half-star team rating display ([4d21ad6](https://github.com/orazchollaev/invictus-tournament-maker/commit/4d21ad6feb65bf1e4e6aeb832cd10e894ec0434b))
- **tournament:** add a 0.5x league format that halves the round-robin schedule ([c1306bd](https://github.com/orazchollaev/invictus-tournament-maker/commit/c1306bdc9e64fa107d3eff541b3a58b63a6c3a43))
- **tournament:** always show bracket and stats tabs and move playoff actions to the header ([a9e5e07](https://github.com/orazchollaev/invictus-tournament-maker/commit/a9e5e07d6201c81f811073802255d773ab4b7cf6))
- **tournament:** raise max team cap to 1000 ([3ff71d2](https://github.com/orazchollaev/invictus-tournament-maker/commit/3ff71d24e5f3775073272c4bf84c92cd15b04307))
- **tournament:** split groups/league fixtures into their own tabs and compact the tab bar ([40f6b88](https://github.com/orazchollaev/invictus-tournament-maker/commit/40f6b88f0b05d1237802a0ebf7a269a706a1f6bd))
- **tournament:** unify fixtures into one panel with a stage picker for every format ([eb72a31](https://github.com/orazchollaev/invictus-tournament-maker/commit/eb72a31ba4bc6d356eb18a5cf888f9077ecdf30e))

### 🐛 Bug Fixes

- **samples:** fix uefa samples ([06cb6a2](https://github.com/orazchollaev/invictus-tournament-maker/commit/06cb6a2bb4cc41cb45773573573e4bedc25435d2))
- **ui:** wrap history swiper in a card and switch season filter to a native select ([f7131fe](https://github.com/orazchollaev/invictus-tournament-maker/commit/f7131fee75827792ad5a72b7db9c44b7de31beab))

### 🔧 Maintenance

- **gradle:** bump gradle version ([2003826](https://github.com/orazchollaev/invictus-tournament-maker/commit/200382686bcf0b3bca0722f6317ba10bd3110056))
- **i18n:** add strings for the half league format and live event filter ([6303630](https://github.com/orazchollaev/invictus-tournament-maker/commit/6303630994bc056e3cfe6eb7808b6b5b866b2934))
- **i18n:** add strings for the unified fixtures panel and locked tabs ([1822735](https://github.com/orazchollaev/invictus-tournament-maker/commit/1822735c6dab4c2c4e1666eb57da2815ff867426))
- **i18n:** translate the new fixtures/locked-tab strings into every remaining locale ([d777096](https://github.com/orazchollaev/invictus-tournament-maker/commit/d777096c844db542eed35e0206079c3636554c66))
- **tsbuild:** fix tsbuild ([92765a0](https://github.com/orazchollaev/invictus-tournament-maker/commit/92765a0ffbd3201888ffd61ff3de916539282863))

### 🎨 Styles

- **fixtures:** polish league and bracket fixture rows to match the group fixture card style ([f2a9292](https://github.com/orazchollaev/invictus-tournament-maker/commit/f2a9292b77f3382af2bf2cb94ab094a9a0f316b7))
- **layout:** lighten iOS tab bar background and boost blur ([9715129](https://github.com/orazchollaev/invictus-tournament-maker/commit/97151299e80036bb7fbe84e9a645040d70db365e))
- **tables:** redesign standings and participants tables with a flush, borderless look ([90bfaf3](https://github.com/orazchollaev/invictus-tournament-maker/commit/90bfaf3b16a4eb2f8fab336db748e5f36d220bed))

## [2.5.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.5.1...v2.5.2) (2026-09-02)

### 🐛 Bug Fixes

- **examples:** fixed england and scotland teams flags ([c56f392](https://github.com/orazchollaev/invictus-tournament-maker/commit/c56f3922cf8158ca8056295a501cd5b1e1e1781a))

### 🔧 Maintenance

- **gradle:** bump gradle version ([df18ebb](https://github.com/orazchollaev/invictus-tournament-maker/commit/df18ebb609caceacf46a9e18b7e6087460b0392e))

## [2.5.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.5.0...v2.5.1) (2026-09-02)

### 🐛 Bug Fixes

- **android:** resolve Play Console compliance and build optimization issues ([154da42](https://github.com/orazchollaev/invictus-tournament-maker/commit/154da4281cb546ebf1ea3a23844b084457afaafb))
- **samples:** use flag field for UEFA competition teams ([af6864a](https://github.com/orazchollaev/invictus-tournament-maker/commit/af6864ad97622e815f9b969af0ce440a1d8f1286))

### 🔧 Maintenance

- **gradle:** bump gradle version ([1eee567](https://github.com/orazchollaev/invictus-tournament-maker/commit/1eee567b0f737e13b0d1c0dc0425c5dc6891c571))

## [2.5.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.4.0...v2.5.0) (2026-09-02)

### 🚀 New Features

- **nav:** hide the bottom nav on detail pages ([383f7e2](https://github.com/orazchollaev/invictus-tournament-maker/commit/383f7e2efdba3a52aab73bf17eb1535c37808961))
- **samples:** add 2026/27 UEFA competition teams ([6bf2e70](https://github.com/orazchollaev/invictus-tournament-maker/commit/6bf2e70c82f2ce96ec8555b222f99cb0ea534024))

### 🐛 Bug Fixes

- **bracket:** fill the tab panel instead of a clamped height ([4994732](https://github.com/orazchollaev/invictus-tournament-maker/commit/4994732a2557191597ff403e9025083e6b53d33e))

### ♻️ Refactoring

- **tabs:** give tab surfaces a static height, drop swiper autoHeight ([8b6ed1b](https://github.com/orazchollaev/invictus-tournament-maker/commit/8b6ed1b14c99120a8e65fcb56f9f012f2d03b102))

## [2.4.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.3.0...v2.4.0) (2026-08-30)

### 🚀 New Features

- **analytics:** log design language changes ([789fc7c](https://github.com/orazchollaev/invictus-tournament-maker/commit/789fc7cbc25c45943bff06ff940a9c9fcb62a61b))
- **match:** add live match playback with extra time and real shootouts ([10e6a2d](https://github.com/orazchollaev/invictus-tournament-maker/commit/10e6a2d8b941d25697cafad25c80cf0b270c0a57))
- **ui:** add AppSheet and move the match modals onto it ([df7f1aa](https://github.com/orazchollaev/invictus-tournament-maker/commit/df7f1aa9373655a1dbc62f671b087cfece5f3db6))
- **ui:** add iOS/Material design language setting ([62162a4](https://github.com/orazchollaev/invictus-tournament-maker/commit/62162a42f96efb64bab339df37c7b627da299d10))

### 🐛 Bug Fixes

- **teams:** restore the flag set after the utils move ([d26bdce](https://github.com/orazchollaev/invictus-tournament-maker/commit/d26bdcee7454aad202c8f24f414cfea2b2cbcdba))
- **ui:** align ios/android design language across checkboxes, config buttons, color picker ([124e5cd](https://github.com/orazchollaev/invictus-tournament-maker/commit/124e5cdc2bf0f11fb7f864c6c8305b7ee2419426))
- **ui:** give the team power slider its Material thumb back ([f29fe74](https://github.com/orazchollaev/invictus-tournament-maker/commit/f29fe7481ea260955ed5fe0e1059198e1ace84ec))
- **ui:** size BtnGroup md icon-only buttons correctly ([0302630](https://github.com/orazchollaev/invictus-tournament-maker/commit/03026301916aede44362164ddbe72ee0c5757de3))

### ♻️ Refactoring

- **bracket:** extract the connector column, drop the size rule ([f3ddff3](https://github.com/orazchollaev/invictus-tournament-maker/commit/f3ddff3d2bf7e4ccbc36671ee151e9b1fb8b84ba))
- give every components folder a barrel and use it ([f8547cc](https://github.com/orazchollaev/invictus-tournament-maker/commit/f8547cce665a4f7dada12acbc416a671483dd8d8))
- move stray module files into the canonical skeleton ([ff8fc5a](https://github.com/orazchollaev/invictus-tournament-maker/commit/ff8fc5a81364f7d67d07fbaa108daa16fb1efe8e))
- replace deep relative imports with the @/ alias ([08708d3](https://github.com/orazchollaev/invictus-tournament-maker/commit/08708d3d266e64dea344932ee10e76425770fb37))
- **style:** name the shared stylesheets after their folders ([ae70891](https://github.com/orazchollaev/invictus-tournament-maker/commit/ae708912f1bd7814d0a296b150b831fdd9bc5185))
- **tournament:** build the detail phase tabs on AppTabs ([51e3fa3](https://github.com/orazchollaev/invictus-tournament-maker/commit/51e3fa34f63671fb76d29e94939fb1278fbbc329))
- **tournament:** one group config modal instead of two ([ebaefb2](https://github.com/orazchollaev/invictus-tournament-maker/commit/ebaefb299599aa63be9e16834990c53cda71f0ae))
- **tournament:** one Swiss config modal instead of two ([1379817](https://github.com/orazchollaev/invictus-tournament-maker/commit/13798174224475104ce16bfa1c7920651d321435))
- **tournament:** share the scoring and tiebreaker cards ([09701c6](https://github.com/orazchollaev/invictus-tournament-maker/commit/09701c60188a6df986dc54635d2683a05bef6362))
- **tournament:** split the create page into draft and submit ([fd72705](https://github.com/orazchollaev/invictus-tournament-maker/commit/fd72705249dfdf92ea9d118e3d4a8703b4ede8f7))
- **ui:** fold the players pickers back into the design system ([0193bf5](https://github.com/orazchollaev/invictus-tournament-maker/commit/0193bf514796461e76b53152e481175698473c58))
- **ui:** prefix every design-system component with App ([3b17672](https://github.com/orazchollaev/invictus-tournament-maker/commit/3b17672885c19211ee94762c1ffc11574a23dec8))

### 🔧 Maintenance

- **gradle:** bump gradle version ([2bc876e](https://github.com/orazchollaev/invictus-tournament-maker/commit/2bc876e40e0fa9fff8083a5f80a6fbb61d90b0dd))
- **lint:** add structural rules for imports, casing and file size ([5ffc6d0](https://github.com/orazchollaev/invictus-tournament-maker/commit/5ffc6d01c14a128f3688d283ebcb1ff26b826229))
- **lint:** measure component size per block, not per file ([cd9d8e0](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd9d8e0877559e20f8ea847855087e0ba0d78f84))

### 📚 Documentation

- add CLAUDE.md and architecture guide ([73b55f2](https://github.com/orazchollaev/invictus-tournament-maker/commit/73b55f2a4fb98fa203620279f20f05aeb3df8983))
- record the container choice and barrel style ([437ccd5](https://github.com/orazchollaev/invictus-tournament-maker/commit/437ccd58a53d9e246d795e85ebf481a32dec6ae9))

### ✅ Tests

- **tournament:** cover the crud and bracket store slices ([b52a53f](https://github.com/orazchollaev/invictus-tournament-maker/commit/b52a53fc061cd31df303ef7717750ba212ba8238))
- **tournament:** cover the store helpers and the scoring slice ([99d0e04](https://github.com/orazchollaev/invictus-tournament-maker/commit/99d0e04ab07c0a29343f1a0cc7df50d9ff9480b9))

## [2.3.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.2.0...v2.3.0) (2026-08-28)

### 🚀 New Features

- **i18n:** add the new keys and fill the gaps in all 15 locales ([54846f1](https://github.com/orazchollaev/invictus-tournament-maker/commit/54846f1a0e288c1e3dd64dfa1aa657b67a908e19))
- **i18n:** added thai, vietnamien, polska, korean and indian languages ([41fd064](https://github.com/orazchollaev/invictus-tournament-maker/commit/41fd064e712df3d1f3588890b5a859d981bbe925))
- **i18n:** localise engine labels and drop hardcoded English from the UI ([22eaba3](https://github.com/orazchollaev/invictus-tournament-maker/commit/22eaba3f3bf380d4111c87412ac2d9872ea9b1a8))
- **sim:** apply the form factor to knockout, third place and Monte Carlo ([578b76c](https://github.com/orazchollaev/invictus-tournament-maker/commit/578b76cbca5c68eae1c28fd01a21820519dbf7af))
- **tournament:** added swiss system ([b512ba1](https://github.com/orazchollaev/invictus-tournament-maker/commit/b512ba116355b31f5c58ad0123e1d94f93712679))

### 🐛 Bug Fixes

- **bracket:** clear both third-place legs and apply form on knockout sim ([5f60946](https://github.com/orazchollaev/invictus-tournament-maker/commit/5f60946f6a380f314a307e02d9738da3515029c1))
- **bracket:** spread byes across the tree in drawn brackets ([fd0319b](https://github.com/orazchollaev/invictus-tournament-maker/commit/fd0319be8fb936e49cc70cf11d87cc31e548119b))
- **playoff:** apply point deductions when seeding from groups ([e9bc311](https://github.com/orazchollaev/invictus-tournament-maker/commit/e9bc3111abd416f7d8feae978e7ce5920da21b00))
- **sim:** make shock results symmetric and refresh stale team lookup ([cd2e33b](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd2e33b2065d337d8dd783561c6044d9ae381511))
- **standings:** count loss points in the head-to-head tiebreak ([f7961ce](https://github.com/orazchollaev/invictus-tournament-maker/commit/f7961cec03eb4946e59a29ffbf6d109b7cf81c9e))
- **tournament:** show draw ceremony for swiss new season ([3ac3e1a](https://github.com/orazchollaev/invictus-tournament-maker/commit/3ac3e1a9ca8ece8f0d42e45a17de9eed7d9b0788))

### ♻️ Refactoring

- **standings:** share one column definition between group and league tables ([059033e](https://github.com/orazchollaev/invictus-tournament-maker/commit/059033e9a90e6c6c8a862d91424419c93873a3a4))
- **tournament:** split components into feature subfolders ([fde7b35](https://github.com/orazchollaev/invictus-tournament-maker/commit/fde7b350cdcf1791e620b8a8c9a31bab3686e5d6))
- **ui:** unify inline empty states behind one shared style ([5c3d64b](https://github.com/orazchollaev/invictus-tournament-maker/commit/5c3d64b6d29e44c1183d92a97b49f8d6678c3fc4))

### 🔧 Maintenance

- add .freebuff to .gitignore and untrack it ([a234dd1](https://github.com/orazchollaev/invictus-tournament-maker/commit/a234dd176d1832716c58e9b71f6bc8abde9bd39d))
- **deps:** ts version downgrade ([fe994da](https://github.com/orazchollaev/invictus-tournament-maker/commit/fe994da6bd469c61ed214ff2a43787bf22e99259))
- **gradle:** update gradle version ([c08ae59](https://github.com/orazchollaev/invictus-tournament-maker/commit/c08ae592b25ce36349ea757841580833a0f5eda6))
- **lint:** exclude android/ from eslint and prettier ([1d767ad](https://github.com/orazchollaev/invictus-tournament-maker/commit/1d767ad3fcf6c99068a21d0504f813c7bb92188a))

### 📚 Documentation

- **i18n:** note Swiss format is Champions League–style, not true Swiss ([f902144](https://github.com/orazchollaev/invictus-tournament-maker/commit/f902144695ecdcd372439b505740868fb3401be4))

### 🎨 Styles

- **draw-ceremony:** distinct board layouts per format + refined paper unfold ([2b427c1](https://github.com/orazchollaev/invictus-tournament-maker/commit/2b427c1455432a2e0154853773ac39320c955103))
- fix settings card body paddings ([c574f9a](https://github.com/orazchollaev/invictus-tournament-maker/commit/c574f9ac40cde9c1eb120ca3a079db9110fc86d7))
- **fixture:** unify bracket fixture rows with group/league ([96b4555](https://github.com/orazchollaev/invictus-tournament-maker/commit/96b45559685f89d82fc2fbaf5653161301cc9495))
- **league:** tidy matchday nav layout ([a063e4a](https://github.com/orazchollaev/invictus-tournament-maker/commit/a063e4ac50c7d679a7e015cf0f4ec3942ea87b4d))
- resolved small desktop style issues ([50104cc](https://github.com/orazchollaev/invictus-tournament-maker/commit/50104ccc95a1e74e510ae5da0a97ae52bb52d6e1))
- **ui:** grow small tap targets and add tap and draw-slip tokens ([79e7054](https://github.com/orazchollaev/invictus-tournament-maker/commit/79e7054d59500903851398fb465a83183147f610))

## [2.2.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.1.0...v2.2.0) (2026-08-23)

### 🚀 New Features

- **engine:** add match event and stats generation ([e8df876](https://github.com/orazchollaev/invictus-tournament-maker/commit/e8df876f7322c74d072c4f76ed79f5a0f099547b))
- **examples:** add invictus league dataset with squads ([8b90d00](https://github.com/orazchollaev/invictus-tournament-maker/commit/8b90d00ea86c5ba3d75aa60ce6ccb859e82d886a))
- **history:** add all-time players tab ([ec23750](https://github.com/orazchollaev/invictus-tournament-maker/commit/ec2375081dc2f4d62a361d9ab4f626903105b382))
- **i18n:** add aggregate and penalties tab strings ([093ad01](https://github.com/orazchollaev/invictus-tournament-maker/commit/093ad015827c0ccd451066020df288dfb783f0b2))
- **i18n:** add match report and player stats strings ([f7a37a0](https://github.com/orazchollaev/invictus-tournament-maker/commit/f7a37a01c7c933034c7ecfa1fc5347f8c18f94a9))
- **match-stats:** add match report modal ([10d0ad4](https://github.com/orazchollaev/invictus-tournament-maker/commit/10d0ad4c956037b2191e80cb8c59b7a62079bd7f))
- **match-stats:** open report from match rows ([4061165](https://github.com/orazchollaev/invictus-tournament-maker/commit/4061165f0ffb9543f37ed224e6bd3c7077801904))
- **players:** add player detail page ([81032e4](https://github.com/orazchollaev/invictus-tournament-maker/commit/81032e41d4b6401b6a41de96092d93b9e63e1884))
- **players:** add shirt number and uid ids ([555faee](https://github.com/orazchollaev/invictus-tournament-maker/commit/555faeeb02b6875691c2aa015102d4c03fd3ea6b))
- **players:** avatar shows shirt number, fallback initial ([6407947](https://github.com/orazchollaev/invictus-tournament-maker/commit/640794739a05440968e4ba621b58fb36e07663f6))
- **players:** number picker modal for shirt number ([ad25432](https://github.com/orazchollaev/invictus-tournament-maker/commit/ad254326f6f0308aaca2fdb805b60e30d5d49d4d))
- **stats:** split stats tab into team and player ([1f545fd](https://github.com/orazchollaev/invictus-tournament-maker/commit/1f545fde75abaa683fa89982f7730881dfb42f72))
- **tournament:** generate match stats on every result ([ffe2fcb](https://github.com/orazchollaev/invictus-tournament-maker/commit/ffe2fcb9cbce3138a273736b4937cca05d5e355b))
- **ui:** add AppStatBar comparison bar ([481b4c4](https://github.com/orazchollaev/invictus-tournament-maker/commit/481b4c46897b1f9e33ebe24bae637e3f32d18247))

### 🐛 Bug Fixes

- **fixtures:** redesign two-legged tie card for narrow screens ([5d59ee8](https://github.com/orazchollaev/invictus-tournament-maker/commit/5d59ee8063ca61139f8dd41815baa348ecab8b65))
- **settings:** clear stale players when import backup lacks players section ([8d942a9](https://github.com/orazchollaev/invictus-tournament-maker/commit/8d942a91aae364123503f6b98d2c655b30a56dd8))
- **teams:** use uid instead of timestamp for team ids ([5932a04](https://github.com/orazchollaev/invictus-tournament-maker/commit/5932a0451a86d8877b3ebe65fc127a7c3e68e183))

### ♻️ Refactoring

- **teams:** swiper tabs on team detail page, drop card wrappers and color-wash overlay ([74260ae](https://github.com/orazchollaev/invictus-tournament-maker/commit/74260ae8039e9e5ae54f9266363ce5f5cbe9eb74))

### 🔧 Maintenance

- **gradle:** change gradle version ([dea48c1](https://github.com/orazchollaev/invictus-tournament-maker/commit/dea48c188f5bdd8c14ac130e3aa7afa10c09d92e))
- **release-it:** change config ([6a9c089](https://github.com/orazchollaev/invictus-tournament-maker/commit/6a9c089c75ec2f0cc993ca013e7132aadc2a51e1))

### 📚 Documentation

- player match events design spec ([3778d53](https://github.com/orazchollaev/invictus-tournament-maker/commit/3778d53fbb1be8b947831679ac88ac4058c3e170))

### 🎨 Styles

- **match-stats:** enlarge team names in report header ([9254954](https://github.com/orazchollaev/invictus-tournament-maker/commit/9254954c973dabd73fa45e76214a4381ae294c04))

### ✅ Tests

- **engine:** cover match event engine ([9b94a0c](https://github.com/orazchollaev/invictus-tournament-maker/commit/9b94a0c00b8a0a8c827e5553f3083116f7cde25d))

# [2.1.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v2.0.0...v2.1.0) (2026-08-18)

### Features

- **flags:** add scotland flag ([4089782](https://github.com/orazchollaev/invictus-tournament-maker/commit/4089782d70d257fe26d2b7c1a5bb891f904e87d5))
- **langs:** add arabic language and expand translations ([4bfac45](https://github.com/orazchollaev/invictus-tournament-maker/commit/4bfac45d01b0dde9ade32d7ffa83ab92883d9703))
- **langs:** add deutsch language and french language ([d57cd90](https://github.com/orazchollaev/invictus-tournament-maker/commit/d57cd901fe3d632f66c19f0e3ecf776de4ac57e3))
- **players:** add new players system ([df7fec9](https://github.com/orazchollaev/invictus-tournament-maker/commit/df7fec963729313b92070c2823dfa3514ad98ed0))
- **players:** include players in backup export/import and clear on dataset switch/clear ([3b6a333](https://github.com/orazchollaev/invictus-tournament-maker/commit/3b6a3331c350cd4da24baaae37a4770cbadeba6f))
- **storage:** migrate persisted state from localStorage to IndexedDB ([918bd46](https://github.com/orazchollaev/invictus-tournament-maker/commit/918bd467210e9184ffa7471512204542dea2ca3e))
- **teams:** increase max teams from 128 to 256 ([2faeb79](https://github.com/orazchollaev/invictus-tournament-maker/commit/2faeb79b992fcebd7063ae21424ed9ea2d7821b3))
- **teams:** unified crest picker (flag/url/gallery) + wire image everywhere ([02d6698](https://github.com/orazchollaev/invictus-tournament-maker/commit/02d66981ca046d1ed7db2d1cacf5cd05ab0f5739))
- **ui:** add sort/search filter to tournaments and history ([4f7a8c2](https://github.com/orazchollaev/invictus-tournament-maker/commit/4f7a8c2c7344bebf4a819ea649ad4624914e4880))

# [2.0.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.21.0...v2.0.0) (2026-08-14)

### Bug Fixes

- **analytics:** use correct FirebaseAnalytics plugin method names ([a3b2e1a](https://github.com/orazchollaev/invictus-tournament-maker/commit/a3b2e1a37e5f1b9c3093cde31d8e0241f1a3cadc))
- **league-playoff:** leg mode config, seeding, playoff button position ([820f65e](https://github.com/orazchollaev/invictus-tournament-maker/commit/820f65ed2b084ba38414a421116ce43e90012513))
- **league/play-off:** position of the start play off button fixed ([4f81c9b](https://github.com/orazchollaev/invictus-tournament-maker/commit/4f81c9b868c31b51afd67ce9d06a07b06d04b688))

### Features

- **settings:** update settings categories and content ([bfab736](https://github.com/orazchollaev/invictus-tournament-maker/commit/bfab73636dc5582c410a6551371fe990bb06b7a3))
- **teams:** add sort filter to the teams page ([5f647ae](https://github.com/orazchollaev/invictus-tournament-maker/commit/5f647ae5bdff79864657bb6ceb6d5953c5a439ef))
- **tournament:** fix league playoff draw seeding, leg-mode persistence, 3rd-place double-leg, and gradual sim ([61463f3](https://github.com/orazchollaev/invictus-tournament-maker/commit/61463f310d00b17cef323a5eba0cab7058431ce2))
- **tournament:** fullscreen team selector modal ([dce6c69](https://github.com/orazchollaev/invictus-tournament-maker/commit/dce6c69b551725fb1832611dc1ccfc91bec29d08))
- **tournament:** per-round knockout leg mode (r64…final, 3rd place) ([843ee7f](https://github.com/orazchollaev/invictus-tournament-maker/commit/843ee7fe00e8a35f7be50c9079f0ecbb88da4693))
- **tournament:** split group draw from playoff seeding, fix group round persistence ([2fdcf97](https://github.com/orazchollaev/invictus-tournament-maker/commit/2fdcf97c5de1536074e66b652b3f79e5a49a7cd0))

# [1.21.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.20.0...v1.21.0) (2026-08-12)

### Bug Fixes

- fixture tie card layout fixed ([ef27263](https://github.com/orazchollaev/invictus-tournament-maker/commit/ef272636d0eab2a787664ff5b5a67f8b72197efd))
- **league-knockout:** remove enable play off toggle ([1ac747b](https://github.com/orazchollaev/invictus-tournament-maker/commit/1ac747b4039580fe581b0afaba6f89ed029aeaec))

### Features

- **about:** add about section to the project ([b30b67d](https://github.com/orazchollaev/invictus-tournament-maker/commit/b30b67db6d6eda0b55851bcdf03adeb67a368b97))
- **analytics:** integrate Firebase Analytics via Capacitor ([2416cef](https://github.com/orazchollaev/invictus-tournament-maker/commit/2416cef432b8676eec0aeb0ec3cb6aeaafe205f0))
- **league:** new league ui and fix small bugs ([175be76](https://github.com/orazchollaev/invictus-tournament-maker/commit/175be76f1479da1151088bc599c1cbbd7d9d4151))
- **tournament:** config-modal restructure for create/settings forms ([877b5a1](https://github.com/orazchollaev/invictus-tournament-maker/commit/877b5a1f21b43b5d0f32633e52c55b082b59d5ea))

# [1.20.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.19.0...v1.20.0) (2026-08-10)

### Bug Fixes

- some small bugs resolved ([9058738](https://github.com/orazchollaev/invictus-tournament-maker/commit/90587380ba1b73d99f8684d0a1be0fdcba64b264))

# [1.19.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.18.1...v1.19.0) (2026-08-08)

### Bug Fixes

- **match-score:** don't commit result until Save is pressed on Simulate ([fdcc25c](https://github.com/orazchollaev/invictus-tournament-maker/commit/fdcc25cb41874413f038a5efb52031388f3bb521))

### Features

- new score edit system ([3841dce](https://github.com/orazchollaev/invictus-tournament-maker/commit/3841dce583dbc209ce65520830e4f88cb2b6690a))

## [1.18.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.18.0...v1.18.1) (2026-08-07)

### Bug Fixes

- **bracket:** capture full scroll size in PNG export instead of clipped mobile viewport ([77fb1ec](https://github.com/orazchollaev/invictus-tournament-maker/commit/77fb1eccd5363455e92c33a6e8ca22c1b3842d20))
- **settings:** share JSON export natively on mobile instead of dead <a download> ([6714050](https://github.com/orazchollaev/invictus-tournament-maker/commit/6714050af30b33d7986da7f3c96907ea02cc265b))
- **swiper:** detect slide settle via scroll instead of dead cssMode transitionend event ([e61adca](https://github.com/orazchollaev/invictus-tournament-maker/commit/e61adca6b4c69092df51bd4eb669adf79d539284))

# [1.18.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.17.2...v1.18.0) (2026-08-07)

### Bug Fixes

- add space to hint box in settings draw method section ([bf034df](https://github.com/orazchollaev/invictus-tournament-maker/commit/bf034df37a1dbf22dadc312de6bc36bfa35f3a1d))
- bracket zoom fixed for mobile ux ([7198ce3](https://github.com/orazchollaev/invictus-tournament-maker/commit/7198ce3e4ce639fdedb47f4010c5c9566b5c0e1f))
- **bracket:** fix native share/export not working on Android ([2cbb3f8](https://github.com/orazchollaev/invictus-tournament-maker/commit/2cbb3f86f88a254c22083f63beb442a211ed48fd))
- **tabs:** fix swiper tab content desync on jump/rapid-click/list-change ([711f951](https://github.com/orazchollaev/invictus-tournament-maker/commit/711f9511dca8d360ca59fb223b8db2aa4885a631))

### Features

- **bracket:** add double-tap-to-zoom on mobile ([e3a4f9a](https://github.com/orazchollaev/invictus-tournament-maker/commit/e3a4f9a7e923af2fcfa8fc2315ea634348b58787))
- **bracket:** mobile zoom hint + classic layout on small screens ([a625e34](https://github.com/orazchollaev/invictus-tournament-maker/commit/a625e34ab7dd2b3c922bbe40466fa48f171a4f8b))
- **settings:** add primary color picker in general settings ([b7ded1d](https://github.com/orazchollaev/invictus-tournament-maker/commit/b7ded1d9fa015af50d3fb640c7000178257c57e3))

## [1.17.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.17.1...v1.17.2) (2026-08-04)

### Bug Fixes

- **modal:** pad drawer footer for safe-area bottom in ([ee17d77](https://github.com/orazchollaev/invictus-tournament-maker/commit/ee17d773c12c19511ac52999f6540702af907f4c))

## [1.17.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.17.0...v1.17.1) (2026-08-04)

### Bug Fixes

- add no swiping to participants table ([5018dcb](https://github.com/orazchollaev/invictus-tournament-maker/commit/5018dcbce3b9229d2c60e15476fbd4b517433a11))
- **group-draw:** manual group draw height fixed ([2a12415](https://github.com/orazchollaev/invictus-tournament-maker/commit/2a124153302ba292337ecc101f0ea1f8327be11d))
- **league:** show team names in fixture rows ([243cbc9](https://github.com/orazchollaev/invictus-tournament-maker/commit/243cbc9227c458d4a7e7e6f4e5511a13700054a8))

### Features

- **settings:** add special thanks line under changelog ([0f24ca8](https://github.com/orazchollaev/invictus-tournament-maker/commit/0f24ca8b44681c19143f87d9cd4c3556b1c57783))

### Performance Improvements

- **bracket:** better performance for bracket ([ba7e816](https://github.com/orazchollaev/invictus-tournament-maker/commit/ba7e816b529ee51e8879634d5c3cbdff7d5e5a24))
- **swipe:** better performance for swipe tabs ([86da1d4](https://github.com/orazchollaev/invictus-tournament-maker/commit/86da1d4797921402ecc38a5b9b3cb1f86512a31c))

# [1.17.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.16.0...v1.17.0) (2026-08-03)

### Bug Fixes

- **mobile:** keep content clear of the Android navigation bar ([460c376](https://github.com/orazchollaev/invictus-tournament-maker/commit/460c37684944d85005cd8156da4b9a605f46f29a))

### Features

- **langs:** added endonesian language ([2c2bb89](https://github.com/orazchollaev/invictus-tournament-maker/commit/2c2bb89434141fd7582aaf88d2b653246a97e5f8))
- **nav:** replace mobile FAB nav with floating rounded bottom navbar ([c5d5783](https://github.com/orazchollaev/invictus-tournament-maker/commit/c5d5783021dad70205d9b4e48b3866ff021a5180))

### Performance Improvements

- **tabs:** only render the slides a swipe can reach ([28a7ad0](https://github.com/orazchollaev/invictus-tournament-maker/commit/28a7ad0880440ecea2b94964b888033cde90f9b4))

# [1.16.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.15.1...v1.16.0) (2026-08-01)

### Bug Fixes

- **history:** count each leg of a two-legged tie as its own match ([4044521](https://github.com/orazchollaev/invictus-tournament-maker/commit/4044521841e71626b7e6304a8d665f1d278583da))
- **settings:** stop the language picker overflowing on mobile ([fb42720](https://github.com/orazchollaev/invictus-tournament-maker/commit/fb427200fbd64cfb96b46aacdafd3cd6b31c182e))
- **store:** recalculate the champion whenever standings are recalculated ([2d2eead](https://github.com/orazchollaev/invictus-tournament-maker/commit/2d2eead3ca463f19f7765f337e3cb1df51bff147))

### Features

- add swipeable tabs via Swiper to detail/history pages, extract composables ([e45f0f9](https://github.com/orazchollaev/invictus-tournament-maker/commit/e45f0f965fc235fff5933286c8e4ce18ad361071))

## [1.15.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.15.0...v1.15.1) (2026-07-27)

### Bug Fixes

- mobile padding fix ([f425910](https://github.com/orazchollaev/invictus-tournament-maker/commit/f425910e05d0fd651886afe0085db52ac3b1d798))

# [1.15.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.14.0...v1.15.0) (2026-07-26)

### Bug Fixes

- **bracket:** remove mobile landscape rotate, fix pan/zoom jank via GPU layer promotion ([8e2d178](https://github.com/orazchollaev/invictus-tournament-maker/commit/8e2d1780158ad0fc5a643d890824df9c4b7e53bb))
- **build:** load fontsource font via CSS import to avoid TS side-effect import error ([1acffef](https://github.com/orazchollaev/invictus-tournament-maker/commit/1acffef205305894a4d0326fd921e23a5723f394))
- **mobile:** fix FAB exit animation and low-contrast toggle color ([dff883c](https://github.com/orazchollaev/invictus-tournament-maker/commit/dff883c8cbf8d948c64c0ddeb8b65d2915d2c2a5))
- **mobile:** small big fix for mobile production ([6ab964c](https://github.com/orazchollaev/invictus-tournament-maker/commit/6ab964cce3934a68ee753cbc131db49dbd0fb62d))
- skip vue-tsc in build, use vite build only (TS 7 incompatible) ([f19f363](https://github.com/orazchollaev/invictus-tournament-maker/commit/f19f363331377a861ec93afe7d1ce268e63f4e25))
- **team-detail:** fix small bug in match history section ([7e1af09](https://github.com/orazchollaev/invictus-tournament-maker/commit/7e1af098f1a9e27924cdbcae3319d14c1c5fe999))

### Features

- add backend-less push notifications via FCM ([801d1c7](https://github.com/orazchollaev/invictus-tournament-maker/commit/801d1c7c24374f0e8ac261b6b484e132f1ccb009))
- **mobile:** add directional slide transition for swipe navigation ([9cd062f](https://github.com/orazchollaev/invictus-tournament-maker/commit/9cd062fc83491705fe7bae20c39f0b139b021f0d))
- **mobile:** replace header/bottom-nav with floating glass FAB menu ([318fad9](https://github.com/orazchollaev/invictus-tournament-maker/commit/318fad941313efc6d574b85ff35146b04bb9366c))
- **teams:** add staggered list transition matching tournaments page ([85b795b](https://github.com/orazchollaev/invictus-tournament-maker/commit/85b795b11a3074750bcae2868ae487b2c652b220))

### Performance Improvements

- self-host IBM Plex Sans via fontsource instead of Google Fonts CDN ([4793088](https://github.com/orazchollaev/invictus-tournament-maker/commit/4793088ce69a13abaa8f2d94843b60246bc6792d))

## [1.14.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.13.0...v1.14.0) (2026-07-11)

## [1.13.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.12.0...v1.13.0) (2026-07-06)

## [1.12.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.11.0...v1.12.0) (2026-06-13)

### 🚀 New Features

- **guide:** add step-by-step 'How to Use' page ([0238c9c](https://github.com/orazchollaev/invictus-tournament-maker/commit/0238c9cec44dd224ef737e95707c35ddb8adcad4))
- **i18n:** add multi-language support for user guide ([80a598c](https://github.com/orazchollaev/invictus-tournament-maker/commit/80a598c2f497f7b9a7f82ad960b6ae55a7c126bd))
- **i18n:** add round format and league tiers translations ([6517889](https://github.com/orazchollaev/invictus-tournament-maker/commit/6517889e499cbac94b1e90d7fa4044df4f58aa2b))
- **i18n:** format selector translations added ([ebb547e](https://github.com/orazchollaev/invictus-tournament-maker/commit/ebb547ef3ecb172671598f09adeb98867ed99a48))
- **theme:** wc2026 theme overhaul — colors, fonts, bg image, header badge ([cdb06ad](https://github.com/orazchollaev/invictus-tournament-maker/commit/cdb06ad40722790705ff09091e467f42d4a2bf40))
- **tournament:** add per-season team point and power adjustments for league and group formats ([9b707a0](https://github.com/orazchollaev/invictus-tournament-maker/commit/9b707a01bc155e85549d1cb1d2ed3d702e82a90a))
- **tournament:** extend power adjustments to bracket format ([e2718b5](https://github.com/orazchollaev/invictus-tournament-maker/commit/e2718b572196bb990e24f82954307c5965ea7101))

### 🐛 Bug Fixes

- github star and settings button size ([febc23f](https://github.com/orazchollaev/invictus-tournament-maker/commit/febc23f8db1bcdf865f39459410dadc90d861aca))
- **header:** show How to Use icon in top-right on mobile ([3911f8f](https://github.com/orazchollaev/invictus-tournament-maker/commit/3911f8fdd3a2573a77786f3e06a91d239e7b7573))
- **history:** all-time table uses top tier only for tiered leagues ([42a3f57](https://github.com/orazchollaev/invictus-tournament-maker/commit/42a3f575a3b01fe19e902297b90dceb4ff629314))
- **i18n:** format selector title translations fixed ([cae1e05](https://github.com/orazchollaev/invictus-tournament-maker/commit/cae1e05f68d3edfc80427b0d0688de8614fd7b9f))
- **mobile:** collapse sim buttons into dropdown on small screens ([14b61c0](https://github.com/orazchollaev/invictus-tournament-maker/commit/14b61c038303f4040bfe16b4d52aafcf4e1b878a))
- **mobile:** improve touch targets, condense standings tables, fix bracket tab position ([ebbae23](https://github.com/orazchollaev/invictus-tournament-maker/commit/ebbae238e176133e31b973aeeb9ac76a0b7f8a42))

### ♻️ Refactoring

- extract shared stepper, lock card, and leg options ([019c0f0](https://github.com/orazchollaev/invictus-tournament-maker/commit/019c0f0799dea6c70bdd0bbf440c992ad9d7fb19))
- **tournament:** simplify detail page header and tabs UX ([049e1ac](https://github.com/orazchollaev/invictus-tournament-maker/commit/049e1ac713faca0526df4684f70f683d000ec7c9))
- **tournament:** split detail and create pages into component subfolders ([11b22ac](https://github.com/orazchollaev/invictus-tournament-maker/commit/11b22ac38ce820cca8b8d4350dbf28cd3d849165))

### 🔧 Maintenance

- **build:** combine multi-statement [@click](https://github.com/click) handlers into single expressions ([ff391c6](https://github.com/orazchollaev/invictus-tournament-maker/commit/ff391c6a181f8a5bf32399737e8deda2f4cd27bd))

### 🎨 Styles

- **logo:** improve brand logo text styling ([f36c606](https://github.com/orazchollaev/invictus-tournament-maker/commit/f36c6068cfd625b2be462edc19574763f49a2780))

## [1.11.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.10.1...v1.11.0) (2026-06-10)

### 🚀 New Features

- add manual playoff seeding mode with group-rank draw UI ([3e3262d](https://github.com/orazchollaev/invictus-tournament-maker/commit/3e3262dd49c1b62e524729939341be2a4a4ef036))
- add tournament name editing with cross-season rename support ([a372174](https://github.com/orazchollaev/invictus-tournament-maker/commit/a3721748201363353f7967d154559ce9a2e376d9))
- **header:** add icons to navigation links ([b373089](https://github.com/orazchollaev/invictus-tournament-maker/commit/b3730896c6b440d16efdc90c5d020b87ba91242d))
- **nav:** highlight header and bottom nav links on nested routes via path-prefix matching ([cc95782](https://github.com/orazchollaev/invictus-tournament-maker/commit/cc957822d45655c7084f311c3caade43797f81fa))
- **sample-data:** add order field to datasets and switch to grid layout for more entries ([a0237a9](https://github.com/orazchollaev/invictus-tournament-maker/commit/a0237a97bc0cff8c1b895f64958b1e34d4cb0c09))
- **settings:** lock scoring points after matches have been played ([ef6cf8f](https://github.com/orazchollaev/invictus-tournament-maker/commit/ef6cf8fc604b0492633a3795cdc82b838da1e305))
- **sim:** gradual result reveal with per-match delay, toggleable from display settings ([ed994b9](https://github.com/orazchollaev/invictus-tournament-maker/commit/ed994b94e389dc3cbcd814859876b7eb4eed833e))
- sort tournaments from newest to oldest ([510fb91](https://github.com/orazchollaev/invictus-tournament-maker/commit/510fb91995f29acde5a1208b27f4992974c4ff52))
- **team-detail:** add team color theming to detail page ([3d3e0a7](https://github.com/orazchollaev/invictus-tournament-maker/commit/3d3e0a70e763a2ec186da5c239b23da8ba24468e))
- **tournament, settings:** add configurable win/draw/loss points to group and league tournaments ([42bb7ec](https://github.com/orazchollaev/invictus-tournament-maker/commit/42bb7ec2e3bda3396b386f94e038809aa660ab19))
- **tournament, settings:** warn on unsaved changes before leaving ([e521e64](https://github.com/orazchollaev/invictus-tournament-maker/commit/e521e6460407d52c1ec37aafd23aef1db8032523))
- **tournament:** add seeded/random quick-draw buttons to manual group season modal ([bb2837e](https://github.com/orazchollaev/invictus-tournament-maker/commit/bb2837e384e5d32f98adac283cf87b4b7dc5d37a))

### 🐛 Bug Fixes

- **android:** account for safe-area-inset-top in sticky nav top offsets ([d04c52c](https://github.com/orazchollaev/invictus-tournament-maker/commit/d04c52c8d7ec1b12971cbb8adafbc2afa5eb3e6b))
- **group-stage:** advance week tab live during gradual sim ([c59d317](https://github.com/orazchollaev/invictus-tournament-maker/commit/c59d317fe0ad6e979acbd4f6d0c29ccd83d2077b))
- **settings:** recalc winner after points config change ([de0f32d](https://github.com/orazchollaev/invictus-tournament-maker/commit/de0f32dbeb4d4978e8135ddbc6ab13b21f6dd54d))

### ♻️ Refactoring

- **settings:** move simulation settings stepper to the right of badge ([e26efa9](https://github.com/orazchollaev/invictus-tournament-maker/commit/e26efa99fdd700f686e81325741ce9a159d9fa7e))
- **tournament:** tournament settings split new components ([4a21b18](https://github.com/orazchollaev/invictus-tournament-maker/commit/4a21b186cf0739b44604a58a7b2cc8b96d446c27))

### 🎨 Styles

- **team-detail:** change team background gradient from linear to radial ([c9150d8](https://github.com/orazchollaev/invictus-tournament-maker/commit/c9150d8f629541ca98b2361334051452f946307c))

## [1.10.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.10.0...v1.10.1) (2026-06-07)

### 🐛 Bug Fixes

- resolve sample data doesn't load tournament wc26 issue ([6e0fdde](https://github.com/orazchollaev/invictus-tournament-maker/commit/6e0fddee1c0ef8943b21c904144a0f2cea81fbb4))

## [1.10.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.9.0...v1.10.0) (2026-06-07)

### 🚀 New Features

- **bracket:** team-colored connectors with hover path highlight ([2e462e6](https://github.com/orazchollaev/invictus-tournament-maker/commit/2e462e66fff153262e98d54ac7b82e6e69f2a7fa))
- **history:** clickable row, remove chevron button and t-actions ([a07ca4e](https://github.com/orazchollaev/invictus-tournament-maker/commit/a07ca4e66b73f1fe5a0ebbe1d4f31e25912935a3))
- **i18n:** some pages translate all hardcoded UI text across 5 locales (en/tr/ru/es/pt) ([e70b3a5](https://github.com/orazchollaev/invictus-tournament-maker/commit/e70b3a55502815a258656c5dc61602c34d4ed613))
- new FIFA World Cup 2026 sample data with groups ([cef1f86](https://github.com/orazchollaev/invictus-tournament-maker/commit/cef1f866d628f7d64c1640f0481c02db7831e207))
- **settings:** organize settings into categorized sections with sticky nav ([5d49e1f](https://github.com/orazchollaev/invictus-tournament-maker/commit/5d49e1ff8bdb3eb10af0bc6ef40ba3dc63b85a1c))
- **team-selector:** add reusable TeamSelector component with i18n support ([e728fee](https://github.com/orazchollaev/invictus-tournament-maker/commit/e728feeeb69c15627e76545ef246ddf305ae669e))
- **teams:** team-colored left border, clickable row, remove chevron ([f04235c](https://github.com/orazchollaev/invictus-tournament-maker/commit/f04235cb184894c3edd7c7ab5596e283dabe5365))
- **tournaments:** redesign list row, clickable row, remove chevron ([09a7868](https://github.com/orazchollaev/invictus-tournament-maker/commit/09a78685397f68b5da91502ce16b4d0b46895734))

### 🐛 Bug Fixes

- **bracket:** hide connector path beyond eliminated team on hover ([64cd384](https://github.com/orazchollaev/invictus-tournament-maker/commit/64cd38492a334ec04784b5e8512ca44d36d642d1))
- **bracket:** pass isExporting to BracketMatchCard in BracketClassic ([a422a6e](https://github.com/orazchollaev/invictus-tournament-maker/commit/a422a6e2e17049f99d9d26b25706f3d8079edacb))
- **header:** center nav links ([5a61f36](https://github.com/orazchollaev/invictus-tournament-maker/commit/5a61f360e33ed1b383641921f647f078204d9639))
- **tournaments:** show status on mobile, restyle format label ([35560f2](https://github.com/orazchollaev/invictus-tournament-maker/commit/35560f291a19dbefdb9ae196d6727fdd519d412d))

### 🔧 Maintenance

- **build:** resolve some build warning issues ([9154396](https://github.com/orazchollaev/invictus-tournament-maker/commit/91543967dcbf77bb9f3df0885ded8c6b9147ce8c))
- **deps:** update all non-major dependencies ([2494f50](https://github.com/orazchollaev/invictus-tournament-maker/commit/2494f505dc323f113388f730b42c04afeef53bc0))

### 🎨 Styles

- **list:** add left-border accent hover state and fix mobile row layout ([a09f86a](https://github.com/orazchollaev/invictus-tournament-maker/commit/a09f86ad1cc05ed1b61a63590d7d936b3f9ed8be))
- standardize all border-radius to 4px via --radius variable ([fc61483](https://github.com/orazchollaev/invictus-tournament-maker/commit/fc61483e82549a052b0b808eceb0fa54195b0997))

## [1.9.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.8.0...v1.9.0) (2026-06-06)

### 🚀 New Features

- **simulation:** add Monte Carlo 10k simulation with stats page ([39328e7](https://github.com/orazchollaev/invictus-tournament-maker/commit/39328e7053f91b8f4947fdca9977614b3fc678ad))

### 🐛 Bug Fixes

- **android:** handle back gesture with capacitor app plugin to navigate instead of exit ([98e2dc9](https://github.com/orazchollaev/invictus-tournament-maker/commit/98e2dc9267e337fba3c0cfe19f754c9e3103cae5))
- **bracket:** add safe-area-inset-top to full-view header and fix zoom transition on Android ([4d12916](https://github.com/orazchollaev/invictus-tournament-maker/commit/4d1291692076e1e2667b8a56cf90d375195953df))
- **modal:** add safe-area-inset-top padding to drawer for Android notch ([0121ce0](https://github.com/orazchollaev/invictus-tournament-maker/commit/0121ce0c6655c263b95173692ad6c1d7834a5159))

### ♻️ Refactoring

- **bracket:** split into DoubleSide/Classic, extract shared utils and ThirdPlaceCard ([d39f70b](https://github.com/orazchollaev/invictus-tournament-maker/commit/d39f70bc90a754ec5f907344087761a0397a7f6d))

### 🔧 Maintenance

- allow sharp native build scripts via pnpm config ([d9b1fb0](https://github.com/orazchollaev/invictus-tournament-maker/commit/d9b1fb0e880fb95a776565205fa0a43dcb1b9f89))
- **android:** project sync with Android ([139b523](https://github.com/orazchollaev/invictus-tournament-maker/commit/139b5235a7a1f3efaac83a663f440a77e9b8849b))
- **fix:** disable PWA navigateFallback and add audio/image types to workbox cache ([034223a](https://github.com/orazchollaev/invictus-tournament-maker/commit/034223a354563c05dfabcd200b40cac4ab4ecf1c))
- **fix:** use relative path for flag images ([f4f628b](https://github.com/orazchollaev/invictus-tournament-maker/commit/f4f628bfa623d9e977c43c5bf4e2c0b6979c89bb))

## [1.8.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.7.0...v1.8.0) (2026-06-04)

### 🚀 New Features

- add wildcard standings sub-tab inside groups view ([99b1fa8](https://github.com/orazchollaev/invictus-tournament-maker/commit/99b1fa8423cfa3b7b39b64b2e1803cee0b9a4dd9))
- **bracket:** add mouse wheel + touchpad pinch-to-zoom toward cursor ([c6bd8ed](https://github.com/orazchollaev/invictus-tournament-maker/commit/c6bd8ed86863ac634b6b0c5ea0955e6177a146d3))
- **bracket:** add smooth zoom animation to bracket viewer ([43d3072](https://github.com/orazchollaev/invictus-tournament-maker/commit/43d30725149ad7e9cc14eaac02152e4f59d8351e))
- **bracket:** transform pan/zoom, champion banner, wider cards, stronger connectors ([a1adedc](https://github.com/orazchollaev/invictus-tournament-maker/commit/a1adedcae743fbd685233c75500349b8df8ed829))
- **color-picker:** open native browser color picker on preview swatch click ([16980f0](https://github.com/orazchollaev/invictus-tournament-maker/commit/16980f0964dcf9c49f77d83f8492acfd561fd692))
- **i18n:** add vue-i18n with EN/TR/RU/ES/PT support, language picker in settings (WIP) ([74dcf45](https://github.com/orazchollaev/invictus-tournament-maker/commit/74dcf45141ff494c8d491ff2468295efcb3262dc))
- **settings:** add bracket quality setting with GPU acceleration toggle ([bc28a4b](https://github.com/orazchollaev/invictus-tournament-maker/commit/bc28a4b9e2b16a75723fe507fbe7fc954a0b4e12))
- **settings:** add flags to language selector ([1b05f08](https://github.com/orazchollaev/invictus-tournament-maker/commit/1b05f08be7c9bd394f470a743956207449bbf746))
- **tournament:** add winner celebration sound effect ([3cad105](https://github.com/orazchollaev/invictus-tournament-maker/commit/3cad105ba99af73a8e8392b0f3708c45480ac96d))

### 🐛 Bug Fixes

- **bracket:** correct seeded bracket distribution using standard bracket ordering ([e340f2e](https://github.com/orazchollaev/invictus-tournament-maker/commit/e340f2e37cbaee2d67296e60e6da11c97e8aec90))
- **bracket:** crisp zoom rendering and champion banner below final card ([0a5d1db](https://github.com/orazchollaev/invictus-tournament-maker/commit/0a5d1db74c9aecdfb67dcdeb473359b01284bc53))
- **bracket:** hide match action buttons during PNG export ([990d0ae](https://github.com/orazchollaev/invictus-tournament-maker/commit/990d0aed7d716de6b2a85712205727c524a19335))
- **header:** add safe-area-inset-top padding for Android status bar overlap ([c9bee13](https://github.com/orazchollaev/invictus-tournament-maker/commit/c9bee13552e49efb74d645c51147ce919c3af6f3))
- **settings:** fix theme settings translations ([4dc4c09](https://github.com/orazchollaev/invictus-tournament-maker/commit/4dc4c092ec6ec978bfde7e65c17f94cc79f3e43f))
- show advance to knockout button on mobile ([ab4ffa4](https://github.com/orazchollaev/invictus-tournament-maker/commit/ab4ffa45dabaeb7e1bcc0dc785766dbdd6b7cb10))
- **tournament:** only fire confetti/sound on new winner, not on navigation ([8cf67ac](https://github.com/orazchollaev/invictus-tournament-maker/commit/8cf67ac1fd19f8baf5eadca2a48cf369ad3ae217))

### ♻️ Refactoring

- **settings:** split SettingsPage into section components and useDataManagement composable ([6e0f69d](https://github.com/orazchollaev/invictus-tournament-maker/commit/6e0f69dea9dd1c8ed0c8f2b6d2127b70aa757d42))
- **ui:** default color theme transform from dark to light ([b07f6ac](https://github.com/orazchollaev/invictus-tournament-maker/commit/b07f6ac979ddd6d97b65fd2e9a85cb1d219b38ca))

### 🔧 Maintenance

- **changelog:** add emojis to changelog section titles ([5cd1972](https://github.com/orazchollaev/invictus-tournament-maker/commit/5cd1972eeab0a6166a09fbdccd3e3cca9ec665bc))
- **i18n:** transform t key with trns in tournament detail page ([ecdc739](https://github.com/orazchollaev/invictus-tournament-maker/commit/ecdc739666b5786cd330ca6c8fa4bff163df3b38))
- improve application icon quality ([0a3ee0a](https://github.com/orazchollaev/invictus-tournament-maker/commit/0a3ee0a42f5369024764ee57d6240dba4e7288ed))
- new logo for Invictus ([0bdcfd0](https://github.com/orazchollaev/invictus-tournament-maker/commit/0bdcfd03ae1d6c4a3b4ad904842a08c138f23bee))

### 📚 Documentation

- readme.md is fully rewrited ([caa28c6](https://github.com/orazchollaev/invictus-tournament-maker/commit/caa28c6795fd77fbfe990f5298b52a8707ee4bf3))

## [1.7.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.6.0...v1.7.0) (2026-06-03)

### Features

- add Android platform with Capacitor ([75caffd](https://github.com/orazchollaev/invictus-tournament-maker/commit/75caffd286bcad44e9708c3b22facae6bd121de2))
- **bracket:** add bracket style setting (Double-Sided / Classic / Auto) ([1e1f3f8](https://github.com/orazchollaev/invictus-tournament-maker/commit/1e1f3f8262d480a28945bff77b73bc96ee1ce639))
- full mobile responsive layout for Play Store release ([22b3c78](https://github.com/orazchollaev/invictus-tournament-maker/commit/22b3c7859ff17bb5a5262583c2b5cf175bab16a6))
- **tournament:** add Sim 3rd Place button to bracket toolbar ([e2e450b](https://github.com/orazchollaev/invictus-tournament-maker/commit/e2e450b36c3ef4cb92462933cf77158a1878252e))
- **tournament:** persist active tab in URL query across page reloads ([7cfd537](https://github.com/orazchollaev/invictus-tournament-maker/commit/7cfd537e8910d4d072769daa39d99ea927bc994b))

### Bug Fixes

- resolve header logo and menu position issue ([c8ee0df](https://github.com/orazchollaev/invictus-tournament-maker/commit/c8ee0dfacc37ea3c9cf25132a3be36fe3770fd0f))
- stop layout jump from scrollbar changes ([2964b3e](https://github.com/orazchollaev/invictus-tournament-maker/commit/2964b3ef4eb7a5d27aa84281807df70d23719cf8))
- **tournament:** persist draw type per tournament across seasons ([e646383](https://github.com/orazchollaev/invictus-tournament-maker/commit/e6463838af78fbaccea69f0e879f746d4cdbf3ce))

### Code Refactoring

- **css:** split monolithic index.css into modular structure ([4641177](https://github.com/orazchollaev/invictus-tournament-maker/commit/46411773622a05405c01ddfdbd29db13404dc386))
- new main page set to tournaments ([6af7e87](https://github.com/orazchollaev/invictus-tournament-maker/commit/6af7e876211bc4355d21e3dd7f5f5a8f2151a338))

### Chores

- add capacitor ([7b979e0](https://github.com/orazchollaev/invictus-tournament-maker/commit/7b979e05c927671c4b148d25d9b3df7ee95d8c3f))
- rebrand project as Invictus ([0ea589d](https://github.com/orazchollaev/invictus-tournament-maker/commit/0ea589dc963bee028e352664c211ac5ecfe2ba73))
- resolve tsconfig.tsbuildinfo ([c5bb0ad](https://github.com/orazchollaev/invictus-tournament-maker/commit/c5bb0adc915389c20bfaa6d13075fc1d4f2e234a))

## [1.6.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.5.1...v1.6.0) (2026-05-31)

### Features

- **bracket:** rewrite to left-right layout with final in center and 3rd place below ([424d2af](https://github.com/orazchollaev/invictus-tournament-maker/commit/424d2afec8d115845ae60ae51c43ab4010caf4ce))
- **league:** add 3x/4x leg modes and fix multi-tier leg mode change ([0a2bf4f](https://github.com/orazchollaev/invictus-tournament-maker/commit/0a2bf4ff0fa1d1b8b00b0c51828f25b1408390f3))
- **settings:** add changelog button next to version ([aeaa01b](https://github.com/orazchollaev/invictus-tournament-maker/commit/aeaa01bea2855fe67834aeb5b9bf871dea7d1c98))
- **settings:** add configurable home advantage (0–20 power bonus) ([abd00fb](https://github.com/orazchollaev/invictus-tournament-maker/commit/abd00fbc1ced1ce2d2cb290a0923d06759c2b6e9))
- **settings:** add form factor — last-5-match power adjustment ([c0095c1](https://github.com/orazchollaev/invictus-tournament-maker/commit/c0095c1514a03dca054ca3e2b7063aa0838e0e84))
- **settings:** add reset all settings button ([91a7120](https://github.com/orazchollaev/invictus-tournament-maker/commit/91a7120541af71e1d1fd0c7dcb468a9225c8b34f))
- **teams:** add tournament filter dropdown to match history on team detail page ([d8bf416](https://github.com/orazchollaev/invictus-tournament-maker/commit/d8bf416990a076891a8286b6b12a69e811571f70))
- **tournament:** add 3x/4x leg modes to create tournament modal ([0635843](https://github.com/orazchollaev/invictus-tournament-maker/commit/06358436267adf3b4532a2aa84e3b09ea04a3f5b))
- **tournament:** add dedicated create and settings pages for tournaments ([39c85ae](https://github.com/orazchollaev/invictus-tournament-maker/commit/39c85ae6951253b84064cdb5809d716239d5be62))
- **tournaments:** add group standings progress line chart ([0f6c47c](https://github.com/orazchollaev/invictus-tournament-maker/commit/0f6c47cddab0c9aba0437678171302b59a685fe1))
- **tournaments:** add league standings progress line chart ([860a81b](https://github.com/orazchollaev/invictus-tournament-maker/commit/860a81b33764be919b41a834a7d621409e938022))
- **ui:** replace native alert/confirm with custom AppDialog modal ([f7ee64a](https://github.com/orazchollaev/invictus-tournament-maker/commit/f7ee64acd8aae9db83a00c69e877af9822eb04c5))

### Bug Fixes

- **bracket:** export PNG captures inner .bracket element to avoid scrollbar and clipping ([1f8dfed](https://github.com/orazchollaev/invictus-tournament-maker/commit/1f8dfede61b737c985cca96fdd45d46f89b734de))
- **league:** reset activeTierIdx on navigation and redirect multi-tier new season to detail page ([6d2960d](https://github.com/orazchollaev/invictus-tournament-maker/commit/6d2960d425e4b52394809440171acd700ebb65ee))
- random tournament name year function removed ([732f238](https://github.com/orazchollaev/invictus-tournament-maker/commit/732f238731904a1a58dc60c588bd943577e0609e))
- **styles:** replace hardcoded colors with CSS vars and fix Chart.js types ([b59103e](https://github.com/orazchollaev/invictus-tournament-maker/commit/b59103e820d88abc299f475ce3c7318403afa71f))
- **teams:** show league and tiered-league matches on team detail page ([66c4169](https://github.com/orazchollaev/invictus-tournament-maker/commit/66c4169b1b31cb8e9a55a50bc1ec21fd26f996d2))

### Code Refactoring

- remove new season button from tournaments list ([36c715f](https://github.com/orazchollaev/invictus-tournament-maker/commit/36c715f6d1d09d4f682be88a4a72f3e382f659d2))
- **ui:** redesign SeasonChart with CSS rows replacing SVG bar chart ([87ccae0](https://github.com/orazchollaev/invictus-tournament-maker/commit/87ccae0016e98ba239d93a1da11197e3f73d2427))

### Chores

- **deps:** update minor dependencies ([8074af9](https://github.com/orazchollaev/invictus-tournament-maker/commit/8074af9dca37862d4bd32f4c3e03e3e4b00775bd))
- migrate from lucide-vue-next to @lucide/vue ([7698bd9](https://github.com/orazchollaev/invictus-tournament-maker/commit/7698bd9434c2b25b6babd6e9f0801f738d2745a0))

## [1.5.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.5.0...v1.5.1) (2026-05-30)

### Bug Fixes

- resolce vercel deployment issue ([20436df](https://github.com/orazchollaev/invictus-tournament-maker/commit/20436df3f802f12c96117bf3bad8db111a074cdf))

## [1.5.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.4.0...v1.5.0) (2026-05-30)

### Features

- **groups, tournament:** add wildcard slots — best N runner-up teams advance to knockout ([1abde21](https://github.com/orazchollaev/invictus-tournament-maker/commit/1abde212d7be6c611e8c4bd1a5251c37a1dff51b))
- **history:** enrich stats tab and add per-team all-time stats ([cd07898](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd07898a4853b37232ddcfd4ff8dd5e969960e27))
- **league:** add multi-tier league system with automatic promotion/relegation between divisions ([399b444](https://github.com/orazchollaev/invictus-tournament-maker/commit/399b444b0240a9193e58393302b30b58b9cf5d2a))
- **league:** add promotion/relegation zones ([1d43bca](https://github.com/orazchollaev/invictus-tournament-maker/commit/1d43bcab17a3ba15d071049d3b0f92edc919c42f))
- **settings:** allow changing division count and promotion slots before season starts ([89accba](https://github.com/orazchollaev/invictus-tournament-maker/commit/89accbaf40ae8fa7108990ab142a62b88a95696d))

### Bug Fixes

- **league:** correct multi-tier promotion/relegation swap for 3+ divisions ([0251a6d](https://github.com/orazchollaev/invictus-tournament-maker/commit/0251a6d8ffae636449d6b3b76d219a293cbac6f7))
- **league:** smooth tier tab transition by remounting LeagueView on tier change ([7d10dc5](https://github.com/orazchollaev/invictus-tournament-maker/commit/7d10dc54b316bbea6569c52e030f5fd02d6e2743))

## [1.4.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.3.4...v1.4.0) (2026-05-29)

### Features

- add league system ([9b4d16b](https://github.com/orazchollaev/invictus-tournament-maker/commit/9b4d16b2c2ca560db7fd022d8672fb31254db7dd))
- add per-tournament tiebreaker setting (H2H vs goal difference) for group and league tables ([f4a370f](https://github.com/orazchollaev/invictus-tournament-maker/commit/f4a370f64c5db3d736b6cc5b0a0d057e5167722c))
- add random name button to team and tournament name inputs ([37497bb](https://github.com/orazchollaev/invictus-tournament-maker/commit/37497bb74826d1bb4cef4792b146caf3fdcf11f4))
- add save button to tournament settings panel ([83d8ea7](https://github.com/orazchollaev/invictus-tournament-maker/commit/83d8ea74730829bf0cc67617af6829f6808fbd23))
- **history:** league-compatible history with All Seasons and All-Time Table tabs ([9937a1c](https://github.com/orazchollaev/invictus-tournament-maker/commit/9937a1ccbb795bf37497d14424c111ad569d0620))

### Bug Fixes

- **history:** exclude champion from runner-up count in league series ([42934ce](https://github.com/orazchollaev/invictus-tournament-maker/commit/42934ce2f4a4302b6a33551ba91157c9ed651098))
- **league:** add stats support, position colors, table animation, match overflow ([0d3333b](https://github.com/orazchollaev/invictus-tournament-maker/commit/0d3333b6b029e389eb5b56f470e1ba3f3a050716))
- stop overwriting global settings when creating a tournament ([fdc1beb](https://github.com/orazchollaev/invictus-tournament-maker/commit/fdc1bebdcb2558c5dd4a66004a17c9364f44dc37))

### Code Refactoring

- **league:** compact right panel — tighter matches, icon-only sim, smaller pills and nav ([a17593d](https://github.com/orazchollaev/invictus-tournament-maker/commit/a17593d439b7b31e1a73562e239fae7f54989e85))

### Chores

- **deps:** add workbox-window dependency ([44c8f7d](https://github.com/orazchollaev/invictus-tournament-maker/commit/44c8f7d44bdfc5295f509eee092f542760f51593))
- fix build warnings ([c17c880](https://github.com/orazchollaev/invictus-tournament-maker/commit/c17c880c8018ada3fa6817d1c6512de701f1c126))

## [1.3.4](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.3.3...v1.3.4) (2026-05-27)

### Features

- consolidate shared styles into global css and fix radius inconsistencies ([32d56af](https://github.com/orazchollaev/invictus-tournament-maker/commit/32d56af3da78f4b550c49bfe4a634bfbd5499cd2))
- show update button in header when new PWA version is available ([8d69f1c](https://github.com/orazchollaev/invictus-tournament-maker/commit/8d69f1c7aafbb28d71a823ab535b1cff15115b07))

### Chores

- **deps:** update dependencies ([b30236c](https://github.com/orazchollaev/invictus-tournament-maker/commit/b30236c996a144daae5aa75615cdafdf4bda3600))

## [1.3.3](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.3.2...v1.3.3) (2026-05-27)

### Bug Fixes

- remove unused variables and fix some boolean type error ([4270e91](https://github.com/orazchollaev/invictus-tournament-maker/commit/4270e91997de66fb49c69baeee108b2590959008))

## [1.3.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.3.1...v1.3.2) (2026-05-27)

### Features

- add detailed history for tournaments ([f1c7928](https://github.com/orazchollaev/invictus-tournament-maker/commit/f1c7928ec3f620727176d4a44b03222dc63da39b))
- **settings:** add champion confetti on/off toggle ([d64a2ed](https://github.com/orazchollaev/invictus-tournament-maker/commit/d64a2ed82a9dce38446d04385078339dcbd913de))

## [1.3.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.3.0...v1.3.1) (2026-05-27)

### Features

- **ui:** add W/D/L, GF/GA/GD, group, and rank columns to participants table ([ea32209](https://github.com/orazchollaev/invictus-tournament-maker/commit/ea322097f71bc12eb1139e73f6d9118762a9769f))
- **ui:** convert AppModal to right-side drawer with enter/exit animations ([02de09d](https://github.com/orazchollaev/invictus-tournament-maker/commit/02de09d352dc03edebf4a3ace02813916e8e9f26))
- **ui:** fully redesigned fixture view in knockout ([b061c08](https://github.com/orazchollaev/invictus-tournament-maker/commit/b061c08b1e0dbed9c5a791c5d24857f05ed13372))

### Bug Fixes

- **engine:** don't mark BYE matches as double-leg ([4e9bad5](https://github.com/orazchollaev/invictus-tournament-maker/commit/4e9bad57d5082d6ed42315fa686da6f0f1904c29))
- **engine:** don't mark BYE matches as double-leg ([a4bd31c](https://github.com/orazchollaev/invictus-tournament-maker/commit/a4bd31c1eb713e160105d2b1d6c5f440194a3c06))
- **fixture:** emit sim-third-place for 3rd place match simulation ([c8aa32d](https://github.com/orazchollaev/invictus-tournament-maker/commit/c8aa32d0d6580e6b23dfd26ed982001709fca0d3))

### Code Refactoring

- **ui:** merge stats and participants into main tab bar on tournament detail page ([2a7d2bf](https://github.com/orazchollaev/invictus-tournament-maker/commit/2a7d2bf5abec934f62f8cd3ca039e87d7263b438))
- **ui:** replace winner banner with compact chip in header actions ([926ad8b](https://github.com/orazchollaev/invictus-tournament-maker/commit/926ad8b8ae4d0f99d452dcd012ff9da660d0fe6f))

## [1.3.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.2.0...v1.3.0) (2026-05-26)

### Features

- **settings:** add toggle to show/hide team abbreviations ([5c0d1d5](https://github.com/orazchollaev/invictus-tournament-maker/commit/5c0d1d5450775c776369df5bead195bd6f7f4151))
- **settings:** persist draw type per format and default redraw to tournament's draw mode ([35a15aa](https://github.com/orazchollaev/invictus-tournament-maker/commit/35a15aa673707bc7499e533e08a39e9509e2f829))
- **settings:** skip new-season draw prompt, read type from settings ([cc226c5](https://github.com/orazchollaev/invictus-tournament-maker/commit/cc226c5252012c380615f5b7f858c4e7b86e3157))
- **ui:** add new FIFA World Cup 2026 theme and teams ([8e2f778](https://github.com/orazchollaev/invictus-tournament-maker/commit/8e2f778e159a3f9f68d2da6798a519a68fd069ba))
- **ui:** full animation pass — page transitions ([8b2e013](https://github.com/orazchollaev/invictus-tournament-maker/commit/8b2e01365814b6e913fe20678c0dd4c82fa9824e))
- **ui:** stabilize AppModal — ESC key, X button, scroll, open animation ([8dca71b](https://github.com/orazchollaev/invictus-tournament-maker/commit/8dca71bebba98f72df042d374815ba1d204721d1))

### Bug Fixes

- include leg 2 goals in stats and require delete confirmation ([f396ef7](https://github.com/orazchollaev/invictus-tournament-maker/commit/f396ef752fff9233f6584c9b4da1effdcdedc735))
- **tournament:** apply leg modes when seeding bracket from groups ([045bfec](https://github.com/orazchollaev/invictus-tournament-maker/commit/045bfec2eb12a1ac9856dfb5b3ea36c2251babb6))

### Code Refactoring

- **ui:** redesign settings and tournament creation UX with clearer labels, and contextual hints ([3eed7f9](https://github.com/orazchollaev/invictus-tournament-maker/commit/3eed7f97dac654f90342072b2248a125c26d5077))

### Chores

- fix build warnings ([f9b55d9](https://github.com/orazchollaev/invictus-tournament-maker/commit/f9b55d9159bcf9f7c172ac6d9d5d0bd9dd1f4b62))

## [1.2.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.1.0...v1.2.0) (2026-05-24)

### Features

- **header:** add GitHub star button ([3283d44](https://github.com/orazchollaev/invictus-tournament-maker/commit/3283d44e2cc6aa5a3c436a84766d80fcba9c34db))
- **search:** add live search to teams and tournaments list ([a28eb8d](https://github.com/orazchollaev/invictus-tournament-maker/commit/a28eb8dc8beaf2df2672b4c2c9a2887fd24450f9))
- **settings:** add match defaults and surprise factor steppers ([a8a9b21](https://github.com/orazchollaev/invictus-tournament-maker/commit/a8a9b21eff746d5916b7f045e92a324cc48e1b45))
- **teams:** add abbr field with auto-fit display across bracket, fixture, and group stage ([4c8880d](https://github.com/orazchollaev/invictus-tournament-maker/commit/4c8880d4d7740dde92eeec557e17a16247840437))
- **teams:** raise team limit to 128 ([cd103b9](https://github.com/orazchollaev/invictus-tournament-maker/commit/cd103b9953ebe6eb9c4124f7b691dde371d7459d))
- **teams:** replace inline edit with modal form and redesign list UI ([ba39cd9](https://github.com/orazchollaev/invictus-tournament-maker/commit/ba39cd9cc75124123cb4e32d5b45e0a6bf0c8273))
- **teams:** replace native color input with custom color picker ([5f6ae44](https://github.com/orazchollaev/invictus-tournament-maker/commit/5f6ae4438e7839fca41ba36a1b7b20fc836a42d0))
- **tournaments:** clean up list UI ([b6cadde](https://github.com/orazchollaev/invictus-tournament-maker/commit/b6cadde2147535e2720f1b9acef0eb3c83a17d56))
- **ui:** replace Open text buttons with chevron icons in lists ([bed11e4](https://github.com/orazchollaev/invictus-tournament-maker/commit/bed11e44ca633de133454cb0cd56804a76fbb973))

### Chores

- **i18n:** translate remaining Turkish strings to English ([59a9435](https://github.com/orazchollaev/invictus-tournament-maker/commit/59a943588dace1964f5bd9d71cb8072d4cc7caef))

## [1.1.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.0.1...v1.1.0) (2026-05-24)

### Features

- add two leg system for group matches and knockouts ([c8b79ab](https://github.com/orazchollaev/invictus-tournament-maker/commit/c8b79abf3f1a4684cc39ef2f87f151ddab1a08b3))
- **bracket:** add PNG export button to download bracket as image ([0bede40](https://github.com/orazchollaev/invictus-tournament-maker/commit/0bede4061f0f891b323c40809323e9904c52b4b1))
- **bracket:** add zoom controls to bracket and full view modal ([e6fabce](https://github.com/orazchollaev/invictus-tournament-maker/commit/e6fabce39392e6ab579a2d9166e2d1b8b9fda856))
- **groups:** add per-group and global sim-week buttons ([07ae09f](https://github.com/orazchollaev/invictus-tournament-maker/commit/07ae09f0246f292b4cee24c468eeda4441edc1e3))
- **teams:** add per-season W/D/L bar chart to team detail page ([613a335](https://github.com/orazchollaev/invictus-tournament-maker/commit/613a3353cecea0032f403d3bb09f5c0e95112bde))
- **teams:** clamp power rating to 1–99 ([a46f225](https://github.com/orazchollaev/invictus-tournament-maker/commit/a46f225ca8ce64f6a7a43f11c5a6b68378f68845))
- **tournament:** add simulate all button to run full tournament at once ([07914db](https://github.com/orazchollaev/invictus-tournament-maker/commit/07914db3717093174f3bd542aef3ac3945b39ffc))

### Bug Fixes

- **groups:** truncate long team names and fix 2-group grid layout ([adbe389](https://github.com/orazchollaev/invictus-tournament-maker/commit/adbe389ff5f9cd798e967641c923e428a956d050))
- **teams:** show penalty score for two-leg matches in team detail page ([4259fac](https://github.com/orazchollaev/invictus-tournament-maker/commit/4259facef917084ddeb41ba6af17d8dae7f6d310))

## [1.0.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v1.0.0...v1.0.1) (2026-05-23)

### Features

- **branding:** replace project logos with new design ([bfbefd6](https://github.com/orazchollaev/invictus-tournament-maker/commit/bfbefd6de3801426584f4ec92458099c8de7aab5))

## [1.0.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.8.1...v1.0.0) (2026-05-23)

### Features

- add third place matches to team history and stats ([32dd20c](https://github.com/orazchollaev/invictus-tournament-maker/commit/32dd20cdf5bd0f26eeccf736d67f3380dfe40a48))
- **groups:** group fixture matches by round day with headers ([a75935c](https://github.com/orazchollaev/invictus-tournament-maker/commit/a75935ca436fe79cdfd6af43f74a990dd96bf3d9))
- increase maximum team limit from 32 to 40 ([e632faa](https://github.com/orazchollaev/invictus-tournament-maker/commit/e632faabae56cf2689f16535cb79c30f7556002d))
- make project fully responsive for mobile screens ([e0dfca5](https://github.com/orazchollaev/invictus-tournament-maker/commit/e0dfca5d5061d678ec472a9cc15877e27234958e))
- **tournament:** add fixture system as alternative to bracket format ([9e5b45f](https://github.com/orazchollaev/invictus-tournament-maker/commit/9e5b45fb9645107962346e52bfc579cac5e0f46c))
- **ui:** increase container width for wider layout support ([7074924](https://github.com/orazchollaev/invictus-tournament-maker/commit/707492467e0bb670b9718cbecad463fc51cfe9f1))

### Bug Fixes

- align back button icons with text using inline-flex ([1e67ed1](https://github.com/orazchollaev/invictus-tournament-maker/commit/1e67ed102c8357b95c9e8fe300920b81efbd1d10))
- exclude bye matches from team statistics and history ([69695cb](https://github.com/orazchollaev/invictus-tournament-maker/commit/69695cbdb0651df8c7aec139885c28ab78b92a9a))
- **groups:** resolve TypeScript errors in getMatchRounds function ([7441c0a](https://github.com/orazchollaev/invictus-tournament-maker/commit/7441c0a73377be5468724f8585b2857cb6ab455a))
- prevent new season start before third place match is completed ([2bdf70e](https://github.com/orazchollaev/invictus-tournament-maker/commit/2bdf70e9dee6eefb674d3c3e8b325f6ca74a7055))
- **tournament:** ensure third place match is not reset in subsequent seasons ([b368002](https://github.com/orazchollaev/invictus-tournament-maker/commit/b3680022759fc8b7aff9e7e5c86e095a956abe59))

### Code Refactoring

- **tournament:** split store into slices and extract BracketPanel component ([3c35c4e](https://github.com/orazchollaev/invictus-tournament-maker/commit/3c35c4e7897dfb0cd4c57d2769c1029db4f8e79c))

### Styles

- refresh header with pill nav and settings icon button ([6132ed1](https://github.com/orazchollaev/invictus-tournament-maker/commit/6132ed17d0b49c7b86983636d2b2d9bfd540ac4c))
- soften light theme, darken dark theme, switch accent to teal ([2937b19](https://github.com/orazchollaev/invictus-tournament-maker/commit/2937b19960d8576a5ab910dc25bedf441726a37e))

## [0.8.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.8.0...v0.8.1) (2026-05-22)

### Features

- add third place match ([d69280b](https://github.com/orazchollaev/invictus-tournament-maker/commit/d69280bd1d1958f2bf4a3739b71146b143bfb168))
- **bracket:** simplify bracket layout, fix 3rd place positioning, gold final card ([5f87bd9](https://github.com/orazchollaev/invictus-tournament-maker/commit/5f87bd96e0edd09bc7e50b3be48d6af26819226d))
- **tournament:** add in-tournament team statistics panel ([f96b015](https://github.com/orazchollaev/invictus-tournament-maker/commit/f96b0158c160144836a4229f9cdf6d2abcb20939))

### Bug Fixes

- **style:** winner tag border-radius fixed ([ecc8d4d](https://github.com/orazchollaev/invictus-tournament-maker/commit/ecc8d4d5eb4e298ed077e565a98c6c223938fae7))

## [0.8.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.7.1...v0.8.0) (2026-05-20)

### Features

- add group count editing in tournament settings ([c71c27c](https://github.com/orazchollaev/invictus-tournament-maker/commit/c71c27cecee724e5b60b0f58789f480c0b7381a8))
- configurable qualifiers-per-group with correct cross seeding ([e20f6ac](https://github.com/orazchollaev/invictus-tournament-maker/commit/e20f6ac7de50e3c99a3c60088a559701bc4a1255))
- **style:** flat sports theme with accent colors, rounded cards, and clean tab borders ([fa24ffb](https://github.com/orazchollaev/invictus-tournament-maker/commit/fa24ffb03f88a911ed122801ef17201d225fdcb3))
- **ui:** create separate modal for tournament creation ([3298f30](https://github.com/orazchollaev/invictus-tournament-maker/commit/3298f3037765d08c39761dee6beb03124499e7b9))
- **ui:** replaced emojis with proper icons across the app ([804bc99](https://github.com/orazchollaev/invictus-tournament-maker/commit/804bc99bc43afa2c45bd8ee239898783c7d7a9af))

### Bug Fixes

- group matches replay bug fixed ([4b25340](https://github.com/orazchollaev/invictus-tournament-maker/commit/4b25340f965963a4a55d2e318cda6eea4320c63d))
- **teams:** block deletion of teams added to tournaments ([cca8ec4](https://github.com/orazchollaev/invictus-tournament-maker/commit/cca8ec4f863976b3c00e56ac7c477df0280ef2bd))
- **ui:** fixed dark and light mode colors of notices ([54393be](https://github.com/orazchollaev/invictus-tournament-maker/commit/54393be306c45663de06c6e47d4ac0b5a51bfe4b))

## [0.7.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.7.0...v0.7.1) (2026-05-20)

### Bug Fixes

- reset activeTab to 'groups' on new season start after group tournament ([451a62e](https://github.com/orazchollaev/invictus-tournament-maker/commit/451a62e60e6dc64c9a054ec2113ad6e3110ff651))

### Code Refactoring

- extract some components, useModal/useTeamLookup composables, unify utility CSS ([06b4ee0](https://github.com/orazchollaev/invictus-tournament-maker/commit/06b4ee0d9196f01162f1a961833660b980d1a1b1))

## [0.7.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.6.5...v0.7.0) (2026-05-20)

### Features

- add random/seeded/manual draw type selection to regenerate draw in tournament settings ([f92210d](https://github.com/orazchollaev/invictus-tournament-maker/commit/f92210d816e014d890e73641b1f3f5248f9fbd47))
- **group-stage:** score button accent color from winning team, grey for draws ([465acd6](https://github.com/orazchollaev/invictus-tournament-maker/commit/465acd6791a5fcb60acd55e64cc959a1f344243a))
- **settings:** carry playoff seed mode to new seasons ([9039a03](https://github.com/orazchollaev/invictus-tournament-maker/commit/9039a03d023fb31ed3bbc116878e4e37976fdbcf))

### Code Refactoring

- **settings:** replace card grids with compact btn-group selectors and inline team chips ([7376a47](https://github.com/orazchollaev/invictus-tournament-maker/commit/7376a479a5ff0c3fddca4c0344a32fb37f44d3bf))
- **tournament-detail:** tighten bracket section spacing ([4965292](https://github.com/orazchollaev/invictus-tournament-maker/commit/49652923f537936737ad04c967afc44156859f29))

## [0.6.5](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.6.4...v0.6.5) (2026-05-19)

### Features

- add tournament settings modal with team management and draw controls ([1cb1df7](https://github.com/orazchollaev/invictus-tournament-maker/commit/1cb1df791cacb302d3cd6549aab5513c5a8cb63a))
- move reset/delete to settings danger zone, new season to header ([dc7fbda](https://github.com/orazchollaev/invictus-tournament-maker/commit/dc7fbda5ac41b683e3fd1131a5d34b1d4aee971d))

### Bug Fixes

- distribute bracket byes evenly to prevent null-vs-null matches ([ebf0fc0](https://github.com/orazchollaev/invictus-tournament-maker/commit/ebf0fc06b85d7da2dcfdb0e3ba4cd41b215bb9fc))

## [0.6.4](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.6.3...v0.6.4) (2026-05-19)

### Chores

- test github release ([4ac1d12](https://github.com/orazchollaev/invictus-tournament-maker/commit/4ac1d1297475ee94ecd1a8bab40c7f9d1959bdb8))

## [0.6.3](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.6.2...v0.6.3) (2026-05-19)

### Features

- add PWA support with offline caching ([5e2bdd5](https://github.com/orazchollaev/invictus-tournament-maker/commit/5e2bdd5159ae27bfee6a0ef7cc21364049e02a59))

### Bug Fixes

- pwa logo names ([517dafc](https://github.com/orazchollaev/invictus-tournament-maker/commit/517dafca52d677a56b2389646840ecd7c34237b1))

### Documentation

- update README for group+bracket format and engine refactor ([8910336](https://github.com/orazchollaev/invictus-tournament-maker/commit/8910336c20ef1a38d6d525969960697739f3172c))

## [0.6.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.6.1...v0.6.2) (2026-05-19)

### Features

- add rank index column to group standings table ([66e23a8](https://github.com/orazchollaev/invictus-tournament-maker/commit/66e23a80090a26ae9cc44458d2b8941cd722001e))

### Bug Fixes

- stabilize group stage UI and clean up GroupDraw strings ([650f84d](https://github.com/orazchollaev/invictus-tournament-maker/commit/650f84da84754e8b201938b9bba1a8ac40a4911c))

### Code Refactoring

- **engine:** split logic.ts into focused modules ([03764c5](https://github.com/orazchollaev/invictus-tournament-maker/commit/03764c5597d19f3425ca8586fa9a1ee1fa78073e))

## [0.6.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.6.0...v0.6.1) (2026-05-19)

### Bug Fixes

- add manuel group draw, resolve new season group format issue and group ui stabilized ([6ea08eb](https://github.com/orazchollaev/invictus-tournament-maker/commit/6ea08ebba9e9dd126165eb23cad5cab96260a131))
- randomize group placement within seeded tiers on new season ([6c89a5f](https://github.com/orazchollaev/invictus-tournament-maker/commit/6c89a5ff45fa976fc5172b0ae39ebe207a1a6fae))

### Chores

- resolve vercel deploy issue ([2648f6b](https://github.com/orazchollaev/invictus-tournament-maker/commit/2648f6bfcf88a8e77ef4fbb8c668ebd41b58aa1f))

## [0.6.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.5.0...v0.6.0) (2026-05-19)

### Features

- add basic group stage system ([d844e0e](https://github.com/orazchollaev/invictus-tournament-maker/commit/d844e0ecd83fbfe18aa7f96e7773c3b60e7427f8))
- add match result with penalties in team detail page ([f39fac9](https://github.com/orazchollaev/invictus-tournament-maker/commit/f39fac9228f3ce2c3a156253be3954d791278446))
- add project logos and branding assets ([c397750](https://github.com/orazchollaev/invictus-tournament-maker/commit/c397750d5d089b62d4eb2dc8739c69108a685693))

### Documentation

- add logo in README.md ([ee3ce07](https://github.com/orazchollaev/invictus-tournament-maker/commit/ee3ce0744aa5717f61844e1b1132a4957e9eca8a))
- enrich README with features, project structure, and tech table ([ce815a8](https://github.com/orazchollaev/invictus-tournament-maker/commit/ce815a8cd9deead946def71f5b7bbb0fafae2d5e))
- fix README group stage text ([dcf3eca](https://github.com/orazchollaev/invictus-tournament-maker/commit/dcf3ecac89243c64e1441234046fe0fa0f9acd2a))

## [0.5.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.4.1...v0.5.0) (2026-05-18)

### ⚠ BREAKING CHANGES

- add penalty system

### Features

- add not found page ([2507858](https://github.com/orazchollaev/invictus-tournament-maker/commit/2507858f2a2c010e5b4f376c85652dbb54f78b5e))
- add penalty shootout for drawn matches ([0db449a](https://github.com/orazchollaev/invictus-tournament-maker/commit/0db449a207f202f4952ef319a14a7df8941c1f1a))
- add penalty system ([563b1a1](https://github.com/orazchollaev/invictus-tournament-maker/commit/563b1a1d02bd7eaa340185e319b5d88eb1ccb50e))

## [0.4.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.4.0...v0.4.1) (2026-05-18)

### Features

- add back button in settings page ([eccf4ed](https://github.com/orazchollaev/invictus-tournament-maker/commit/eccf4ed27c3d13db150617bf442cb28054af6039))
- **teams:** add team detail page with match history and form ([40107b9](https://github.com/orazchollaev/invictus-tournament-maker/commit/40107b9ae382663025f57c3f3f5afb0ff2401689))

### Chores

- **deps:** update minor dependencies ([dbc7334](https://github.com/orazchollaev/invictus-tournament-maker/commit/dbc73342a4080386cab3862626cd849f61a3835a))

### Styles

- restyle winner tag with team-color left border ([28d6709](https://github.com/orazchollaev/invictus-tournament-maker/commit/28d67090532a8bb9ab0fc7536bdb1903ffa93dab))

## [0.4.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.3.2...v0.4.0) (2026-05-18)

### Features

- add responsive design support ([cdea19a](https://github.com/orazchollaev/invictus-tournament-maker/commit/cdea19a1d1a50e8fcf346cf5ea467e8117df08b6))
- **settings:** add file-based sample datasets with auto-discovery ([d80265d](https://github.com/orazchollaev/invictus-tournament-maker/commit/d80265d374136de6f298209810787a027b5405ab))

## [0.3.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.3.1...v0.3.2) (2026-05-18)

### Bug Fixes

- **confetti:** raise z-index above bracket fullscreen modal ([02df297](https://github.com/orazchollaev/invictus-tournament-maker/commit/02df29720f2950fde18ee1df7e0b72d9ca4690ca))

## [0.3.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.3.0...v0.3.1) (2026-05-18)

### Features

- **bracket:** add fullscreen full view modal ([f375efc](https://github.com/orazchollaev/invictus-tournament-maker/commit/f375efc6c98a4534c38c8f260204b4792689a17a))

## [0.3.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.2.2...v0.3.0) (2026-05-18)

### Features

- **settings:** add data export and import functionality ([0a428d9](https://github.com/orazchollaev/invictus-tournament-maker/commit/0a428d9ce4e79722213ae580542a54edecb88895))
- **settings:** show app version below settings ([8cef388](https://github.com/orazchollaev/invictus-tournament-maker/commit/8cef388a41a03c868b468dcf6dbb952f6a8db3f1))
- **ui:** increase team limit to 32 and improve large-bracket UX ([6d514d6](https://github.com/orazchollaev/invictus-tournament-maker/commit/6d514d6fdc49f980ee6926a4600f44a914960368))

### Bug Fixes

- **ui:** bracket winner background dark mode color fixed ([81c487f](https://github.com/orazchollaev/invictus-tournament-maker/commit/81c487fb14affc5bfefefe0fb49a1549f994a488))

### Code Refactoring

- **style:** replace inline styles with scoped CSS classes ([8b92a85](https://github.com/orazchollaev/invictus-tournament-maker/commit/8b92a85a95e147fb66c6e2258a5785ba3a58eca7))

## [0.2.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.2.1...v0.2.2) (2026-05-18)

### Features

- **settings:** add settings page with theme switcher and clear data ([9cdb002](https://github.com/orazchollaev/invictus-tournament-maker/commit/9cdb0026d860ce448fadf44925d59820f7c83f32))

## [0.2.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.2.0...v0.2.1) (2026-05-18)

### Features

- **tournament:** add manual draw and remove tournament rename ([f959cfd](https://github.com/orazchollaev/invictus-tournament-maker/commit/f959cfd759512cb7419de6f680248af5e9bd7dbc))
- **ui:** replace inline styles with css classes and add new season modal ([4bc89bc](https://github.com/orazchollaev/invictus-tournament-maker/commit/4bc89bca4d5f95b4b9112aa57297efeb637d339b))

### Bug Fixes

- **tournament:** extract new season handlers to fix template syntax error ([41c9b55](https://github.com/orazchollaev/invictus-tournament-maker/commit/41c9b55b93378de935d3f2921324016eacf930a7))
- **tournament:** show new season draw picker as modal in detail page ([508c896](https://github.com/orazchollaev/invictus-tournament-maker/commit/508c896d8b01d5e4e5f467fd5ce4e26d303f13d0))

### Styles

- **tournament:** replace radio inputs with segmented control and highlight selected team chips ([4b8c453](https://github.com/orazchollaev/invictus-tournament-maker/commit/4b8c453fb0f5067523c672b69e5a3f658e878c05))

## [0.2.0](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.7...v0.2.0) (2026-05-18)

### Features

- **tournament:** add season numbering, rename, and new season support ([2f9d98f](https://github.com/orazchollaev/invictus-tournament-maker/commit/2f9d98f718d2e7a5ef5a0b1e8c20bf33ed64d785))
- **tournament:** add seeded draw option for new tournaments and seasons ([d7c5ea4](https://github.com/orazchollaev/invictus-tournament-maker/commit/d7c5ea4b1d4f94d740677ae739b4f5c0fbcc672b))

### Code Refactoring

- change default team names ([738a455](https://github.com/orazchollaev/invictus-tournament-maker/commit/738a45586db849bf52fd242374b6480eca19c0ae))

### Documentation

- change project name in README.md ([2b5799e](https://github.com/orazchollaev/invictus-tournament-maker/commit/2b5799e15fd5f2d5bea0b6f5993783f0c27962a0))
- update README.md ([6767a2d](https://github.com/orazchollaev/invictus-tournament-maker/commit/6767a2dcfdcc29046600206f41b62821f1e0ad16))

## [0.1.7](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.6...v0.1.7) (2026-05-18)

### Features

- **tournament:** fire team-colored confetti on winner ([604d4dd](https://github.com/orazchollaev/invictus-tournament-maker/commit/604d4dd95cc7a9d281f18b3c7b2992fca1b497e7))

### Bug Fixes

- only clear downstream path when overriding a match result ([73492fa](https://github.com/orazchollaev/invictus-tournament-maker/commit/73492fa7783fb3a4c655a909522bc30a4da2087c))

### Chores

- extract component logic into composables ([fdd086d](https://github.com/orazchollaev/invictus-tournament-maker/commit/fdd086d3e8a3140a86f0a424305ec537dd2a7621))

### Styles

- customize scrollbar appearance ([ff13f61](https://github.com/orazchollaev/invictus-tournament-maker/commit/ff13f61cf9858c88fd123c89ef049847852cf092))
- update header item hover states ([b11777d](https://github.com/orazchollaev/invictus-tournament-maker/commit/b11777d86cb713fba69e7d634d43f04e2a75a255))

## [0.1.6](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.5...v0.1.6) (2026-05-18)

### Features

- **ui:** disable add team section instead of hiding it at max limit ([775b0eb](https://github.com/orazchollaev/invictus-tournament-maker/commit/775b0ebfc78f93ca64771d346c9bc79a75d23d26))
- **ui:** move team creation section to top ([3a6bd9a](https://github.com/orazchollaev/invictus-tournament-maker/commit/3a6bd9afbf4540f80dd202d5eddcc80cd7f02555))

### Chores

- add 'vue/block-order' config in eslint.config.mjs ([a7b55f7](https://github.com/orazchollaev/invictus-tournament-maker/commit/a7b55f73e085ec3ef03014e8bd08be34974a81ec))
- fix eslint config for vue ([b5e1b4e](https://github.com/orazchollaev/invictus-tournament-maker/commit/b5e1b4e6d405d6061496f22f983fa9e100bc45c0))

### Styles

- switch UI font to IBM Plex Sans ([a483a8e](https://github.com/orazchollaev/invictus-tournament-maker/commit/a483a8e485e321406d031a15c642c2a3fcb6e755))

## [0.1.5](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.4...v0.1.5) (2026-05-16)

### Features

- **engine:** improve match simulation realism with balanced randomness and strength scaling ([db2170b](https://github.com/orazchollaev/invictus-tournament-maker/commit/db2170b6cab85ca3dfcb03c52f0f3f5a98eee004))
- **tournament:** add full reset functionality for match results and winner state ([a1a43a8](https://github.com/orazchollaev/invictus-tournament-maker/commit/a1a43a81bd02f0a5ce338baa9d2068b08356d35b))

### Chores

- **eslint:** correct unused-imports plugin configuration ([d69fd9f](https://github.com/orazchollaev/invictus-tournament-maker/commit/d69fd9f1a1e9737e4a6cdf3646f3eb502fe8dd6f))
- fix unused variables and improve TypeScript/ESLint compliance ([0bdaaca](https://github.com/orazchollaev/invictus-tournament-maker/commit/0bdaacaec99951b9dcc3e888b3ab8b8b54186b19))

## [0.1.4](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.3...v0.1.4) (2026-05-16)

### Features

- add details button and remove row click navigation ([dfe5a24](https://github.com/orazchollaev/invictus-tournament-maker/commit/dfe5a24bce151943a0e4408a49ae7dd11f7babd6))
- **simulation:** improve match algorithm (ongoing realism enhancements) ([17adddd](https://github.com/orazchollaev/invictus-tournament-maker/commit/17adddd0a63b84c9193fbda78c8493329ed5b291))
- **ui:** hide number input spin buttons ([db33176](https://github.com/orazchollaev/invictus-tournament-maker/commit/db33176c0808d98e663463440c6d79a30a2444a8))

## [0.1.3](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.2...v0.1.3) (2026-05-16)

### Features

- add elimination round table to tournament detail page ([c6f4bce](https://github.com/orazchollaev/invictus-tournament-maker/commit/c6f4bce3142e4ca0b0356287974bfb28ccb72a60))
- extract tournament detail page ([42a4c37](https://github.com/orazchollaev/invictus-tournament-maker/commit/42a4c37bad419b4cf8e81a83c8396b3c1765555f))

### Code Refactoring

- extract header into reusable component ([8be00eb](https://github.com/orazchollaev/invictus-tournament-maker/commit/8be00eb320f113843134de27c66279c975700197))

## [0.1.2](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.1...v0.1.2) (2026-05-16)

### Features

- add data reset functionality ([ded357b](https://github.com/orazchollaev/invictus-tournament-maker/commit/ded357b3c1f67bea803fbc4fc4eac927b9ba7f4b))

### Bug Fixes

- bracket layout positioning issue ([a39a2d4](https://github.com/orazchollaev/invictus-tournament-maker/commit/a39a2d4cbe1362baac315129c20bac2f2834f2e0))

## [0.1.1](https://github.com/orazchollaev/invictus-tournament-maker/compare/v0.1.0...v0.1.1) (2026-05-16)

### Features

- add select all option for team selection ([dc0a275](https://github.com/orazchollaev/invictus-tournament-maker/commit/dc0a275e2241feeec829033f029a337a3a388602))
- persist teams and tournaments in localStorage ([f652c1d](https://github.com/orazchollaev/invictus-tournament-maker/commit/f652c1d58bab937649b2519c9c6515224da9ef1c))

## 0.1.0 (2026-05-16)

### Features

- add initial MVP implementation ([7d49ee1](https://github.com/orazchollaev/invictus-tournament-maker/commit/7d49ee1ee0b211e89283399324731f26f69d5007))
