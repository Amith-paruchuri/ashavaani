<p align="center">
  <img src="docs/assets/hero.png" alt="AshaVaani: she speaks in her own language, the register writes itself, Saheli catches the danger signs" width="100%">
</p>

<p align="center">
  <a href="https://ashavaani-eight.vercel.app"><img alt="Live app" src="https://img.shields.io/badge/live_app-open-2E7D4F?style=for-the-badge"></a>
  <a href="#run-it"><img alt="Docker: one command" src="https://img.shields.io/badge/docker-one_command-1B2240?style=for-the-badge"></a>
  <a href="#22-indian-languages"><img alt="22 Indian languages" src="https://img.shields.io/badge/languages-22_Indian-C8175F?style=for-the-badge"></a>
  <a href="#run-it"><img alt="No keys needed" src="https://img.shields.io/badge/keys-none_needed-F4A31B?style=for-the-badge"></a>
</p>

<p align="center"><b>The ASHA and the woman just talk. AshaVaani fills the visit register, and Saheli, its intelligence layer, flags the danger signs and tells the ASHA when to refer.</b><br>
Built by Dr Amith Paruchuri, final-year medical student at AIIMS New Delhi, for <i>Scaler x Wispr Flow: India Runs on Voice</i> (Healthcare).</p>

**▶ Try it in one click.** Each button opens the live app and plays a full visit by itself:

<p align="center"><a href="https://ashavaani-eight.vercel.app/?demo=sunita"><img src="https://img.shields.io/badge/%E2%96%B6_Sunita%2C_34_weeks-red%3A_possible_preeclampsia-C42B2B?style=for-the-badge" alt="Sunita, 34 weeks: red, possible preeclampsia"></a> <a href="https://ashavaani-eight.vercel.app/?demo=pooja"><img src="https://img.shields.io/badge/%E2%96%B6_Pooja%2C_28_weeks-red%3A_baby_moving_less-C42B2B?style=for-the-badge" alt="Pooja, 28 weeks: red, baby moving less"></a> <a href="https://ashavaani-eight.vercel.app/?demo=meena"><img src="https://img.shields.io/badge/%E2%96%B6_Meena%2C_36_weeks-amber%3A_recheck-E9A227?style=for-the-badge" alt="Meena, 36 weeks: amber, recheck"></a> <a href="https://ashavaani-eight.vercel.app/?tour=1"><img src="https://img.shields.io/badge/%E2%96%B6_Walkthrough-8_steps-1B2240?style=for-the-badge" alt="8-step walkthrough"></a></p>

---

## The problem

<img src="docs/assets/scale.jpg" alt="India map coloured by the language ASHAs speak in each state, with dots for ASHA workers in every state: about 10 lakh ASHAs, one for every 1,000 people, 2.9 crore pregnancies a year" width="100%">

In most Indian villages the first health worker a family sees is an **ASHA**: a woman from the same village with a few weeks of training, not a doctor. There are about **10 lakh** of them, one for every 1,000 people, looking after **2.9 crore** pregnancies a year.

<img src="docs/assets/twice.jpg" alt="Every visit written twice: by hand in a notebook at the doorstep, then typed into a government portal, about 15 minutes of writing a visit" width="100%">

Every visit is written **twice**: by hand at the doorstep, then again into a government portal.

<img src="docs/assets/words.jpg" alt="Sunita, 34 weeks pregnant, says in Hindi: two days of severe headache, swollen feet, blurred vision. These are warning signs of preeclampsia: refer today" width="100%">

And the words that matter most are easy to miss. To a busy ASHA this sounds like tiredness. To a doctor it is **preeclampsia**, a leading cause of mothers dying in India. The words were spoken out loud; nobody knew what they meant.

## The app, live

<table>
<tr>
<td width="50%" align="center"><img src="docs/assets/live-register.gif" alt="Live app: Sunita's Hindi words stream in, danger words light up and the visit register fills itself" width="300"><br><b>She talks, the register fills itself</b><br>Words stream in live in her language. Danger words light up; BP, weight and signs land in the register.</td>
<td width="50%" align="center"><img src="docs/assets/saheli-red-flags.gif" alt="Saheli listens to the live transcript, highlights red-flag phrases and collects them: severe headache, swelling, blurred vision, BP 150/100, burning urine" width="300"><br><b>Saheli catches every red flag</b><br>Not only a checklist: any complaint she mentions is kept, and the right next question is asked out loud.</td>
</tr>
</table>

| | Paper register | Generic voice notes | **AshaVaani** |
|---|:---:|:---:|:---:|
| **Visit recorded by just talking** | ✗ by hand | ✓ audio only | **✓ filled into the register** |
| Danger signs flagged with the exact reason | ✗ | ✗ | **✓** |
| Any complaint kept, next question suggested | ✗ | ✗ | **✓ Saheli** |
| 22 Indian languages | n/a | some | **✓** |
| Referral note in Hindi and English, call 108 | ✗ | ✗ | **✓ one tap** |
| Ready in the fields JANANI, U-WIN, NCD portal use | ✗ typed again | ✗ | **✓** |
| Works with no paid key | ✓ | depends | **✓ rules and browser voice** |

## How a visit works

<img src="docs/assets/visit.jpg" alt="One visit start to finish: consent, she speaks, the ASHA adds findings, read back, red flags" width="100%">

<img src="docs/assets/saheli.jpg" alt="Saheli, AshaVaani's intelligence layer: live transcript with red flags; she says it burns when passing urine, Saheli asks about fever or back pain" width="100%">

