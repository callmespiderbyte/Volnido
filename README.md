<img src="mac/icon.svg" width="112" alt="Volnido logo: a white bird on blue">

# Volnido

**Please close this app.\***

\*When you're done. Then go and enjoy the life you're building.

Most apps want your attention. Volnido gives it back. It's one calm place to manage your entire freelance business: clients, projects, tasks, notes, hours, invoices, costs, savings and tax.

Set what you need each month and what you're saving for. When a payment arrives, Volnido suggests how much to put aside for tax and how much goes to each goal. The tax part is an estimate based on your own percentage, not tax advice.

![The Hub: today's numbers, a running timer and the tasks for later this week. The studio shown is made up.](docs/hub.jpg)

- Works without an account
- Saves your data on your computer
- Exports everything, any time
- Open source under the AGPL

The AI Assistant is optional and stays off until you add your own key. If you use it, what it reads goes to the AI company you chose.

## Things the app doesn't have

- **A phone app.** You don't need to be checking work all the time.
- **Streaks.** A day off shouldn't break anything.
- **An inbox.** You have enough of those.

## Where it stands

Volnido is in beta, currently 0.9.0, for macOS 13 or newer. The Windows source is here too, but it hasn't been tried on a real Windows PC yet. There are no downloads on this page yet. The name is a working title.

## Build it

You need Python 3 and Node.js. From this folder:

```sh
python3 build.py
```

This makes `out/prototype.html`, a browser version with a made-up studio, and `out/app/`, the page inside the desktop app, which starts blank.

- **Mac app:** `python3 mac/build.py`. The top of that file lists what it needs. It builds on any system.
- **Windows app:** `python3 win/build.py`. The top of that file lists what it needs.

| Folder | What's inside |
| --- | --- |
| `src/` | The app itself: plain JavaScript, HTML and CSS |
| `lang/` | Translations |
| `mac/`, `win/` | The small native window around the page |
| `fonts/` | Fonts for invoice PDFs |
| `tools/` | Scripts for translations and fonts |
| `t/` | Tests (Playwright). They expect the code in `/home/user/verve` |

## The name

Volnido joins two Italian words: *volare*, to fly, and *nido*, nest. The app is your nest that looks after your business, so you're free to fly and enjoy the life you're building.

## Licence

Copyright (C) 2026 Jomiro Eming. Volnido is free software under the [GNU Affero General Public License, version 3](LICENSE).

The licence covers the code, not the Volnido name and logo. If you share a changed version, please give it its own name and logo. The details are in [NAME-AND-LOGO.md](NAME-AND-LOGO.md).

As an additional permission under section 7 of that licence, you may combine Volnido with Microsoft's WebView2 loader (`win/WebView2Loader.dll`) and share the result, without providing the loader's source code.

Libraries and fonts by others keep their own licences, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
