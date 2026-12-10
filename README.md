# CardWise | Personalized Credit Card Rewards Optimization

An educational UCF IDS 4939 capstone prototype. Upload a **redacted CSV** of transactions or try the synthetic sample to explore estimated cash-back rewards based on existing spending.

## Features
- CSV import with `Date`, `Description`, and `Amount` columns
- Positive or negative purchase convention
- Rule-based transaction categories, manual corrections, and transfer exclusions
- Spending breakdown and annualized reward estimates
- Ten **hypothetical** card profiles, including bonus rates, annual fees, and annual category caps
- Client-side processing: statements stay in the user's browser and are not uploaded

## Try it
Open `index.html` locally or serve with `python -m http.server 8000`, then select **Try sample statement** or upload a synthetic/redacted CSV. Set the number of complete months represented and check categories for accuracy.

## Tests
Run `node test.js` with Node.js 18 or newer. The test script checks CSV parsing, categorization, exclusions, annualization, rewards caps, and rankings.

## Publish with GitHub Pages
Open repository **Settings → Pages → Build and deployment**. Select **Deploy from a branch**, choose branch **main** and folder **/(root)**, then save. Once GitHub publishes the site, the expected URL is https://sebasgonz0824.github.io/cardwise/.

## Limitations
The ten card profiles are **fictional teaching examples**, not real issuer products or live offers. The MVP does not handle PDF uploads, interest charges, signup bonuses, approval eligibility, point valuation, or issuer merchant category coding. Calculations assume balances are repaid in full and spending patterns persist. Transaction classification is heuristic. Do not upload documents containing account numbers; use sample or redacted data. This project is educational, not financial advice.

## AI use
ChatGPT generated the initial prototype implementation, documentation, synthetic sample and automated tests from the student's capstone requirements. The student should independently review functionality, verify research claims and record actual modifications and testing before submission.
