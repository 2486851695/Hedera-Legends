"use client";
import styles from "./page.module.css";
import { useCallback, useEffect, useMemo, useState } from "react";

type EIP1193Provider = {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
};

const ABI = [
  {
    inputs: [{ internalType: "string", name: "name", type: "string" }, { internalType: "uint8", name: "classId", type: "uint8" }],
    name: "createCharacter",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "characterId", type: "uint256" }, { internalType: "uint256", name: "dungeonId", type: "uint256" }, { internalType: "uint256", name: "seed", type: "uint256" }],
    name: "exploreDungeon",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "deposit",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "amount", type: "uint256" }],
    name: "withdraw",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "balances",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    name: "characters",
    outputs: [
      { internalType: "address", name: "owner", type: "address" },
      { internalType: "string", name: "name", type: "string" },
      { internalType: "uint8", name: "classId", type: "uint8" },
      { internalType: "uint8", name: "level", type: "uint8" },
      { internalType: "uint32", name: "hp", type: "uint32" },
      { internalType: "uint32", name: "atk", type: "uint32" },
      { internalType: "uint32", name: "def", type: "uint32" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "owner", type: "address" },
      { indexed: true, internalType: "uint256", name: "characterId", type: "uint256" },
      { indexed: false, internalType: "uint8", name: "classId", type: "uint8" },
      { indexed: false, internalType: "string", name: "name", type: "string" },
    ],
    name: "CharacterCreated",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "characterId", type: "uint256" },
      { indexed: true, internalType: "uint256", name: "dungeonId", type: "uint256" },
      { indexed: false, internalType: "bool", name: "win", type: "bool" },
      { indexed: false, internalType: "uint8", name: "drops", type: "uint8" },
    ],
    name: "BattleResult",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "characterId", type: "uint256" },
      { indexed: true, internalType: "uint256", name: "itemId", type: "uint256" },
      { indexed: false, internalType: "uint8", name: "rarity", type: "uint8" },
    ],
    name: "ItemDropped",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "player", type: "address" },
      { indexed: false, internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "Deposited",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "player", type: "address" },
      { indexed: false, internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "Withdrawn",
    type: "event",
  },
  {
    inputs: [],
    name: "nextCharacterId",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "CREATE_CHARACTER_FEE",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "EXPLORE_DUNGEON_FEE",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
];

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "";

