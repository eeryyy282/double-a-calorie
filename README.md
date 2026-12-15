# Double A Calorie (A2Bot)

![Double A Calorie Logo](./LogoA2Calorie.png)

AI-powered WhatsApp calorie tracker built with Node.js, `@whiskeysockets/baileys`, and Google Gemini (`gemini-2.5-flash`) for conversational meal logging in direct and group chats.

Users onboard through a short chat flow to calculate a personalized daily calorie target, then log meals in everyday language (bot prompts and replies are in Bahasa Indonesia) without opening a separate tracking app.

## Key Features

- **6-Step Interactive Onboarding (`handleOnboarding`):** First-time senders are guided through weight (`20-300 kg`), height (`50-250 cm`), age (`10-100`), gender (`L` or `P`), activity level (`jarang`, `sedang`, or `aktif`), and goal (`turun`, `jaga`, or `naik`) with range and option validation. All interaction is conversational and state-driven; there are no slash commands.
- **Personalized Daily Target (`calculateTargetCalories`):** Calculates Basal Metabolic Rate (BMR) using the Mifflin-St Jeor equation (`10 * weight + 6.25 * height - 5 * age`, plus `5` for `L` or minus `161` for `P`), applies an activity multiplier (`1.2` for `jarang`, `1.55` for `sedang`, `1.725` for `aktif`), and adjusts TDEE by `-500 kcal` (`turun`), `0` (`jaga`), or `+300 kcal` (`naik`).
- **Chat-Based Calorie Estimation (`msgToAIProcess`):** Sends free-text meal descriptions along with the user's profile and current intake to `gemini-2.5-flash` via `@google/generative-ai`. The model returns structured JSON (`calories_detected` and `response_message`) formatted for WhatsApp with bold meal/calorie figures, bullet points, a visual block progress bar (`🟩`/`⬜`), and a brief goal-aligned tip.
- **Multi-User Support in Direct and Group Chats:** Keys each user record by `msg.key.participant || msg.key.remoteJid`, allowing multiple members in the same WhatsApp group to maintain separate profiles and calorie totals while ignoring self-sent (`fromMe`) and non-text messages.
- **Automatic Daily Calorie Reset (`resetDailyCaloriesIfNeeded`):** Tracks each user's `lastResetDate` as a `YYYY-MM-DD` date in the `Asia/Jakarta` timezone. On the first incoming message of a new calendar day, `caloriesConsumedToday` resets to `0`, `lastResetDate` updates to the current date, and `database.json` is saved before calling Gemini.
- **Local JSON Storage and Session Reconnection:** Persists user profiles and daily calorie totals in `database.json` and stores multi-file WhatsApp credentials in `auth_info_baileys/`. Reconnects automatically on transient disconnects and deletes `auth_info_baileys/` before reconnecting when `DisconnectReason.loggedOut` occurs.

## Architecture & Message Flow

The bot entry point is [`index.js`](./index.js), while pure calorie target calculations and `Asia/Jakarta` daily reset logic live in [`src/calorie-utils.js`](./src/calorie-utils.js) with unit tests in [`test/calorie-utils.test.js`](./test/calorie-utils.test.js). On startup, `index.js` loads `API_KEY` from `.env`, initializes the `gemini-2.5-flash` model, ensures `database.json` exists, and opens a Baileys WhatsApp Web socket (`connectToWhatsApp`).

```mermaid
flowchart TD
    A["Incoming WhatsApp messages.upsert"] --> B{"Valid text & not fromMe?"}
    B -- "No" --> Z["Ignore event"]
    B -- "Yes" --> C["Resolve senderId (participant || remoteJid)"]
    C --> D["Read user record from database.json"]
    D --> E{"User exists?"}
    E -- "No" --> F["Create user (ASK_WEIGHT, lastResetDate), save database.json, prompt weight"]
    E -- "Yes" --> G{"onboardingStep !== DONE?"}
    G -- "Yes" --> H["handleOnboarding() validates step; ASK_GOAL runs calculateTargetCalories()"]
    H --> I["Save database.json and send next prompt or summary"]
    G -- "No" --> R{"New Asia/Jakarta day? (resetDailyCaloriesIfNeeded)"}
    R -- "Yes" --> S["Reset caloriesConsumedToday to 0, update lastResetDate, save database.json"]
    R -- "No" --> J["Send composing presence"]
    S --> J
    J --> K["Call Gemini (gemini-2.5-flash) via @google/generative-ai"]
    K --> L["Strip code fences and parse JSON (calories_detected, response_message)"]
    L --> M{"calories_detected > 0?"}
    M -- "Yes" --> N["Add to caloriesConsumedToday, update lastActive, save database.json"]
    M -- "No" --> O["Skip calorie increment"]
    N --> P["Send response_message via sock.sendMessage"]
    O --> P
```

### Project Structure

