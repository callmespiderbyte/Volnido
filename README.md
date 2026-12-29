<img src="mac/icon.svg" width="112" alt="Offlance logo: a white upside-down power symbol on blue">

# Offlance

**Please close this app.\***

\*When you're done. Then go and enjoy the life you're building.

Offlance is a free, open-source desktop app for freelancers on Mac, with a Windows version in testing. It keeps clients, projects, tasks, time tracking, invoices, costs and savings in one place.

Most apps want your attention. Offlance gives it back. It's one calm place to manage your entire freelance business: clients, projects, tasks, notes, hours, invoices, costs, savings and tax.

Set what you need each month and what you're saving for. When a payment arrives, Offlance suggests how much to put aside for tax and how much goes to each goal. The tax part is an estimate based on your own percentage, not tax advice.

![The Hub: today's numbers, a running timer and the tasks for later this week. The studio shown is made up.](docs/hub.jpg)

- Works without an account
- Saves your data on your computer
- Exports everything, any time
- Open source under the AGPL

The AI Assistant is optional and stays off until you set it up. With your own key, what it reads goes to the AI company you chose. With Ollama, it stays on your Mac.

## Things the app doesn't have

- **A phone app.** You don't need to be checking work all the time.
- **Streaks.** A day off shouldn't break anything.
- **An inbox.** You have enough of those.

## Questions

### Is Offlance really free?

Yes. Everything in the app today stays free, with no limit on clients, projects, tasks or invoices. A paid Pro plan with additional features will follow after the beta.

### Is there a free invoicing app for freelancers in Germany?

Offlance is one. It makes invoices with VAT, or with the § 19 UStG note for small businesses. The app and its invoices can be in German, and it can add e-invoice data.

### Does Offlance make ZUGFeRD e-invoices?

Yes, on Mac. Business clients get a normal PDF with the e-invoice data inside (ZUGFeRD), and public offices get an XRechnung file. Sample invoices passed the technical checks, but we haven't tried them in a real accounting program or public portal yet.

### Does it work offline?

Yes. Your data is saved on your own computer and you don't need an account. Two things go online: the optional AI Assistant, if you use it with your own key, and sending an email, which opens in your own email app or webmail.

### Does Offlance do my taxes?

No. It estimates what to put aside, using a percentage you set, and puts your invoices, costs and receipts in one download for your accountant. It doesn't file anything, and it isn't tax advice.

### Can I bring my work over from other apps?

Yes, on Mac. Offlance reads export files from 40 apps, such as Notion, Trello, Asana and Toggl Track, and other CSV or Excel files. You check everything before it's saved. We've only tested it with sample files so far, so look closely.

### Is there a Windows version?

It's in testing and hasn't been tried on a real Windows PC yet. It's also a few versions behind, so e-invoices and importing from other apps are missing. On Mac, you need macOS 13 or newer.

## Where it stands

Offlance is in beta, currently 0.9.4, for macOS 13 or newer. The Windows source is here too, but it hasn't been tried on a real Windows PC yet. There are no downloads on this page yet. Until 29 December 2026, the app was called Volnido.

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

## What does Offlance mean?

It's "off" and "freelance" in one word. The app looks after your business, so you can switch off and enjoy the life you're building. That's why the logo is a power button, turned upside down. Don't get so caught up in making a living that you forget to make a life.

## Licence

Copyright (C) 2026 Jomiro Eming. Offlance is free software under the [GNU Affero General Public License, version 3](LICENSE).

The licence covers the code, not the Offlance name and logo. If you share a changed version, please give it its own name and logo. The details are in [NAME-AND-LOGO.md](NAME-AND-LOGO.md).

As an additional permission under section 7 of that licence, you may combine Offlance with Microsoft's WebView2 loader (`win/WebView2Loader.dll`) and share the result, without providing the loader's source code.

Libraries and fonts by others keep their own licences, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
