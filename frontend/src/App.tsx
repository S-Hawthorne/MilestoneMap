import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "addMilestone", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "celebrate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getMilestone", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "achiever", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "celebrations", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "achiever", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "celebrations", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getJourney", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalMilestones", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#4ade80";
const CATEGORIES = ["Career", "Health", "Learning", "Personal", "Financial", "Creative", "Other"];
const CAT_EMOJI: Record<string, string> = { Career: "💼", Health: "💪", Learning: "📚", Personal: "🌱", Financial: "💰", Creative: "🎨", Other: "⭐" };

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "add">("feed");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Career");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalMilestones" });
  const { data: recent, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });

  useEffect(() => { if (isSuccess) { refetch(); refetchRecent(); setTitle(""); setDescription(""); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  const milestones = (recent as any[]) ?? [];
  const totalNum = Number(total ?? 0);

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🗺️ MilestoneMap</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} milestones achieved</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "add"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "feed" ? "🗺️ Community Feed" : "Add Milestone"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          <div>
            {milestones.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No milestones yet. Add yours!</div> :
              milestones.map((m: any, i: number) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 16 }}>{CAT_EMOJI[m.category] ?? "⭐"}</span>
                      <span style={{ fontSize: 11, color: ACCENT, fontWeight: 600 }}>{m.category}</span>
                    </div>
                    <span style={{ fontSize: 11, color: "#475569" }}>{formatDistanceToNow(Number(m.createdAt))}</span>
                  </div>
                  <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 15, marginBottom: 4 }}>{m.title}</div>
                  {m.description && <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{m.description}</div>}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "#475569" }}>by {shortAddr(m.achiever)}</span>
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "celebrate", args: [BigInt(totalNum - 1 - i)] }, { onSuccess: h => setTxHash(h) })} disabled={!address || isPending} style={{ padding: "4px 10px", background: ACCENT + "22", color: ACCENT, border: `1px solid ${ACCENT}44`, borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 600 }}>
                      🎉 Celebrate ({m.celebrations.toString()})
                    </button>
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {tab === "add" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => <button key={c} onClick={() => setCategory(c)} style={{ padding: "5px 10px", borderRadius: 14, border: "none", background: category === c ? ACCENT : "#334155", color: category === c ? "#000" : "#fff", cursor: "pointer", fontSize: 11, fontWeight: category === c ? 700 : 400 }}>{CAT_EMOJI[c]} {c}</button>)}
                  </div>
                </div>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Milestone title..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Tell your story..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 14 }} />
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "addMilestone", args: [title, description, category] }, { onSuccess: h => setTxHash(h) })} disabled={!title || isPending} style={{ width: "100%", padding: 12, background: title ? ACCENT : "#334155", color: title ? "#000" : "#fff", border: "none", borderRadius: 8, cursor: title ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Adding..." : isSuccess ? "✅ Milestone Added!" : "🗺️ Add Milestone"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
