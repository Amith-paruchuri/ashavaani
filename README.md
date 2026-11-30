# AshaVaani · आशावाणी

**Voice help for ASHA workers on antenatal home visits.** The woman speaks, the ASHA speaks, and AshaVaani turns both into a health record, checks it for pregnancy danger signs with fixed medical rules, and tells the ASHA in Hindi what to ask next and when to refer.

Built for Scaler x Wispr Flow, "India Runs on Voice" (Healthcare), by Dr Amith Paruchuri, MBBS, AIIMS New Delhi.

Live app: https://ashavaani-eight.vercel.app (Sarvam speech switched on: speak in any of 22 Indian languages)

Backup link: https://amith-paruchuri.github.io/ashavaani/ (free browser voice, Hindi and Hinglish, open in Chrome)

## The problem

In most Indian villages the first health worker a family sees is an ASHA: a woman from the same village with a few weeks of training, not a doctor. There are about 10 lakh of them. Every day she visits pregnant women and writes everything by hand into registers.

A woman 8 months pregnant says: "Do din se sar mein bahut dard hai, pair sooj gaye hain, aankhon ke aage dhundhla dikhta hai." To a busy ASHA this sounds like tiredness. To a doctor it is a warning sign of preeclampsia, a leading cause of maternal death in India. The words were spoken out loud, and nobody knew what they meant.

## What the app does

1. **Consent** by voice ("haan" / "nahi").
2. **Speak**: the woman describes her problems in Hindi, then the ASHA says what she found ("BP 150 by 100, dono pairon mein sujan, weight 62 kilo"), all on one screen. Danger words are highlighted live and each finding is written onto the register as it is recognised. When the talking stops, the app moves on by itself.
3. **Check: read-back and correction**: the app reads the values aloud and asks "Sahi hai?". The ASHA says "haan" or corrects by voice ("Nahi, BP 140 by 100"). Impossible values (BP 1500, weight 600) are rejected with a spoken re-ask.
4. **Danger check** by a deterministic rules engine (not AI): red, amber or green, with the exact reason.
5. **Follow-up questions** spoken one by one, answered by voice; the record and alert update.
6. **Referral slip** in Hindi and English (print or save as PDF), 108 call button, and a daily summary with the visit in register format.

Around the visit:

