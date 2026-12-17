# Missing Link

Indian stock research and supply-chain intelligence app built with React Native, Expo, TypeScript, Firebase, TradingView, and Gemini AI.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/home.png" alt="Home Screen" />
      <br />
      <sub><b>Home:</b> Live BSE indices and stock directory</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/stock-detail.png" alt="Stock Detail Screen" />
      <br />
      <sub><b>Stock Detail:</b> TradingView chart, AI brief, and broker handoff</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/splc-graph.png" alt="SPLC Supply Chain Graph" />
      <br />
      <sub><b>SPLC Explorer:</b> Interactive supplier, customer, and peer graph</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/splc-path.png" alt="Missing Link Path Finder" />
      <br />
      <sub><b>Find Link:</b> Shortest corporate supply-chain path finder</sub>
    </td>
  </tr>
</table>

## Features

- Live TradingView charts, company financials, and BSE indices (`SENSEX`, `BSE 500`)
- Interactive SPLC supply-chain graph, BFS shortest-path finder, and Tier-1/Tier-2 ripple simulator
- Cached Missing Link AI briefs for company research and scenario impact
- Firebase Auth (Email, Google, Apple) with Cloud Firestore watchlist sync and guest mode
- External order handoff to SEBI-registered brokers (Angel One, Groww, Zerodha Kite, Upstox, Dhan)

## Usage

1. Clone and install dependencies:
   ```bash
   git clone https://github.com/ifthenelsedigital/missinglink.git
   cd missinglink
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase Web App keys and `EXPO_PUBLIC_GEMINI_API_KEY` inside `.env`.

3. Start the app:
   ```bash
   npx expo start --web --port 8080   # Web browser
   npx expo start                     # Mobile (Expo Go / iOS / Android)
   ```

4. Verify types and lint:
   ```bash
   npx tsc --noEmit
   npx expo lint
   ```

## Disclaimer

For informational and research purposes only. Not SEBI-registered investment advice.
