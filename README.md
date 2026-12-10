# CardWise | Personalized Credit Card Rewards Optimization

**Live demo:** https://sebasgonz0824.github.io/cardwise/

UCF IDS 4939 capstone research prototype by Sebastian Gonzalez-Saldarriaga. CardWise analyzes **existing** spending to estimate and explain which credit card may produce the highest **annual net cash-back rewards**, without encouraging additional purchases.

## What's new in v2
- Select **multiple CSV statement exports at once** and add files later.
- Detect Amex's **13-column activity format**, including Extended Details, Appears On Your Statement As, issuer Category, Country, and transaction Reference.
- Categorize merchants using description, detailed text, issuer categories, and exclusions for payments, statement credits, interest, refunds and fees.
- **25 categories** including dining, cafés, groceries, superstores, gas, travel, transit, streaming, drugstores, insurance, utilities and services.
- Remove overlapping duplicate records when issuer reference identifiers match.
- Edit transaction classifications, view explanations, and review low-confidence merchant matches.
- Annualize spending over the observed number of calendar months, with manual correction.
- Compare **four real U.S. credit card reward models** using issuer-published rules: Capital One Savor, Citi Double Cash, Chase Freedom Unlimited and Amex Blue Cash Everyday.
- Apply category-specific rules, annual caps, country restrictions and exclusions for categories where rewards eligibility cannot be established.
- Branded **illustrative** card graphics, links to official issuer terms, and clear model limitations.
- All statement parsing and calculations happen in the browser; no files are uploaded to any backend.

## Run locally
Open `index.html` in your browser or run `python -m http.server 8000`. Select **Explore with sample data** or import a redacted/synthetic CSV.

## Test
Run `node test.js` (Node.js 18+). Tests use only synthetic transaction data. **No user financial statements are in this repository.**

## Important financial limitations
This is an educational prototype, not a recommendation to apply for a credit card. Issuer merchant-category coding (MCC) can differ from statement categories. Card-specific benefits such as 5% travel-portal bookings, enrollment credits, sign-up bonuses, valuable transfer partners, and eligibility criteria are intentionally excluded unless a transaction can be reliably established as eligible. Non-cash benefits are not monetized. Annualization assumes uploaded months represent future spending. U.S.-restricted Amex categories are not extrapolated to foreign purchases.

Estimates assume balances are paid in full. **Interest can exceed rewards**, and the engine does not estimate approval odds, credit impact, APR or debt affordability. Review issuer terms before making decisions. Product terms reviewed December 10, 2026.

## Supported uploads
CSV exports with `Date`, `Description`, and `Amount`; special handling for Amex activity exports. PDF bank statements are **not** yet supported. Use the included synthetic `sample.csv`; avoid uploading files with sensitive personal details. No bank login is needed.

## Sources
- https://www.capitalone.com/credit-cards/savor/
- https://www.citi.com/credit-cards/citi-double-cash-credit-card
- https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited
- https://www.americanexpress.com/us/credit-cards/card/blue-cash-everyday/
- https://www.consumerfinance.gov/data-research/credit-card-data/

## AI use
ChatGPT assisted with requirements interpretation, code generation, testing, and documentation. All analyses of private uploaded financial statements were done locally to evaluate general parsing behavior, and **none of those files or their contents were committed to GitHub**.
