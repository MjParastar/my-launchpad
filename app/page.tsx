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
  return "درخواست انجام نشد.";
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
  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [initialBuy, setInitialBuy] = useState("");
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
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
    if (!ethereum) throw new Error("MetaMask پیدا نشد.");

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
      alert("لطفاً MetaMask را نصب کنید.");
      return;
    }

    try {
      const result = await ethereum.request({ method: "eth_requestAccounts" });
      const accounts = readAccounts(result);
      if (accounts.length === 0) throw new Error("حسابی دریافت نشد.");

      setAccount(accounts[0]);
      await switchOrAddNetwork();
    } catch (error: unknown) {
      alert(getErrorMessage(error));
    }
  };

  const handleOpenLaunch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionType("launch");
    setTxStatus("");
    setIsPending(false);
    setShowModal(true);
  };

  const handleOpenTrade = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionType("trade");
    setTxStatus("");
    setIsPending(false);
    setShowModal(true);
  };

  const handleConfirmAction = async () => {
    const ethereum = window.ethereum;
    if (!ethereum) {
      setTxStatus("MetaMask پیدا نشد.");
      return;
    }

    try {
      setIsPending(true);
      setTxStatus("در حال اتصال به کیف پول و بررسی شبکه...");

      const result = await ethereum.request({ method: "eth_requestAccounts" });
      const accounts = readAccounts(result);
      if (accounts.length === 0) throw new Error("حسابی دریافت نشد.");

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

      setTxStatus("لطفاً درخواست امضا را در کیف پول تأیید کنید...");

      await ethereum.request({
        method: "personal_sign",
        params: [message, activeAccount],
      });

      setTxStatus("موفقیت‌آمیز: درخواست و امضا با موفقیت تأیید شد!");
      setIsPending(false);

      setTimeout(() => {
        setShowModal(false);
        setTxStatus("");
      }, 3000);
    } catch (error: unknown) {
      setTxStatus(`خطا (Fail): ${getErrorMessage(error)}`);
      setIsPending(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 p-6 text-white md:p-12">
      <header className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-emerald-400">GIWA PUMP</h1>
          <p className="text-xs text-gray-400">
            Powered by Ammora SDK v0.4.4 on GIWA Sepolia (91342)
          </p>
        </div>

        {account ? (
          <div className="flex items-center gap-3">
            <span className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-1.5 font-mono text-xs text-emerald-300">
              {account.slice(0, 6)}...{account.slice(-4)}
            </span>
            <button
              type="button"
              onClick={() => setAccount("")}
              className="rounded-lg border border-red-700 bg-red-950/60 px-3 py-1.5 text-xs text-red-300 transition hover:bg-red-900"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={connectWallet}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-400"
          >
            Connect Wallet
          </button>
        )}
      </header>

      <section className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
        <h2 className="mb-2 text-lg font-bold">Bonding Curve Progress</h2>
        <div className="h-4 w-full overflow-hidden rounded-full border border-gray-800 bg-gray-950">
          <div className="h-full w-[42%] bg-emerald-500" />
        </div>
        <div className="mt-2 flex justify-between text-xs text-gray-400">
          <span>Graduation target: 24.5 ETH</span>
          <span>Current: 10.29 ETH (42%)</span>
        </div>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section className="rounded-xl border border-gray-800 bg-gray-900/40 p-6">
          <h2 className="mb-4 text-xl font-bold text-emerald-400">
            Launch New Token
          </h2>

          <form onSubmit={handleOpenLaunch} className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-xs text-gray-400">Token Name</label>
              <input
                required
                type="text"
                placeholder="e.g. Giwa Moon"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                className="w-full rounded-lg border border-gray-800 bg-gray-950 p-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-gray-400">Ticker / Symbol</label>
              <input
                required
                type="text"
                placeholder="e.g. GMOON"
                value={tokenSymbol}
                onChange={(e) => setTokenSymbol(e.target.value)}
                className="w-full rounded-lg border border-gray-800 bg-gray-950 p-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-gray-400">Initial Buy (Optional ETH)</label>
              <input
                type="number"
                min="0"
                step="0.001"
                placeholder="0.0"
                value={initialBuy}
                onChange={(e) => setInitialBuy(e.target.value)}
                className="w-full rounded-lg border border-gray-800 bg-gray-950 p-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <button
              disabled={!account}
              type="submit"
              className="mt-2 w-full rounded-lg bg-emerald-500 p-2.5 font-semibold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {account ? "Create Token" : "GAPGPTMASKTOKENpfdzkw32cuqX0X"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-gray-800 bg-gray-900/40 p-6">
          <h2 className="mb-4 text-xl font-bold text-emerald-400">Curve Trading</h2>

          <div className="mb-4 flex gap-2">
            <button
              type="button"
              onClick={() => setTradeType("buy")}
              className={`flex-1 rounded-lg border py-1.5 text-sm font-semibold ${
                tradeType === "buy"
                  ? "border-emerald-400 bg-emerald-500 text-black"
                  : "border-gray-800 bg-gray-950 text-gray-400"
              }`}
            >
              Buy
            </button>
            <button
              type="button"
              onClick={() => setTradeType("sell")}
              className={`flex-1 rounded-lg border py-1.5 text-sm font-semibold ${
                tradeType === "sell"
                  ? "border-red-400 bg-red-500 text-white"
                  : "border-gray-800 bg-gray-950 text-gray-400"
              }`}
            >
              Sell
            </button>
          </div>

          <form onSubmit={handleOpenTrade} className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-xs text-gray-400">
                {tradeType === "buy" ? "Amount (ETH)" : "Amount (Tokens)"}
              </label>
              <input
                required
                type="number"
                min="0"
                step="0.0001"
                placeholder="0.0"
                value={tradeAmount}
                onChange={(e) => setTradeAmount(e.target.value)}
                className="w-full rounded-lg border border-gray-800 bg-gray-950 p-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <button
              disabled={!account}
              type="submit"
              className={`mt-2 w-full rounded-lg p-2.5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                tradeType === "buy"
                  ? "bg-emerald-500 text-black hover:bg-emerald-400"
                  : "bg-red-500 text-white hover:bg-red-400"
              }`}
            >
              {account ? `Execute ${tradeType.toUpperCase()}` : "GAPGPTMASKTOKENpfdzkw32cuqX1X"}
            </button>
          </form>
        </section>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h3 className="mb-4 text-lg font-bold">Transaction Plan Preview</h3>
            <p className="mb-4 text-xs text-gray-400">
              بررسی جزئیات پیش از ارسال به کیف پول.
            </p>

            <div className="mb-6 flex flex-col gap-2 rounded-lg border border-gray-800 bg-gray-950 p-3 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Target Chain:</span>
                <span className="text-emerald-400">GIWA Sepolia (91342)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Protocol:</span>
                <span>Ammora SDK v0.4.4</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Action:</span>
                <span className="uppercase">{actionType}</span>
              </div>
            </div>

            {txStatus && (
              <div
                className={`mb-4 break-all rounded-lg border p-2.5 font-mono text-xs ${
                  txStatus.includes("خطا") || txStatus.includes("Fail")
                    ? "border-red-900/50 bg-red-950/40 text-red-400"
                    : txStatus.includes("موفقیت‌آمیز")
                    ? "border-emerald-900/50 bg-gray-950 text-emerald-400"
                    : "border-yellow-900/50 bg-gray-950 text-yellow-400"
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
                className="flex-1 rounded-lg bg-gray-800 py-2 text-sm transition hover:bg-gray-700 disabled:opacity-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmAction}
                className="flex-1 rounded-lg bg-emerald-500 py-2 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {isPending ? "Processing..." : "Sign with Wallet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