```text
double-a-calorie/
├── index.js                  # WhatsApp socket setup, onboarding flow, persistence, and Gemini prompt handler
├── src/
│   └── calorie-utils.js      # Pure BMR/TDEE target calculation and Asia/Jakarta daily calorie reset helpers
├── test/
│   └── calorie-utils.test.js # Unit tests using Node's built-in node:test and node:assert/strict
├── package.json              # Scripts (start, test) and project dependencies
└── .env.example              # Environment variable template for API_KEY
```

Runtime files created locally (ignored by Git):

- `auth_info_baileys/`: Multi-file WhatsApp Web authentication state managed by Baileys.
- `database.json`: Local JSON store with `{ "users": { "<senderId>": { ... } } }`.

## Tech Stack

| Category | Package / Technology |
| --- | --- |
| Runtime | Node.js `20+` (CommonJS, built-in `fs` and `path`) |
| WhatsApp Client | `@whiskeysockets/baileys` (`^7.0.0-rc.9`) |
| AI SDK & Model | `@google/generative-ai` (`^0.24.1`), `gemini-2.5-flash` |
| Terminal QR Code | `qrcode-terminal` (`^0.12.0`) |
| Configuration | `dotenv` (`^16.4.5`) |
| Persistence | Local JSON file (`database.json`) |
| Testing | Node.js built-in test runner (`node:test`, `node:assert/strict`) |

## Prerequisites & Local Setup

### Prerequisites

- **Node.js 20+** and **npm** (required by `@whiskeysockets/baileys`)
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/)
- A **WhatsApp account** to link via QR code (a dedicated secondary number is recommended)

### Setup Steps

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/eeryyy282/double-a-calorie.git
   cd double-a-calorie
   npm install
   ```

2. Create a local `.env` file from `.env.example`:

   ```bash
   # macOS / Linux
   cp .env.example .env
   ```

   ```powershell
   # Windows PowerShell
   Copy-Item .env.example .env
   ```

   Open `.env` and set your Gemini API key:

   ```dotenv
   API_KEY=your_google_gemini_api_key_here
   ```

   If `API_KEY` is missing or empty, `index.js` logs an error and exits immediately.

3. Start the bot:

   ```bash
   npm start
   ```

4. Scan the QR code printed in your terminal using WhatsApp on your phone (**Linked Devices -> Link a Device**). Once connected, the terminal prints:

   ```text
   ✅ A2Bot Terhubung (Mode Personalisasi)
   ```

## Example Usage

All bot prompts and replies are in **Bahasa Indonesia**.

1. **First-time onboarding:** Send any message (for example, `Halo`) to the bot in a direct chat or group chat. `A2Bot` asks six questions in sequence:
   - Weight in kg (e.g., `65`)
   - Height in cm (e.g., `170`)
   - Age in years (e.g., `24`)
   - Gender (`L` or `P`)
   - Activity level (`Jarang`, `Sedang`, or `Aktif`)
   - Goal (`Turun`, `Jaga`, or `Naik`)

   After the final answer, the bot calculates and saves your `dailyCalorieTarget` and replies with a summary (for example, `🎯 *Kebutuhan Kalori Harianmu:* 1920 kkal`).

2. **Logging meals in chat:** Send natural-language messages describing what you ate or drank:
   - `Makan nasi goreng dan telur dadar`
   - `Minum es kopi susu gula aren`
   - `Ngemil pisang goreng 2 potong`

   `A2Bot` replies with an estimated calorie breakdown and updated progress:

   ```text
   🍽️ *Nasi Goreng* (~300 kkal)

   📊 *Status Harian:*
   1500 / 2000 kkal
   🟩🟩🟩🟩⬜ 75%

   💡 _Jangan lupa minum air ya!_
   ```

   Non-food messages return `calories_detected: 0` so your stored calorie total is not incremented.

## Testing

Run the unit test suite using Node's built-in test runner (no extra test dependencies required):

```bash
npm test
```

You can also verify the entry-point syntax without starting the WhatsApp client:

```bash
node --check index.js
```

The suite in [`test/calorie-utils.test.js`](./test/calorie-utils.test.js) covers Mifflin-St Jeor BMR/TDEE target calculations for male (`L`) and female (`P`) profiles across activity levels and goals (`turun`, `jaga`, `naik`), `Asia/Jakarta` date formatting, and daily calorie reset behavior across day boundaries.

GitHub Actions (see [`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) automatically runs `npm ci`, the syntax checks, and `npm test` on Node.js `20` for every push and pull request targeting `main`. The workflow needs no secrets and never starts the WhatsApp client.

## Disclaimers

- **Health & Nutrition Estimation:** Calorie figures and dietary suggestions are generated by Google Gemini (`gemini-2.5-flash`) from free-text descriptions. They are approximate estimates for casual tracking only and are not a substitute for professional medical or clinical nutrition advice.
- **Unofficial WhatsApp Client:** This project uses `@whiskeysockets/baileys`, an unofficial WhatsApp Web API library. Use a secondary phone number and avoid bulk or automated spam messaging to reduce the risk of account restrictions.

## License

This project is licensed under the **MIT License**. See [`LICENSE`](./LICENSE) for details.
