# Israel supermarket price drops

A Hebrew site that shows real price drops in Israeli supermarkets, updated every morning: https://maorshabat15.github.io/israel-supermarket-drops/

The data comes from the files that supermarket chains publish under the Israeli price transparency rules.

## When a product is listed

- Its price is at least 35% below the median of 8 or more chains.
- Its price is below the same chain's own 30-day average.
- For a chain with 30 branches or more, the price holds in at least 25% of the branches and at least 15. Smaller chains need 35%.
- Club prices, coupons and minimum-spend offers are left out. So are alcohol, tobacco and infant formula.

Every card says how many branches have the price and when the chain published its file. The price at the store and at the till always decides.

## Files

- `data/drops.json`: today's list. An automated morning job replaces it.
- `affiliates.json`: which products get a KSP or iHerb search link, and an optional affiliate parameter such as `rcode=ABC123`. A link with a parameter is marked as an affiliate link on the page.
- `src/deals.mjs`: checks the data and picks the category of each product.

```bash
npm test
npm run build   # writes dist/
npm run scan    # looks for keys, tokens and local paths
```

A project by [PriceWise](https://pricewiseil.com). Not affiliated with the chains or brands. MIT license for the code.
