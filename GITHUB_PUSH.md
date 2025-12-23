# Push to GitHub
# n8n-nodes-frax - Frax Finance Ecosystem Community Node

```bash
# Extract and navigate
unzip n8n-nodes-frax.zip
cd n8n-nodes-frax

# Initialize and push
git init
git add .
git commit -m "Initial commit: n8n Frax Finance ecosystem community node

Features:
- FRAX: Get balance, transfer, approve, total supply, price
- frxUSD: Full v3 stablecoin support
- sFRAX: Stake FRAX, unstake, exchange rate, APY
- sfrxUSD: Stake frxUSD, exchange rate
- FXS: Get balance, transfer, approve, total supply
- veFXS: Lock FXS, increase lock, extend time, voting power
- frxETH: Mint with ETH, transfer, balance
- sfrxETH: Stake frxETH, APY, exchange rate
- Fraxlend: Markets, borrow, repay, health factor
- Fraxswap: Swap, TWAMM orders, liquidity
- FraxFerry: Cross-chain bridge operations
- Gauges: Deposit, withdraw, claim rewards
- AMO: Algorithmic market operations
- Governance: Proposals, voting power
- Oracle: Price feeds
- Analytics: Protocol stats, TVL
- Utility: Convert units, validate addresses

Networks: Ethereum, Fraxtal, Arbitrum, Optimism, Polygon, Base, BNB, Avalanche
Triggers: Transfer events, stake/unstake events, veFXS lock events

License: Business Source License 1.1 (BSL 1.1)
Commercial use requires a license from Velocity BPA"

git remote add origin https://github.com/Velocity-BPA/n8n-nodes-frax.git
git branch -M main
git push -u origin main
```
