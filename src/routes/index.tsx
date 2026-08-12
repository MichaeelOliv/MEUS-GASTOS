import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, FileDown, Trash2, Wallet, PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES, formatBRL, formatDate, useExpenses } from "@/lib/expenses";
import { exportExpensesPdf } from "@/lib/export-pdf";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meus Gastos — Controle de despesas com PDF" },
      {
        name: "description",
        content:
          "Registre despesas por categoria, acompanhe o total do mês e exporte um relatório em PDF direto do celular.",
      },
      { property: "og:title", content: "Meus Gastos — Controle de despesas com PDF" },
      {
        property: "og:description",
        content: "Controle simples de gastos com resumo por categoria e exportação em PDF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const today = () => new Date().toISOString().slice(0, 10);

function Index() {
  const { expenses, add, remove, income, setIncome } = useExpenses();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [date, setDate] = useState(today());
  const [open, setOpen] = useState(false);
  const [editIncome, setEditIncome] = useState(false);
  const [incomeDraft, setIncomeDraft] = useState("");

  const total = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const monthTotal = useMemo(() => {
    const p = today().slice(0, 7);
    return expenses.filter((e) => e.date.startsWith(p)).reduce((s, e) => s + e.amount, 0);
  }, [expenses]);
  const balance = income - monthTotal;
  const usedPct = income > 0 ? Math.min((monthTotal / income) * 100, 100) : 0;

  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    expenses.forEach((e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const value = parseFloat(amount.replace(",", "."));
    if (!description.trim() || !Number.isFinite(value) || value <= 0) return;
    add({ description: description.trim(), amount: value, category, date });
    setDescription("");
    setAmount("");
    setOpen(false);
  }

  function saveIncome(ev: React.FormEvent) {
    ev.preventDefault();
    const value = parseFloat(incomeDraft.replace(",", "."));
    setIncome(Number.isFinite(value) && value >= 0 ? value : 0);
    setEditIncome(false);
  }

  return (
    <main className="min-h-screen bg-background pb-28">
      <header className="bg-brand px-5 pt-10 pb-16 text-primary-foreground">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center gap-2 text-sm opacity-80">
            <Wallet className="size-4" />
            Meus Gastos - Aplicação criada por @Michaeel Oliveira
          </div>
          <h1 className="mt-4 text-sm font-medium opacity-80">
            {income > 0 ? (balance < 0 ? "Você excedeu a renda em" : "Sobra do mês") : "Total gasto no mês"}
          </h1>
          <p className="mt-1 text-4xl font-semibold tracking-tight">
            {formatBRL(income > 0 ? Math.abs(balance) : monthTotal)}
          </p>
          <p className="mt-2 text-xs opacity-75">
            Renda: {formatBRL(income)} · Gastos do mês: {formatBRL(monthTotal)}
          </p>
          {income > 0 && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-foreground/25">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${usedPct}%` }}
              />
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto -mt-10 max-w-xl px-4">
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Renda mensal</p>
              <p className="text-lg font-semibold">{formatBRL(income)}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIncomeDraft(income ? String(income).replace(".", ",") : "");
                setEditIncome((v) => !v);
              }}
            >
              <PiggyBank className="size-4" /> {income > 0 ? "Editar" : "Definir"}
            </Button>
          </div>

          {editIncome && (
            <form onSubmit={saveIncome} className="mt-3 flex gap-2">
              <Input
                autoFocus
                inputMode="decimal"
                value={incomeDraft}
                onChange={(e) => setIncomeDraft(e.target.value)}
                placeholder="Ex.: 3500,00"
                aria-label="Valor da renda mensal"
              />
              <Button type="submit">Salvar</Button>
            </form>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Renda</p>
              <p className="text-sm font-semibold">{formatBRL(income)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Gastos</p>
              <p className="text-sm font-semibold">{formatBRL(monthTotal)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sobra</p>
              <p
                className={`text-sm font-semibold ${balance < 0 ? "text-destructive" : "text-primary"}`}
              >
                {formatBRL(balance)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <Button className="flex-1" onClick={() => setOpen((v) => !v)}>
              <Plus className="size-4" /> Novo gasto
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              disabled={!expenses.length}
              onClick={() => exportExpensesPdf(expenses, `Gerado em ${formatDate(today())}`, income)}
            >
              <FileDown className="size-4" /> Exportar PDF
            </Button>
          </div>


          {open && (
            <form onSubmit={submit} className="mt-4 space-y-3 border-t border-border pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="desc">Descrição</Label>
                <Input
                  id="desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Almoço, Uber, mercado..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="amount">Valor (R$)</Label>
                  <Input
                    id="amount"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="date">Data</Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Categoria</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">
                Salvar gasto
              </Button>
            </form>
          )}
        </div>

        {byCategory.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Por categoria</h2>
            <div className="space-y-2">
              {byCategory.map(([c, v]) => (
                <div key={c} className="rounded-xl bg-card p-3 shadow-card">
                  <div className="flex justify-between text-sm font-medium">
                    <span>{c}</span>
                    <span>{formatBRL(v)}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${total ? (v / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-6">
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Lançamentos</h2>
          {expenses.length === 0 ? (
            <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground shadow-card">
              Nenhum gasto registrado ainda. Toque em “Novo gasto” para começar.
            </p>
          ) : (
            <ul className="space-y-2">
              {expenses.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center gap-3 rounded-xl bg-card p-3 shadow-card"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.category} · {formatDate(e.date)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{formatBRL(e.amount)}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Excluir gasto"
                    onClick={() => remove(e.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <footer className="fixed bottom-0 left-0 right-0 z-10 border-t border-border bg-background/80 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto max-w-xl text-center text-xs opacity-70">
          Feito por{" "}
          <a
            href="https://github.com/MichaeelOliv"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:no-underline"
          >
            ★ Michael Oliveira
          </a>
        </div>
      </footer>
    </main>

  );
}
