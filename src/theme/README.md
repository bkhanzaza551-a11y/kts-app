# App appearance

`ThemeProvider` restores and persists System / Light / Dark preferences. New installs
follow the phone appearance and update while the app is open. Saved manual choices
remain active until System is selected. The Appearance controls live in More;
Partner Mode has a sun / moon control in its header.

The existing screens use several legacy palettes. `native.js`, `Icon.js` and
`navigation.js` adapt these components by color role in light mode, so their
layout, events, refs and dark-mode styles remain intact. `themeColors.js` contains
the light palette and conversion rules. Import these adapters for shared UI;
do not mutate exported legacy color constants when changing appearance.

TradingView charts also receive the selected theme through their HTML options.
Video content retains its black viewing surface. Login, signup and onboarding
keep their original visuals inside a dark ThemeScope.

Tests cover preference restoration, persistence, delayed storage reads, native
component updates, style sizing, animated values and navigation render elements.
