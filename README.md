# SimpleRPG · Hedera Dungeon Demo

## 1. Project Vision
SimpleRPG delivers a fully on-chain dungeon crawler loop tailor-made for ETHOnline 2025. Players connect a wallet, deposit HBAR, create characters, and run deterministic dungeon expeditions that emit verifiable on-chain events. The prototype showcases how Hedera’s EVM, Hardhat tooling, and modern React can power a responsive gaming experience with auditable state changes.

## 2. Demo Flow (MVP √)
1. Connect to Hedera Testnet (automatic network guardrails in the dApp).  
2. Deposit HBAR into the smart-contract treasury balance.  
3. Create a Warrior/Mage/Ranger and see stats pulled from chain.  
4. Explore dungeons: on victory the contract levels the character, updates stats, and emits battle & drop events.  
5. Review logs, drops, and treasury balances in the UI or via Hashscan.

> Current deployed contract: `SimpleRPG` at `0xf9866B9928D5CCC09481e743c63D8B0F678D8F11` (Hedera Testnet).  
> Treasury wallet: `0x7a96225832ab7171Bc2f055dD785B9E2012a177b`.

## 3. Technical Highlights
- **Hedera-native Economy** – In-game fees are denominated in tinybar, instantly routed to a treasury balance inside the contract, with withdraw rights gated to the treasury owner.
- **Deterministic Battle Core** – Randomness derives from keccak256 over user-supplied seeds and contextual entropy, ensuring reproducible demos while keeping outcomes verifiable.
- **Hardhat Toolchain** – TypeScript-based scripts cover deployment, event inspection, and transaction tracing; unit tests assert character creation and dungeon logic for regression safety.
- **Next.js 15 Client** – A single-page experience manages wallet connection, contract calls, pagination, and live event decoding without external state libraries.
- **Observability Ready** – Every financial action (`Deposited`, `Withdrawn`, `FeeCollected`) and gameplay milestone (`CharacterCreated`, `BattleResult`, `ItemDropped`) is indexed, enabling dashboards or analytics add-ons.

## 4. Architecture Snapshot
| Layer | Stack | Notes |
|-------|-------|-------|
| Smart Contract | Solidity 0.8.24 on Hedera EVM | `SimpleRPG` holds character structs, balances, treasury logic, and battle RNG. |
| Tooling | Hardhat + Typechain + Ethers v6 | Scripts for deploy, coverage, and on-chain inspection; tests in `contracts/test/SimpleRPG.ts`. |
| Frontend | Next.js 15 + React 19 + Ethers v6 | Client-side ABI calls, network switching, and UX flows; environment-configured contract/explorer URLs. |
| Documentation | Chinese product & QA packs, English submission (this file) | Comprehensive testing checklist and treasury notes under `docs/`. |

## 5. Current State & Validation
- Contract compiled & tested via `npx hardhat test`.
- Manual QA checklist with 30 end-to-end scenarios (`docs/测试清单.md`) guides demo rehearsals.  
- Hedera deployment confirmed; scripts available to re-run or verify on-chain balances.  
- Frontend `.env.local` references live contract and Hashscan URLs for immediate usage.

## 6. Roadmap After Hackathon
### Short Term (Week 1–2 Post-Event)
1. **NFT Characterization** – Mint characters as ERC-721 tokens for secondary market support while maintaining current struct storage as cache.  
2. **Equipment Loadout** – Implement on-chain inventory and stat modifiers, connecting to existing `ItemDropped` events.  
3. **Combat Analytics Panel** – Surface win rates, rarity distributions, and treasury inflows via a lightweight stats dashboard.

### Mid Term (Month 1)
1. **Pyth Oracle Integration** – Mix external oracle data with user seed to strengthen randomness while keeping deterministic replay for demos.  
2. **AI Companion Service** – Ship the ASI/uAgents microservice for dialogue-driven buffs, connected through a Next.js API route.  
3. **Blockscout Deep Link Widgets** – Embed Blockscout components for one-click transaction context and inventory proofs.

### Long Term Vision
1. **Seasonal Ladder & Achievements** – Introduce on-chain leaderboards and milestone NFTs.  
2. **Player-driven Economy** – Enable marketplace trading for items and paid dungeon tickets using Hedera-native tokens.  
3. **Cross-chain Expansion** – Evaluate rollups or L2 bridges for distributing gameplay on multiple ecosystems.

## 7. Runbook (for judges/devs)
```bash
# Contracts
cd contracts
npm install
npx hardhat compile
npx hardhat test
# Deploy (requires Hedera RPC & key in .env)
npx hardhat run scripts/deploy.ts --network hedera_testnet

# Frontend
cd web
npm install
cp .env.local.example .env.local  # ensure contract address is up to date
npm run dev
```
Visit `http://localhost:3000`, connect a wallet configured for Hedera Testnet, and follow the demo flow above.

## 8. Sponsor Alignment
- **Hedera** – Native demo showcasing fee routing, treasury accounting, and event transparency.  
- **Blockscout** – Hashscan links throughout the UI; roadmap includes embedded widgets for richer analytics.  
- **Hardhat** – Heavy use of the TypeScript toolbox, demonstrating reproducible scripts and Typechain typings.  
- **ASI / Agents** – Planned AI companion layer integrates ASI uAgents for contextual battle buffs and narrative.  
- **Pyth Network** – Future randomness source blending on-chain seeds with Pyth price feeds for fairness.

## 9. Ask & Next Steps
We are seeking:  
- Feedback on RNG fairness and treasury economics from Hedera experts.  
- Early access to Blockscout widget APIs for the planned stats panel.  
- Collaboration with ASI mentors to co-design the agent dialogue and buff system.

This submission represents the MVP milestone. The roadmap above keeps the momentum post-hackathon while showcasing how on-chain RPG mechanics can evolve on Hedera.

