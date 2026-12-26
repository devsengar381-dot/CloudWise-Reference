# CloudWise
Problem 2 · Service-model and cost advisor

Compare five monthly plans, model traffic spikes and share cloud workload scenarios.

This is an AI-generated reference implementation. Personal information is intentionally omitted. No public deployment, official commit history or submission is included.

## System parameters
Open public/engine.js. All pricing and capacity values live in rates. The simulator repeats a 24-hour day for 30 days. It rounds up demand at 70% utilisation with at least one instance. It assumes immediate scale-down and a one-hour scale-up delay including the previous day's final hour. A breach occurs when traffic exceeds actual serving capacity. Above-target load is flagged separately.

Fixed waste is unused VM-hours divided by peak VM-hours. Savings compare planned advance scaling with fixed peak to avoid counting outages as savings. Reserved VMs cover all 720 hours. The mixed plan checks zero and each distinct demand level because cost varies linearly between these values. Cloud totals include storage and outbound data, including SaaS. On-site totals use peak Large equivalents, 36-month depreciation and monthly upkeep per server. These are explicit modelling assumptions.

## Technical architecture
![Deployment design](Architecture.png)

- Static UI on Vercel (managed hosting) loads the same engine used in the API, so changes render immediately.
- Node.js serverless functions (FaaS) handle validation, estimates and sharing without local production state.
- MongoDB Atlas (DBaaS) persists scenarios across redeployments. The driver connection is reused. No object storage is required. The app itself offers a SaaS-style interface.
- The evaluator can use the public interface without an account. Scenario links allow anyone with the URL to read that workload. Use fictional data only. History stores up to 20 recent references in this browser. Add write throttling and retention controls before broad public access.

## Zero-cost plan
Vercel Hobby and Atlas Free are the intended targets. No hosting accounts or payment details are needed for local use. Do not upgrade or enter a card. Verify actual service tiers before deployment.

## Scaling to 800 users
Static assets can be cached at the edge. Chart changes run locally. Simultaneous saves could exhaust database connections or write throughput first. Use bounded concurrency, a shared connection pool per warm function, rate limits and retries with backoff. Test request latency and failures before claiming a capacity figure.

## Setup and API
### Open immediately
Extract the ZIP and open CloudWise.html in Chrome or Edge. This self-contained edition uses browser storage. Links work in the same browser at the same file location. It does not run the API.

### Run the full project
From the extracted CloudWise folder with Node.js 20 or newer, run:

```sh
node test.cjs
node server.js
```

Open http://127.0.0.1:4173/ in the same computer's browser. Local mode writes .data/ files. No npm installation is needed for local JSON mode. If the port is busy, set PORT to a different number. Stop with Ctrl+C.

### Optional cloud configuration
Run npm install to obtain the MongoDB driver when using Atlas. Use a dedicated database user restricted to read/write access to cloudwise. Authorize the intended server network only. Set MONGODB_URI in the runtime environment, never in the frontend. ROLL_NO is optional locally. COMMIT_SHA is a fallback when VERCEL_GIT_COMMIT_SHA is unavailable. Use the actual Git revision. See .env.example for variable names. The server reads process.env directly.

For Vercel import the project root containing vercel.json using the Other preset and public as output directory. Configure runtime variables and verify the health JSON, estimates, save and reload after deployment. Production refuses to persist to local disk.

- GET /health returns roll_no, problem and commit. Local defaults are null, 2 and local.
- POST /api/estimate returns model, rationale, hourly schedule, breach indices, plan breakdown and mixed plan.
- POST /api/scenarios accepts the same JSON and returns the saved record with _id.
- GET /api/scenarios/{id} retrieves a saved workload.
- GET /scenario/{id} loads that scenario in the UI.

Use Content-Type application/json. Size 0, 1 and 2 mean Small, Medium and Large. Users range from 1 to 10 million. Storage and monthly transfer are whole GB. Each traffic value is requests per second. These three quantities allow 0 to 1 million. Example:

```json
{"users":1000,"size":0,"storage":100,"transfer":500,"traffic":[18,12,8,7,9,24,60,120,310,470,540,390,260,330,450,370,250,160,95,74,48,35,30,21],"os":false,"campus":true,"standard":false,"community":false}
```

## Important links
Local app http://127.0.0.1:4173/ and health http://127.0.0.1:4173/health. These are not public URLs. Architecture.png and Demo.md are included.

## AI disclosure
ChatGPT / Codex generated the reference code, tests, architecture diagram and walkthrough. No personal declaration has been made.
