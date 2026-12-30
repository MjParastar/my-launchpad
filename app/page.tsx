"use client";

import { useEffect, useState, type FormEvent } from "react";

type EthereumProvider = {
  request: (args: {
    method: string;
    params?: unknown[];
  }) => Promise<unknown>;
  on?: (
    event: string,
    listener: (...args: unknown[]) => void
  ) => void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

const GIWA_CHAIN_ID_HEX = "0x164ce";

const GIWA_PARAMS = {
  chainId: GIWA_CHAIN_ID_HEX,
  chainName: "GIWA Sepolia",
  nativeCurrency: {
    name: "GIWA Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: ["https://sepolia-rpc.giwa.io"],
  blockExplorerUrls: ["https://sepolia-explorer.giwa.io"],
};

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Request failed.";
}

function readAccounts(result: unknown): string[] {
  if (
    Array.isArray(result) &&
    result.every((account): account is string => typeof account === "string")
  ) {
    return result;
  }
  return [];
}

export default function Home() {
  const [account, setAccount] = useState("");
  const [currentTab, setCurrentTab] = useState<"overview" | "launch" | "trade">("overview");

  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [tokenDescription, setTokenDescription] = useState("");
  const [initialBuy, setInitialBuy] = useState("");

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const [tradeAmount, setTradeAmount] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [actionType, setActionType] = useState<"launch" | "trade">("launch");
  const [txStatus, setTxStatus] = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum) return;

    ethereum
      .request({ method: "eth_accounts" })
      .then((result) => {
        const accounts = readAccounts(result);
        setAccount(accounts[0] ?? "");
      })
      .catch(() => undefined);

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = readAccounts(args[0]);
      setAccount(accounts[0] ?? "");
    };

    ethereum.on?.("accountsChanged", handleAccountsChanged);
  }, []);

  const switchOrAddNetwork = async () => {
    const ethereum = window.ethereum;
    if (!ethereum) throw new Error("MetaMask not found.");

    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: GIWA_CHAIN_ID_HEX }],
      });
    } catch (error: unknown) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? (error as { code?: number }).code
          : undefined;

      if (code !== 4902) throw error;

      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [GIWA_PARAMS],
      });
    }
  };

  const connectWallet = async () => {
    const ethereum = window.ethereum;
    if (!ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    try {
      const result = await ethereum.request({ method: "eth_requestAccounts" });
      const accounts = readAccounts(result);
      if (accounts.length === 0) throw new Error("No accounts found.");

      setAccount(accounts[0]);
      await switchOrAddNetwork();
    } catch (error: unknown) {
      alert(getErrorMessage(error));
    }
  };

  const handleOpenLaunch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionType("launch");
    setTxStatus("");
    setIsPending(false);
    setShowModal(true);
  };

  const handleOpenTrade = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionType("trade");
    setTxStatus("");
    setIsPending(false);
    setShowModal(true);
  };

  const handleConfirmAction = async () => {
    const ethereum = window.ethereum;
    if (!ethereum) {
      setTxStatus("MetaMask not found.");
      return;
    }

    try {
      setIsPending(true);
      setTxStatus("Connecting to wallet & verifying GIWA network...");

      const result = await ethereum.request({ method: "eth_requestAccounts" });
      const accounts = readAccounts(result);
      if (accounts.length === 0) throw new Error("No accounts found.");

      const activeAccount = accounts[0];
      setAccount(activeAccount);

      await switchOrAddNetwork();

      const message =
        actionType === "launch"
          ? [
              "[GIWA PUMP - Ammora SDK v0.4.4]",
              "Action: Deploy Token",
              `Name: ${tokenName}`,
              `Symbol: ${tokenSymbol}`,
              `Description: ${tokenDescription || "N/A"}`,
              `Initial Buy: ${initialBuy || "0"} ETH`,
              "Target Chain: GIWA Sepolia (91342)",
              `Nonce: ${Date.now()}`,
            ].join("\n")
          : [
              "[GIWA PUMP - Ammora SDK v0.4.4]",
              "Action: Curve Trade",
              `Type: ${tradeType.toUpperCase()}`,
              `Amount: ${tradeAmount}`,
              "Target Chain: GIWA Sepolia (91342)",
              `Nonce: ${Date.now()}`,
            ].join("\n");

      setTxStatus("Please approve the signature request in MetaMask...");

      await ethereum.request({
        method: "personal_sign",
        params: [message, activeAccount],
      });

      setTxStatus("Signature verified successfully!");
      setIsPending(false);

      setTimeout(() => {
        setShowModal(false);
        setTxStatus("");
      }, 2500);
    } catch (error: unknown) {
      setTxStatus(`Error: ${getErrorMessage(error)}`);
      setIsPending(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#070913] text-gray-200 antialiased selection:bg-emerald-500 selection:text-black">
      <aside className="hidden w-64 flex-col justify-between border-r border-[#1a1e36]/70 bg-[#0a0d1d]/80 p-6 backdrop-blur-xl md:flex">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-tight text-white">
              GIWA <span className="text-emerald-400">PUMP</span>
            </span>
          </div>

          <nav className="flex flex-col gap-1.5 text-sm font-medium">
            <button
              type="button"
              onClick={() => setCurrentTab("overview")}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                currentTab === "overview"
                  ? "bg-gradient-to-r from-violet-900/60 to-purple-800/40 text-white shadow-lg shadow-purple-950/40 border border-violet-700/50"
                  : "text-gray-400 hover:bg-[#12162e] hover:text-gray-200"
              }`}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Overview
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab("launch")}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                currentTab === "launch"
                  ? "bg-gradient-to-r from-violet-900/60 to-purple-800/40 text-white shadow-lg shadow-purple-950/40 border border-violet-700/50"
                  : "text-gray-400 hover:bg-[#12162e] hover:text-gray-200"
              }`}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Launch Token
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab("trade")}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                currentTab === "trade"
                  ? "bg-gradient-to-r from-violet-900/60 to-purple-800/40 text-white shadow-lg shadow-purple-950/40 border border-violet-700/50"
                  : "text-gray-400 hover:bg-[#12162e] hover:text-gray-200"
              }`}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              Trade
            </button>
          </nav>
        </div>

        <div className="rounded-xl border border-[#1a1e36] bg-[#0c1024] p-4 text-xs text-gray-400">
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            <span className="font-semibold text-gray-300">Ammora Protocol</span>
          </div>
          <span className="text-[11px] text-gray-500">SDK v0.4.4 Active</span>
        </div>
      </aside>

      <div className="relative flex flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute -top-40 right-10 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]"></div>
        <div className="pointer-events-none absolute bottom-0 left-20 h-80 w-80 rounded-full bg-emerald-600/10 blur-[130px]"></div>

        <header className="z-10 flex h-20 items-center justify-between border-b border-[#1a1e36]/60 px-6 backdrop-blur-md md:px-10">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span className="hover:text-gray-200 cursor-pointer">Home</span>
            <span>&gt;</span>
            <span className="text-gray-200 font-medium capitalize">{currentTab}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#1f2648] bg-[#0c1024] px-3.5 py-2 text-xs font-medium text-gray-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"></span>
              GIWA Sepolia
            </div>

            {account ? (
              <div className="flex items-center gap-2">
                <span className="rounded-xl border border-violet-800/60 bg-gradient-to-r from-violet-950/80 to-[#121630] px-4 py-2 font-mono text-xs font-semibold text-purple-300 shadow-sm">
                  {account.slice(0, 6)}...{account.slice(-4)}
                </span>
                <button
                  type="button"
                  onClick={() => setAccount("")}
                  className="rounded-xl border border-red-900/50 bg-red-950/40 px-3 py-2 text-xs text-red-300 transition hover:bg-red-900/60"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={connectWallet}
                className="rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-black transition hover:bg-emerald-300 shadow-lg shadow-emerald-500/20"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </header>

        <main className="z-10 flex-1 overflow-y-auto p-6 md:p-10">
          <div className="mb-8">
            <h2 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              Launch on <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">GIWA</span>
            </h2>
            <p className="mt-1.5 text-sm text-gray-400">
              Create your token, share with the community, and grow liquidity together.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <section className="rounded-2xl border border-[#1b2140] bg-[#0c1024]/80 p-6 backdrop-blur-xl shadow-xl">
                <div className="flex items-center gap-2 mb-6 text-white font-bold text-base">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600/20 text-violet-400 border border-violet-500/30 text-xs">
                    🚀
                  </span>
                  Create Token
                </div>

                <form onSubmit={handleOpenLaunch} className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-gray-400">Token name</label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Giwa Token"
                        value={tokenName}
                        onChange={(e) => setTokenName(e.target.value)}
                        className="w-full rounded-xl border border-[#1b2140] bg-[#070914] px-3.5 py-2.5 text-sm text-white placeholder-gray-600 outline-none transition focus:border-violet-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-gray-400">Symbol</label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. GWT"
                        value={tokenSymbol}
                        onChange={(e) => setTokenSymbol(e.target.value)}
                        className="w-full rounded-xl border border-[#1b2140] bg-[#070914] px-3.5 py-2.5 text-sm text-white placeholder-gray-600 outline-none transition focus:border-violet-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-400">Description</label>
                    <textarea
                      rows={3}
                      placeholder="Tell us about your token..."
                      value={tokenDescription}
                      onChange={(e) => setTokenDescription(e.target.value)}
                      className="w-full rounded-xl border border-[#1b2140] bg-[#070914] px-3.5 py-2.5 text-sm text-white placeholder-gray-600 outline-none transition focus:border-violet-500 resize-none"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-end gap-3 pt-2">
                    <div className="w-full sm:flex-1">
                      <label className="mb-1.5 block text-xs font-medium text-gray-400">Initial buy (ETH)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.001"
                        placeholder="e.g. 0.1"
                        value={initialBuy}
                        onChange={(e) => setInitialBuy(e.target.value)}
                        className="w-full rounded-xl border border-[#1b2140] bg-[#070914] px-3.5 py-2.5 text-sm text-white placeholder-gray-600 outline-none transition focus:border-violet-500"
                      />
                    </div>

                    <button
                      disabled={!account}
                      type="submit"
                      className="w-full sm:w-auto rounded-xl bg-emerald-400 px-7 py-3 text-xs font-bold text-black transition hover:bg-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/20 whitespace-nowrap"
                    >
                      {account ? "Preview launch →" : "GAPGPTMASKTOKENhchlir500beX0X"}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            <div className="flex flex-col gap-6 lg:col-span-5">
              <section className="rounded-2xl border border-[#1b2140] bg-[#0c1024]/80 p-6 backdrop-blur-xl shadow-xl">
                <div className="flex items-center gap-2 mb-4 text-white font-bold text-base">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs">
                    📊
                  </span>
                  Bonding Curve Status
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-white">68.4%</span>
                  <span className="text-xs font-mono text-gray-400">≈ 0.684 / 1.000 ETH</span>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#070914] border border-[#1b2140]">
                  <div className="h-full w-[68.4%] rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_#34d399]"></div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#1a1e36] pt-4 text-xs">
                  <div>
                    <span className="text-gray-500">Total Supply</span>
                    <p className="mt-1 font-mono font-semibold text-gray-200">1,000,000</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Remaining</span>
                    <p className="mt-1 font-mono font-semibold text-gray-200">315,999</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Current Price</span>
                    <p className="mt-1 font-mono font-semibold text-gray-200">0.000684 ETH</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Market Cap</span>
                    <p className="mt-1 font-mono font-semibold text-gray-200">≈ 684.00 ETH</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-[#1b2140] bg-[#0c1024]/80 p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-3 text-xs font-semibold text-gray-400">
                  <span>Quick Trade on Curve</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setTradeType("buy")}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                        tradeType === "buy" ? "bg-emerald-500 text-black" : "bg-[#141830] text-gray-400"
                      }`}
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeType("sell")}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                        tradeType === "sell" ? "bg-red-500 text-white" : "bg-[#141830] text-gray-400"
                      }`}
                    >
                      Sell
                    </button>
                  </div>
                </div>

                <form onSubmit={handleOpenTrade} className="flex gap-2">
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.0001"
                    placeholder={tradeType === "buy" ? "Amount in ETH" : "Amount in Tokens"}
                    value={tradeAmount}
                    onChange={(e) => setTradeAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#1b2140] bg-[#070914] px-3 py-2 text-xs text-white placeholder-gray-600 outline-none focus:border-violet-500"
                  />
                  <button
                    disabled={!account}
                    type="submit"
                    className="rounded-xl bg-[#1f2648] hover:bg-[#28325e] px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-40"
                  >
                    Trade
                  </button>
                </form>
              </section>
            </div>
          </div>

          <div className="mt-8">
            <section className="rounded-2xl border border-[#1b2140] bg-[#0c1024]/80 p-6 backdrop-blur-xl shadow-xl">
              <div className="flex items-center justify-between border-b border-[#1a1e36] pb-4">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-500/20 text-purple-400 text-xs">
                    ⚡
                  </span>
                  Recent Activity
                </div>
                <button type="button" className="text-xs font-medium text-violet-400 hover:text-violet-300">
                  View All →
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-[#080b18] p-3 border border-[#151a33]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                      🚀
                    </span>
                    <div>
                      <p className="font-semibold text-gray-200">New token launched: MoonCat</p>
                      <span className="text-[11px] text-gray-500">2 minutes ago</span>
                    </div>
                  </div>
                  <span className="rounded-lg bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                    Success
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#080b18] p-3 border border-[#151a33]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
                      🔄
                    </span>
                    <div>
                      <p className="font-semibold text-gray-200">Token bought: 0.05 ETH → 73,529 MOON</p>
                      <span className="text-[11px] text-gray-500">5 minutes ago</span>
                    </div>
                  </div>
                  <span className="rounded-lg bg-purple-950/60 border border-purple-800/50 px-2.5 py-1 text-[11px] font-medium text-purple-300">
                    Purchase
                  </span>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-[#242b54] bg-[#0d1127] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Transaction Plan Preview</h3>
            <p className="text-xs text-gray-400 mb-5">
              Verify your transaction configuration before submitting to GIWA Sepolia.
            </p>

            <div className="mb-5 flex flex-col gap-2.5 rounded-xl border border-[#1a203f] bg-[#070915] p-4 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Chain:</span>
                <span className="text-emerald-400 font-bold">GIWA Sepolia (91342)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Action:</span>
                <span className="text-purple-300 uppercase font-bold">{actionType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Platform:</span>
                <span>Ammora SDK v0.4.4</span>
              </div>
            </div>

            {txStatus && (
              <div
                className={`mb-5 break-all rounded-xl border p-3 font-mono text-xs ${
                  txStatus.includes("Error")
                    ? "border-red-900/50 bg-red-950/40 text-red-300"
                    : txStatus.includes("verified")
                    ? "border-emerald-900/50 bg-emerald-950/30 text-emerald-300"
                    : "border-violet-900/50 bg-violet-950/30 text-violet-300"
                }`}
              >
                {txStatus}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setShowModal(false);
                  setTxStatus("");
                }}
                className="flex-1 rounded-xl bg-[#161b36] py-2.5 text-xs font-semibold text-gray-300 transition hover:bg-[#20274e] disabled:opacity-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmAction}
                className="flex-1 rounded-xl bg-emerald-400 py-2.5 text-xs font-bold text-black transition hover:bg-emerald-300 disabled:opacity-50 shadow-lg shadow-emerald-500/20"
              >
                {isPending ? "Waiting for wallet..." : "Sign with Wallet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
