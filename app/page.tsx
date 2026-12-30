'use client';

import { useState } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';

export default function Home() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  const [tokenName, setTokenName] = useState('');
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [feeRate, setFeeRate] = useState('1.5');
  const [tradeAmount, setTradeAmount] = useState('');
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-8">
      {/* هدر */}
      <header className="flex justify-between items-center border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-emerald-400">GIWA PUMP</h1>
          <p className="text-xs text-slate-400">Powered by Ammora SDK (GIWA Sepolia - 91342)</p>
        </div>
        <div>
          {isConnected ? (
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono bg-slate-800 px-3 py-1.5 rounded-md border border-slate-700">
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </span>
              <button
                onClick={() => disconnect()}
                className="text-xs bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-md font-medium"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => connect({ connector: injected() })}
              className="text-xs bg-emerald-500 hover:bg-emerald-600 text-black font-semibold px-4 py-2 rounded-md transition"
            >
              Connect Wallet
            </button>
          )}
        </div>
      </header>

      {/* وضعیت لانچ‌پد و فاز پیشرفت */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="font-semibold text-slate-200">Bonding Curve Progress (Graduation View)</span>
          <span className="text-emerald-400 font-mono font-medium">42.5%</span>
        </div>
        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
          <div className="bg-emerald-500 h-full w-[42.5%]" />
        </div>
        <p className="text-xs text-slate-400">
          When the market cap hits the threshold, liquidity automatically moves to Ammora ARL Pool.
        </p>
      </section>

      {/* دو ستون: ساخت توکن و ترید */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* فرم ساخت توکن */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-semibold text-slate-200">Launch New Token</h2>
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-slate-400 mb-1">Token Name</label>
              <input
                type="text"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                placeholder="e.g. GIWA Moon"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Symbol</label>
              <input
                type="text"
                value={tokenSymbol}
                onChange={(e) => setTokenSymbol(e.target.value)}
                placeholder="e.g. GMOON"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Owner Fee (%)</label>
              <select
                value={feeRate}
                onChange={(e) => setFeeRate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="1">1.0%</option>
                <option value="1.5">1.5% (Configured)</option>
                <option value="2">2.0%</option>
              </select>
            </div>
            <button
              onClick={() => setPreviewOpen(true)}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-semibold py-2.5 rounded-lg transition"
            >
              Preview & Create Launch
            </button>
          </div>
        </section>

        {/* بخش معامله (Trade) */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-semibold text-slate-200">Curve Trading</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setTradeType('buy')}
              className={`flex-1 py-1.5 rounded text-sm font-semibold transition ${
                tradeType === 'buy' ? 'bg-emerald-500 text-black' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setTradeType('sell')}
              className={`flex-1 py-1.5 rounded text-sm font-semibold transition ${
                tradeType === 'sell' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Sell
            </button>
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-slate-400 mb-1">
                {tradeType === 'buy' ? 'ETH Amount In' : 'Token Amount'}
              </label>
              <input
                type="number"
                value={tradeAmount}
                onChange={(e) => setTradeAmount(e.target.value)}
                placeholder="0.05"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="bg-slate-950 border border-slate-800 p-3 rounded text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Fee Breakdown</span>
                <span>{feeRate}%</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Network</span>
                <span>GIWA Sepolia (91342)</span>
              </div>
            </div>
            <button
              onClick={() => setPreviewOpen(true)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-lg border border-slate-700 transition"
            >
              Quote & Plan Transaction
            </button>
          </div>
        </section>
      </div>

      {/* مدال پیش‌نمایش تراکنش (Preview Modal) */}
      {previewOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-100">Transaction Plan Preview</h3>
            <p className="text-xs text-slate-400">
              Transactions remain in preview until confirmed by the user before requesting a wallet signature.
            </p>
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg space-y-2 text-sm font-mono text-slate-300">
              <div className="flex justify-between">
                <span>Target Chain:</span>
                <span className="text-emerald-400">GIWA Sepolia (91342)</span>
              </div>
              <div className="flex justify-between">
                <span>Protocol:</span>
                <span>Ammora SDK v0.4.4</span>
              </div>
              <div className="flex justify-between">
                <span>Platform Fee:</span>
                <span>{feeRate}%</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setPreviewOpen(false)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-lg text-sm font-medium"
              >
                Close
              </button>
              <button
                onClick={() => {
                  alert('Ready to sign on GIWA Sepolia network.');
                  setPreviewOpen(false);
                }}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-black py-2 rounded-lg text-sm font-semibold"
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