<img src="docs/assets/refer.jpg" alt="Red flag found: possible preeclampsia, refer today, with a bilingual referral note already written" width="100%">

## 22 Indian languages

<img src="docs/assets/langs.jpg" alt="India map with each state coloured by its language and labelled in its own script: 22 Indian languages, one app" width="100%">

## Government portals

<img src="docs/assets/portals.jpg" alt="One visit prepared for JANANI, U-WIN, the NCD portal and ABDM, linked to her ABHA number" width="100%">

Every visit is linked to her ABHA number and prepared in the fields JANANI, U-WIN and the NCD portal use. Nothing is submitted automatically yet; these portals have no public API for third-party apps, so real submission would go through a State NHM integration.

## What it depends on, and how it launches

| It depends on | For | If it gets costly or stops |
|---|---|---|
| **Sarvam AI** | Speech-to-text in 22 languages, Saheli, spoken questions | Free Chrome voice for Hindi and Hinglish, and a fixed question list |
| **Vercel** | Hosting the live app and its small server functions | Docker: the same app starts on any server with one command |
| **Danger rules** (our own code) | Red, amber or green, with the reason | Always on: a referral never waits on AI or a paid service |

Speech and AI each sit behind one small file (`lib/sarvam.js`, `lib/ai.js`), so another provider can be swapped in. Per-visitor and daily limits keep costs predictable.

**Launch:** a pilot with one block's ASHA workers, their ANM and PHC doctor, measuring minutes saved and danger signs caught. It is a web app on her own Android phone, nothing to install, taught at the monthly ASHA meeting. Free for ASHAs, adopted district by district through State NHM, then linked to ABHA records and the portals.

## Run it

```bash
docker compose up --build
```

Open **http://localhost:3000** in Chrome. **No keys and no `.env` file are needed.** Features that need a key say "key not set" and the app keeps working with the free browser voice and the fixed rules.

```bash
npm install && npm run build && npm start   # without Docker
npm test                                     # 23 tests: rules engine, Hindi parsing, Saheli's output checks
```

Optional: copy `.env.example` to `.env` and set `SARVAM_API_KEY` to switch on 22-language speech and Saheli.

**Demo without a microphone:** on the visit screen press **▶ Sample** for a scripted Hindi narration, or type into the box above the mic. The sample women cover each outcome: Sunita (red, possible preeclampsia), Pooja (red, reduced fetal movement), Meena (amber) and Rekha (green).

## No-key design

| Part | How it works | Key needed? |
|---|---|---|
| Speech to text | Browser Web Speech API, `hi-IN` (Chrome or Edge) | No |
| More languages | Sarvam speech-to-text (saaras), all 22 Indian languages, through our server so the key never reaches the browser. Other languages are also translated to English so the danger rules can read them | Optional: `SARVAM_API_KEY` |
| Text to speech | Sarvam voice when the key is set, otherwise the browser's Hindi voice | Optional |
| Extraction | Our own lexicon of Hindi, Hinglish and Devanagari symptom words, Hindi number words ("ek sau pachaas"), negation ("khoon nahi aaya") | No |
| Danger rules | Our own deterministic engine, unit tested | No |
| Saheli, the intelligence layer | Listens to the whole visit, keeps every complaint (e.g. burning urine), flags red flags, asks the next questions out loud, flags talk that is not about health. Without the key a fixed checklist suggests the questions | Optional |
| AI second opinion | Reads each visit and adds concerns for the ASHA to check. It can never clear a rule's alert | Optional |
| Map | OpenStreetMap tiles through Leaflet | No |
| Storage | Browser localStorage; nothing is stored on a server | No |

## Danger rules

| Level | Any one of these |
|---|---|
| **Red: refer today** | BP 160/110 or higher; BP 140/90 or higher with headache, blurred vision, upper stomach pain or swelling of face or hands; any vaginal bleeding; convulsions; leaking fluid; reduced or absent fetal movement; breathlessness at rest; high fever |
| **Amber: recheck in 2 to 3 days** | BP 140/90 or higher without the symptoms above; mild swelling of feet only |
| **Green** | None of the above |

Every alert names the rule that triggered it. The app never says a woman is safe, never gives a final diagnosis ("sambhavit", possible) and always advises referral, never treatment.

## Code

```
src/lib/lexicon.js   symptom words in Hindi, Hinglish and Devanagari
src/lib/extract.js   numbers, BP, weight, negation, record building, corrections
src/lib/rules.js     red / amber / green danger engine and follow-up questions
src/lib/coach.js     Saheli on the page: checklist, live understanding, merging AI findings
src/lib/speech.js    live speech in, Hindi speech out
lib/ai.js            Saheli and the second opinion (server side), with output checks
lib/sarvam.js        Sarvam speech-to-text and text-to-speech, with usage limits
src/screens/         map, visit, alert (with referral slip), portals, summary
server.js            serves the app and the API routes; api/ is the same for Vercel
tests/               engine tests
```

## Safety

AshaVaani is a prototype for decision support, not a medical device. It does not diagnose. Findings come from a home visit and need clinical confirmation. All patient data in this repository is fictional.

## Credits

- India state map: simplified from [India state boundaries](https://github.com/datameet/maps) by the [DataMeet India community](http://datameet.org/), based on the Survey of India ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Speech in 22 Indian languages, Saheli and the AI second opinion: [Sarvam AI](https://www.sarvam.ai/).
- Village map tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Portal logos are shown only to identify the portals; AshaVaani is not affiliated with or endorsed by them.