- **App language**: Hindi or English for every button and label (chosen on the sign-in screen or in Settings). Voice prompts to the woman stay in Hindi.
- **Map-first home** with a bottom tab bar: Map, Visits, a voice button in the middle (say a woman's name to open her visit), Portals and Settings.
- **Sign-in screen** with a one-tap **demo** button. The prototype login stays on the device; a real launch uses the State NHM login with OTP.
- **Village map** of the ASHA's beat (OpenStreetMap, no key): every house as a pin, coloured by who needs care there: pregnant woman (pink), child due for immunisation (blue), BP or diabetes follow-up (purple). Pregnant women's pins take the alert colour after a visit. Tap a house to see who lives there, start her visit, or get directions.
- **BP and sugar trends, and GDM**: each woman's readings across the pregnancy are charted against the 140/90 and sugar 140 lines. A 2-hour 75 g OGTT value of 140 mg/dL or more flags possible gestational diabetes (national GDM guideline) and advises referral to the medical officer.
- **Vaccine and BP / sugar visits**: tap a blue or purple house and speak once. For a child, the app ticks off the vaccines that were due and checks the WHO / IMNCI danger signs (not feeding, vomiting everything, fits, very drowsy, fast breathing). For an elder, it reads BP and sugar and checks for heart attack or stroke signs. Red, amber or green with the reason, a ring on the house pin, and the result in the U-WIN and NCD portal exports. Cut-offs in `src/lib/care.js` (`NCD_LIMITS`), to be reviewed by a clinician before any pilot.
- **Languages**: the ASHA picks every language she hears on her round. Hindi and Hinglish work end to end today; Bhojpuri, Marathi, Bengali, Telugu, Tamil and Kannada are listed as coming next.
- **Government portals**: JANANI, U-WIN and the NCD portal have no public API for outside apps, so each visit is prepared in their fields with JSON export, and the screen says so plainly. ABDM has a public developer sandbox and is the next step (health information provider, with the woman's consent). The U-WIN and NCD logos are shown only to identify the portals; AshaVaani is not affiliated with them.

## Run it

```bash
docker compose up --build
```

Open http://localhost:3000 in **Chrome**. No keys and no `.env` file are needed.

Without Docker:

```bash
npm install && npm run build && npm start
```

Tests (rules engine and Hindi parsing):

```bash
npm test
```

### One-tap demo

After **Try the demo**, press **▶ Watch the demo** on the map. Sunita's whole visit plays by itself in about 40 seconds: consent, speech, check, red alert, follow-up questions and the referral slip.

### Demo without a microphone

On the visit screen, press **नमूना आवाज़ · Sample** to play a scripted Hindi narration for each step, or type into the box above the mic. The four sample women cover each outcome: Sunita (red, possible preeclampsia), Pooja (red, reduced fetal movement), Meena (amber) and Rekha (green).

## No-key design

| Part | How it works | Key needed? |
|---|---|---|
| Speech to text | Browser Web Speech API, `hi-IN` (Chrome or Edge) | No |
| More languages | Sarvam speech-to-text (saaras), all 22 Indian languages, through our server so the key never reaches the browser. Other languages are also translated to English so the danger rules can read them | Optional: `SARVAM_API_KEY` |
| Text to speech | Browser SpeechSynthesis, Hindi voice | No |
| Extraction | Our own lexicon of Hindi, Hinglish and Devanagari symptom words, Hindi number words ("ek sau pachaas"), negation ("khoon nahi aaya") | No |
| Danger rules | Our own deterministic engine, unit tested | No |
| Map | OpenStreetMap tiles through Leaflet | No |
| Storage | Browser localStorage, nothing leaves the device except speech audio sent to the browser's recogniser | No |
| AI second opinion | Same `SARVAM_API_KEY`: Sarvam's chat model reads each visit and adds concerns for the ASHA to check. It can never clear a rule's alert. Without the key the fixed rules work alone | Optional |
| Saheli, the intelligence layer | Same `SARVAM_API_KEY`: listens to the whole visit, keeps every complaint (not only the danger list, e.g. burning urine), flags red flags, asks the next questions out loud, and flags talk that is not about health. Without the key a fixed checklist suggests the questions | Optional |

Chrome's speech recognition sends audio to Google's servers, so live voice needs internet. With `SARVAM_API_KEY` set (`SARVAM_API_KEY=... docker compose up --build`), the mic switches to Sarvam: the ASHA presses the mic, speaks in any of the 22 Indian languages, presses again, and the words appear. The Vercel link runs the same Sarvam route as a small server function (`api/stt.js`), with a per-visitor and daily limit. The GitHub Pages backup has no server, so it always uses the free browser voice.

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
src/lib/speech.js    browser speech recognition and Hindi text to speech
src/screens/         Home, Visit, Alert (with referral slip), Summary
server.js            serves the app, /api/health, /api/config
tests/               engine tests
```

## Safety

AshaVaani is a prototype for decision support, not a medical device. It does not diagnose. Findings come from a home visit and need clinical confirmation. All patient data in this repository is fictional.

Government portals (JANANI, NCD portal, U-WIN) have no public API for third-party apps. AshaVaani prepares visit details in the format these registers need; real submission would go through a State NHM integration.

## Credits

- India state map: simplified from [India state boundaries](https://github.com/datameet/maps) by the [DataMeet India community](http://datameet.org/), based on the Survey of India ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Speech recognition in 22 Indian languages and the AI second opinion: [Sarvam AI](https://www.sarvam.ai/).
- Village map tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