export default function Home() {
  const [account, setAccount] = useState<string>("");
  const [name, setName] = useState("");
  const [clazz, setClazz] = useState(0);
  const [charId, setCharId] = useState<number>(1);
  const [dungeonId, setDungeonId] = useState<number>(0);
  const [seed, setSeed] = useState<string>("12345");
  const [logs, setLogs] = useState<string[]>([]);
  const [chainId, setChainId] = useState<string>("");
  const [networkName, setNetworkName] = useState<string>("");
  const [chars, setChars] = useState<any[]>([]);
  const [loadingChars, setLoadingChars] = useState(false);
  const [maxCharId, setMaxCharId] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [classFilter, setClassFilter] = useState<string>("all");
  const [currentChar, setCurrentChar] = useState<any | null>(null);
  const [drops, setDrops] = useState<{ characterId: number; itemId: string; rarity: number; tx: string }[]>([]);
  const [balance, setBalance] = useState<string>("0");
  const [depositAmount, setDepositAmount] = useState<string>("1");
  const [withdrawAmount, setWithdrawAmount] = useState<string>("0.5");

  const appendLog = useCallback((m: string) => setLogs((x) => [m, ...x].slice(0, 50)), []);

  const ensureChain = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x128",
            chainName: "Hedera Testnet",
            nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
            rpcUrls: ["https://testnet.hashio.io/api"],
            blockExplorerUrls: ["https://hashscan.io/testnet"],
          },
        ],
      });
      await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x128" }] });
    } catch {
      // ignore
    }
  }, []);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      appendLog("No wallet detected (window.ethereum)");
      return;
    }
    await ensureChain();
    const accs = await window.ethereum.request({ method: "eth_requestAccounts" });
    setAccount(accs?.[0] || "");
    appendLog(`Connected: ${accs?.[0]}`);
    try {
      const idHex = await window.ethereum.request({ method: "eth_chainId" });
      setChainId(String(idHex));
      setNetworkName(idHex === "0x128" ? "Hedera Testnet" : `Chain ${idHex}`);
    } catch {}
  }, [appendLog, ensureChain]);

  const provider = useMemo(() => {
    if (typeof window === "undefined" || !window.ethereum) return null;
    return (async () => {
      const { BrowserProvider } = await import("ethers");
      return new BrowserProvider(window.ethereum as any);
    })();
  }, [account]);

  const getContract = useCallback(async () => {
    if (!CONTRACT_ADDRESS) {
      appendLog("Set NEXT_PUBLIC_CONTRACT_ADDRESS first");
      throw new Error("No contract address");
    }
    const p = await provider;
    if (!p) throw new Error("No provider");
    const { Contract } = await import("ethers");
    const signer = await p.getSigner();
    return new Contract(CONTRACT_ADDRESS, ABI as any, signer);
  }, [provider, appendLog]);

  const fmtClass = (c: number) => (c === 0 ? "Warrior" : c === 1 ? "Mage" : "Ranger");

  const loadBalance = useCallback(async () => {
    if (!account) return;
    try {
      const c = await getContract();
      const bal = await c.balances(account);
      const { formatEther } = await import("ethers");
      setBalance(formatEther(bal));
      appendLog(`Balance loaded: ${formatEther(bal)} HBAR`);
    } catch (e: any) {
      appendLog(`Load balance failed: ${e?.message || e}`);
    }
  }, [account, getContract, appendLog]);

  const refreshCharacters = useCallback(async () => {
    try {
      setLoadingChars(true);
      const c = await getContract();
      const maxId: bigint = await c.nextCharacterId();
      const max = Number(maxId);
      setMaxCharId(max - 1);
      const start = Math.max(1, (page - 1) * pageSize + 1);
      const end = Math.min(max - 1, start + pageSize - 1);
      const out: any[] = [];
      for (let i = start; i <= end; i++) {
        const ch = await c.characters(i);
        if (!ch || !ch[0] || ch[0] === "0x0000000000000000000000000000000000000000") continue;
        if (!account || String(ch[0]).toLowerCase() !== account.toLowerCase()) continue;
        if (classFilter !== "all" && Number(ch[2]) !== Number(classFilter)) continue;
        out.push({
          id: i,
          owner: ch[0],
          name: ch[1],
          classId: Number(ch[2]),
          level: Number(ch[3]),
          hp: Number(ch[4]),
          atk: Number(ch[5]),
          def: Number(ch[6])
        });
      }
      setChars(out);
      if (out.length && !charId) setCharId(out[0].id);
      appendLog(`Loaded ${out.length} characters (page ${page})`);
    } catch (e: any) {
      appendLog(`Load characters failed: ${e?.message || e}`);
    } finally {
      setLoadingChars(false);
    }
  }, [getContract, account, charId, appendLog, page, pageSize, classFilter]);

  const loadCurrentChar = useCallback(async (id: number) => {
    try {
      const c = await getContract();
      const ch = await c.characters(id);
      if (ch && ch[0] && ch[0] !== "0x0000000000000000000000000000000000000000") {
        setCurrentChar({
          id,
          owner: ch[0],
          name: ch[1],
          classId: Number(ch[2]),
          level: Number(ch[3]),
          hp: Number(ch[4]),
          atk: Number(ch[5]),
          def: Number(ch[6])
        });
      }
    } catch {}
  }, [getContract]);

  const onDeposit = useCallback(async () => {
    try {
      const c = await getContract();
      const { parseEther } = await import("ethers");
      const tx = await c.deposit({ value: parseEther(depositAmount), gasLimit: 100000 });
      appendLog(`Deposit tx: ${tx.hash}`);
      const receipt = await tx.wait();
      appendLog(`Deposit confirmed in block ${receipt.blockNumber}`);
      loadBalance();
    } catch (e: any) {
      appendLog(`Deposit failed: ${e?.message || e}`);
    }
  }, [depositAmount, getContract, appendLog, loadBalance]);

  const onWithdraw = useCallback(async () => {
    try {
      const c = await getContract();
      const { parseEther } = await import("ethers");
      const tx = await c.withdraw(parseEther(withdrawAmount), { gasLimit: 100000 });
      appendLog(`Withdraw tx: ${tx.hash}`);
      const receipt = await tx.wait();
      appendLog(`Withdraw confirmed in block ${receipt.blockNumber}`);
      loadBalance();
    } catch (e: any) {
      appendLog(`Withdraw failed: ${e?.message || e}`);
    }
  }, [withdrawAmount, getContract, appendLog, loadBalance]);

  const onCreate = useCallback(async () => {
    try {
      const c = await getContract();
      const tx = await c.createCharacter(name || "Hero", clazz, { gasLimit: 250000 });
      appendLog(`Create tx: ${tx.hash}`);
      const receipt = await tx.wait();
      appendLog(`Mined in block ${receipt.blockNumber}`);
      const iface = new (await import("ethers")).Interface(ABI as any);
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
          if (parsed?.name === "CharacterCreated") {
            const id = Number(parsed.args.characterId || parsed.args[1]);
            setCharId(id);
            appendLog(`Character #${id} created`);
          }
        } catch {}
      }
      refreshCharacters();
      loadBalance();
    } catch (e: any) {
      appendLog(`Create failed: ${e?.message || e}`);
    }
  }, [name, clazz, getContract, appendLog, refreshCharacters, loadBalance]);

  const onExplore = useCallback(async () => {
    try {
      const c = await getContract();
      const tx = await c.exploreDungeon(BigInt(charId), BigInt(dungeonId), BigInt(seed || "0"), { gasLimit: 200000 });
      appendLog(`Explore tx: ${tx.hash}`);
      const receipt = await tx.wait();
      const iface = new (await import("ethers")).Interface(ABI as any);
      let found = false;
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
          if (parsed?.name === "BattleResult") {
            found = true;
            appendLog(`Battle: win=${parsed.args.win} drops=${parsed.args.drops}`);
          }
          if (parsed?.name === "ItemDropped") {
            setDrops((d) => [
              { characterId: Number(parsed.args.characterId ?? parsed.args[0]), itemId: String(parsed.args.itemId ?? parsed.args[1]), rarity: Number(parsed.args.rarity ?? parsed.args[2]), tx: tx.hash },
              ...d,
            ]);
          }
        } catch {}
      }
      if (!found) appendLog("BattleResult not found in logs");
      if (charId) loadCurrentChar(charId);
      loadBalance();
    } catch (e: any) {
      appendLog(`Explore failed: ${e?.message || e}`);
    }
  }, [charId, dungeonId, seed, getContract, appendLog, loadCurrentChar, loadBalance]);

  useEffect(() => {
    if (account) {
      refreshCharacters();
      loadBalance();
    }
  }, [account, refreshCharacters, loadBalance]);

  useEffect(() => {
    if (charId) loadCurrentChar(charId);
  }, [charId, loadCurrentChar]);

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1><span className={styles.title}>Dungeon · On‑Chain · RPG</span></h1>

        <div className={styles.status}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className={styles.pill}>{networkName || "Network"}</span>
            <span className={styles.pill} title={CONTRACT_ADDRESS}>
              Contract {CONTRACT_ADDRESS ? `${CONTRACT_ADDRESS.slice(0, 6)}…${CONTRACT_ADDRESS.slice(-4)}` : "(unset)"}
            </span>
            {account && (
              <span className={styles.pill} title={account}>
                {account.slice(0, 6)}…{account.slice(-4)}
              </span>
            )}
            {account && (
              <span className={styles.pill} style={{ fontWeight: "bold", color: "#10b981" }}>
                💰 {Number(balance).toFixed(4)} HBAR
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {account && (
              <button className={styles.secondary} onClick={loadBalance} title="Refresh Balance">
                🔄
              </button>
            )}
            <button className={styles.primary} onClick={connect}>
              {account ? "Reconnect" : "Connect Wallet"}
            </button>
          </div>
        </div>

        <div className={styles.divider} />

        <section className={styles.card}>
          <h3>💳 Deposit & Withdraw</h3>
          <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
            Deposit HBAR to play. Fees: Create Character (0.1 HBAR), Explore Dungeon (0.05 HBAR)
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="number" step="0.1" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="Amount" style={{ width: 100 }} />
              <span style={{ color: "var(--muted)", fontSize: 12 }}>HBAR</span>
              <button className={styles.primary} onClick={onDeposit} disabled={!account || !CONTRACT_ADDRESS}>
                Deposit
              </button>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="number" step="0.1" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} placeholder="Amount" style={{ width: 100 }} />
              <span style={{ color: "var(--muted)", fontSize: 12 }}>HBAR</span>
              <button className={styles.secondary} onClick={onWithdraw} disabled={!account || !CONTRACT_ADDRESS || Number(balance) === 0}>
                Withdraw
              </button>
            </div>
          </div>
        </section>

        {currentChar && (
          <section className={styles.card}>
            <h3>Selected Character</h3>
            <div style={{ display: "flex", gap: 12, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className={styles.pill}>#{currentChar.id}</span>
              <span className={styles.pill}>{currentChar.name || "Hero"}</span>
              <span className={styles.pill}>{fmtClass(Number(currentChar.classId))}</span>
              <span className={styles.pill}>Lv {Number(currentChar.level)}</span>
              <span className={styles.pill}>HP {Number(currentChar.hp)}</span>
              <span className={styles.pill}>ATK {Number(currentChar.atk)}</span>
              <span className={styles.pill}>DEF {Number(currentChar.def)}</span>
            </div>
          </section>
        )}

        <section className={styles.card}>
          <h3>Characters</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
            <button className={styles.secondary} onClick={refreshCharacters} disabled={!account || loadingChars}>
              {loadingChars ? "Loading…" : "Refresh"}
            </button>
            <label style={{ color: "var(--muted)", fontSize: 12 }}>
              Class
              <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }} style={{ marginLeft: 6 }}>
                <option value="all">All</option>
                <option value="0">Warrior</option>
                <option value="1">Mage</option>
                <option value="2">Ranger</option>
              </select>
            </label>
            <label style={{ color: "var(--muted)", fontSize: 12 }}>
              Page Size
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} style={{ marginLeft: 6 }}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </label>
            <span style={{ color: "var(--muted)", fontSize: 12 }}>Max ID: {maxCharId || 0}</span>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
            <button className={styles.secondary} disabled={page <= 1 || loadingChars} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <span style={{ color: "var(--muted)", fontSize: 12 }}>Page {page}</span>
            <button className={styles.secondary} disabled={(page * pageSize) > maxCharId || loadingChars} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
          {chars.length > 0 && (
            <ul style={{ listStyle: "none", display: "grid", gap: 8, marginTop: 10 }}>
              {chars.map((c) => (
                <li key={c.id} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <button
                    className={styles.secondary}
                    onClick={() => setCharId(c.id)}
                    style={{ opacity: charId === c.id ? 1 : 0.8 }}
                  >
                    #{c.id} · {c.name || "Hero"} · {fmtClass(Number(c.classId))}
                  </button>
                  <span style={{ color: "var(--muted)", fontSize: 12 }}>
                    Lv {Number(c.level)} · HP {Number(c.hp)} · ATK {Number(c.atk)} · DEF {Number(c.def)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {chars.length === 0 && (
            <p style={{ color: "var(--muted)", marginTop: 8 }}>No characters yet. Create one below.</p>
          )}
        </section>

        <section className={styles.card}>
          <h3>Create Character</h3>
          <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>Fee: 0.1 HBAR</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
            <input placeholder="name" value={name} onChange={(e) => setName(e.target.value)} />
            <select value={clazz} onChange={(e) => setClazz(Number(e.target.value))}>
              <option value={0}>Warrior</option>
              <option value={1}>Mage</option>
              <option value={2}>Ranger</option>
            </select>
            <button className={styles.primary} onClick={onCreate} disabled={!account || !CONTRACT_ADDRESS}>
              Create
            </button>
          </div>
        </section>

        <section className={styles.card}>
          <h3>Explore Dungeon</h3>
          <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>Fee: 0.05 HBAR</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
            <label>
              Char ID
              <input type="number" value={charId} onChange={(e) => setCharId(Number(e.target.value))} style={{ marginLeft: 8 }} />
            </label>
            <label>
              Dungeon
              <input type="number" value={dungeonId} onChange={(e) => setDungeonId(Number(e.target.value))} style={{ marginLeft: 8 }} />
            </label>
            <label>
              Seed
              <input value={seed} onChange={(e) => setSeed(e.target.value)} style={{ marginLeft: 8 }} />
            </label>
            <button className={styles.secondary} onClick={onExplore} disabled={!account || !CONTRACT_ADDRESS}>
              Explore
            </button>
          </div>
        </section>

        <section className={styles.card}>
          <h3>Drops</h3>
          {drops.length === 0 && <p style={{ color: "var(--muted)", marginTop: 8 }}>No drops yet. Explore to find items.</p>}
          {drops.length > 0 && (
            <ul style={{ listStyle: "none", display: "grid", gap: 8, marginTop: 8 }}>
              {drops.map((d, i) => (
                <li key={`${d.tx}-${i}`} style={{ color: "#cbd5e1", fontFamily: "monospace" }}>
                  ▸ Char #{d.characterId} got item {d.itemId.slice(0, 10)}… rarity {d.rarity}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.card}>
          <h3>Logs</h3>
          <div style={{ width: "100%", maxWidth: 800, paddingTop: 8, minHeight: 140 }}>
            <ul style={{ listStyle: "none", display: "grid", gap: 6 }}>
              {logs.map((l, i) => (
                <li key={i} style={{ fontFamily: "monospace", color: "#cbd5e1" }}>▸ {l}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
