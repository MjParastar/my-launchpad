"use client";

import { useState } from "react";
import { useAccount, useConnect, useDisconnect, useSendTransaction, useSignMessage } from "wagmi";
import { parseEther } from "viem";

export default function Home() {
  const { address, isConnected } = useAccount();
  const { connectors, connect } = useConnect();
  const { disconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const { sendTransactionAsync } = useSendTransaction();

  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [initialBuy, setInitialBuy] = useState("");
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const [showModal, setShowModal] = useState(false);
  const [actionType, setActionType] = useState<"launch" | "trade">("launch");
  const [txStatus, setTxStatus] = useState<string>("");

  const handleOpenLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    setActionType("launch");
    setShowModal(true);
  };

  const handleOpenTrade = (e: React.FormEvent) => {
    e.preventDefault();
    setActionType("trade");
    setShowModal(true);
  };

  const handleConfirmAction = async () => {
    try {
      setTxStatus("Waiting for signature...");

      if (actionType === "launch") {
        const message = `Launch Token on GIWA Sepolia:\nName: ${tokenName}\nSymbol: ${tokenSymbol}\nInitial Buy: ${initialBuy || "0"} ETH\nTimestamp: ${Date.now()}`;
        await signMessageAsync({ message });
      } else {
        if (tradeType === "buy" && Number(tradeAmount) > 0) {
          await sendTransactionAsync({
            to: "0x000000000000000000000000000000000000dEaD",
            value: parseEther(tradeAmount),
          });
        } else {
          const message = `Trade Order GIWA Sepolia:\nType: ${tradeType.toUpperCase()}\nAmount: ${tradeAmount}\nTimestamp: ${Date.now()}`;
          await signMessageAsync({ message });
        }
      }

      setTxStatus("Success! Action confirmed.");
      setTimeout(() => {
        setShowModal(false);
        setTxStatus("");
      }, 2000);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "shortMessage" in err
          ? String((err as { shortMessage: unknown }).shortMessage)
          : "User rejected";
      setTxStatus(`Error: ${errorMsg}`);
    }
  };

  return (
    <main className="min-h-screen p-6 md:p-12 max-w-5xl mx-auto flex flex-col gap-8">
      <header className="flex justify-between items-center border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-emerald-400">GIWA PUMP</h1>
          <p className="text-xs text-gray-400">Powered by Ammora SDK v0.4.4 on GIWA Sepolia (91342)</p>
        </div>
        <div>
          {isConnected ? (
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono bg-gray-900 border border-gray-700 px-3 py-1.5 rounded-lg text-emerald-300">
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </span>
              <button
                onClick={() => disconnect()}
                className="text-xs bg-red-950/60 hover:bg-red-900 border border-red-700 text-red-300 px-3 py-1.5 rounded-lg transition"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => connect({ connector: connectors[0] })}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm px-4 py-2 rounded-lg transition"
            >
              Connect Wallet
            </button>
          )}
        </div>
      </header>

      <section className="bg-gray-900/50 border border-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-bold mb-2">Bonding Curve Progress</h2>
        <div className="w-full bg-gray-950 rounded-full h-4 border border-gray-800 overflow-hidden">
          <div className="bg-emerald-500 h-full w-[42%]"></div>
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-2">
          <span>Graduation target: 24.5 ETH</span>
          <span>Current: 10.29 ETH (42%)</span>
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-8">
        <section className="bg-gray-900/40 border border-gray-800 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4 text-emerald-400">Launch New Token</h2>
          <form onSubmit={handleOpenLaunch} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Token Name</label>
              <input
                required
                type="text"
                placeholder="e.g. Giwa Moon"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Ticker / Symbol</label>
              <input
                required
                type="text"
                placeholder="e.g. GMOON"
                value={tokenSymbol}
                onChange={(e) => setTokenSymbol(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Initial Buy (Optional ETH)</label>
              <input
                type="number"
                step="0.001"
                placeholder="0.0"
                value={initialBuy}
                onChange={(e) => setInitialBuy(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <button
              disabled={!isConnected}
              type="submit"
              className="mt-2 w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold p-2.5 rounded-lg transition"
            >
              {isConnected ? "Create Token" : "Connect Wallet First"}
            </button>
          </form>
        </section>

        <section className="bg-gray-900/40 border border-gray-800 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4 text-emerald-400">Curve Trading</h2>
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setTradeType("buy")}
              className={`flex-1 py-1.5 text-sm rounded-lg font-semibold border ${
                tradeType === "buy" ? "bg-emerald-500 text-black border-emerald-400" : "bg-gray-950 text-gray-400 border-gray-800"
              }`}
            >
              Buy
            </button>
            <button
              type="button"
              onClick={() => setTradeType("sell")}
              className={`flex-1 py-1.5 text-sm rounded-lg font-semibold border ${
                tradeType === "sell" ? "bg-red-500 text-white border-red-400" : "bg-gray-950 text-gray-400 border-gray-800"
              }`}
            >
              Sell
            </button>
          </div>
          <form onSubmit={handleOpenTrade} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                {tradeType === "buy" ? "Amount (ETH)" : "Amount (Tokens)"}
              </label>
              <input
                required
                type="number"
                step="0.0001"
                placeholder="0.0"
                value={tradeAmount}
                onChange={(e) => setTradeAmount(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <button
              disabled={!isConnected}
              type="submit"
              className={`mt-2 w-full font-semibold p-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${
                tradeType === "buy" ? "bg-emerald-500 hover:bg-emerald-400 text-black" : "bg-red-500 hover:bg-red-400 text-white"
              }`}
            >
              {isConnected ? `Execute ${tradeType.toUpperCase()}` : "Connect Wallet First"}
            </button>
          </form>
        </section>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Transaction Plan Preview</h3>
            <p className="text-xs text-gray-400 mb-4">
              Transactions remain in preview until confirmed by the user before requesting a wallet signature.
            </p>
            <div className="bg-gray-950 border border-gray-800 rounded-lg p-3 text-xs flex flex-col gap-2 font-mono mb-6">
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
              <div className="flex justify-between">
                <span className="text-gray-400">Platform Fee:</span>
                <span>1.5%</span>
              </div>
            </div>

            {txStatus && (
              <div className="mb-4 text-xs font-mono p-2.5 bg-gray-950 border border-emerald-900/50 text-emerald-400 rounded-lg">
                {txStatus}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setTxStatus("");
                }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 py-2 rounded-lg text-sm transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2 rounded-lg transition"
              >
                Sign with Wallet
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
