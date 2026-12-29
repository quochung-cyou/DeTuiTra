import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { calculateTotalExpense } from "@/utils/transactionUtils";

/**
 * Everything the fund page needs, in one place: resolves the fund for the route (realtime list first, Firestore
 * fallback), keeps it fresh, loads the people it references, and derives balances + stats.
 */
export function useFundPage(id: string | undefined) {
  const navigate = useNavigate();
  const { funds, selectedFund, setSelectedFund, getFundById, transactions, transactionsLoaded, calculateBalances, loadUsers, currentUser } = useApp();
  const [usersReady, setUsersReady] = useState(false);

  useEffect(() => {
    if (!id || selectedFund?.id === id) return;
    const known = funds.find((f) => f.id === id);
    if (known) return setSelectedFund(known);
    getFundById(id)
      .then((loaded) => (loaded ? setSelectedFund(loaded) : navigate("/dashboard")))
      .catch((e) => { console.error("Error loading fund:", e); navigate("/dashboard"); });
  }, [id, funds, selectedFund, setSelectedFund, navigate, getFundById]);

  // Pick up realtime changes to the fund itself (members added/removed, renamed...)
  useEffect(() => {
    const live = funds.find((f) => f.id === id);
    if (live && selectedFund?.id === live.id && live !== selectedFund) setSelectedFund(live);
  }, [funds, id, selectedFund, setSelectedFund]);

  const fundTx = useMemo(() => transactions.filter((t) => t.fundId === selectedFund?.id), [transactions, selectedFund?.id]);

  // Names/avatars for members and anyone appearing in a transaction
  useEffect(() => {
    if (!selectedFund) return;
    const ids = [...new Set([...(selectedFund.members || []), ...fundTx.flatMap((t) => [t.paidBy, ...t.splits.map((s) => s.userId)])])];
    if (ids.length === 0) return setUsersReady(true);
    loadUsers(ids).catch((e) => console.error("Error loading users:", e)).finally(() => setUsersReady(true));
  }, [selectedFund, fundTx, loadUsers]);

  const balances = useMemo(
    () => (selectedFund ? calculateBalances(selectedFund.id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- balances derive from transactions
    [selectedFund, calculateBalances, transactions],
  );
  const stats = useMemo(() => {
    const total = fundTx.length;
    const spent = calculateTotalExpense(fundTx);
    return { total, spent, avg: total ? spent / total : 0 };
  }, [fundTx]);

  const ready = !!selectedFund && selectedFund.id === id && usersReady;
  const myBalance = balances.find((b) => b.userId === currentUser?.id)?.amount ?? 0;
  return { fund: ready ? selectedFund : null, fundTx, balances, stats, myBalance, loaded: transactionsLoaded };
}
