```typescriptreact
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowDownLeft, ArrowUpRight, Banknote, CreditCard, Gift, Landmark, PiggyBank, Wallet } from 'lucide-react';
import Link from "next/link";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/main/dashboard-header";
import { SwipeableGoalCard } from "@/components/main/swipeable-goal-card";
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item";

export default async function Dashboard() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/login");
  }

  const { data: userProfile, error: profileError } = await supabase
    .from("user_profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .single();

  const { data: goals, error: goalsError } = await supabase
    .from("goals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const { data: transactions, error: transactionsError } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", user.id)
    .order("timestamp", { ascending: false })
    .limit(5);

  const moneyMatters = [
    {
      title: "Savings Account",
      amount: "1,50,000",
      icon: Landmark,
      color: "bg-blue-500/20 text-blue-400",
      buttonColor: "bg-blue-500/10 hover:bg-blue-500/20",
    },
    {
      title: "Credit Card",
      amount: "-25,000",
      icon: CreditCard,
      color: "bg-orange-500/20 text-orange-400",
      buttonColor: "bg-orange-500/10 hover:bg-orange-500/20",
    },
    {
      title: "Investment Portfolio",
      amount: "5,00,000",
      icon: PiggyBank,
      color: "bg-green-500/20 text-green-400",
      buttonColor: "bg-green-500/10 hover:bg-green-500/20",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader userProfile={userProfile} />
      <main className="flex-1 space-y-4 p-4 pt-6 md:p-8">
        <Card className="bg-green-500/10 border-green-500/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-green-500/20 p-2 rounded-lg">
                <Gift className="h-6 w-6 text-green-400" />
              </div>
              <div>
                <p className="text-sm font-semibold">Monthly insights ready!</p>
                <p className="text-xs text-muted-foreground">
                  View your spending analysis
                </p>
              </div>
            </div>
            <Link href="/insights">
              <Button
                variant="secondary"
                className="bg-green-500/20 hover:bg-green-500/30 text-green-400"
              >
                View
              </Button>
            </Link>
          </CardContent>
        </Card>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold tracking-tight">
              Money Matters
            </h2>
            <Link href="/insights">
              <Button variant="link" className="text-sm">
                View all
              </Button>
            </Link>
          </div>
          <div className="space-y-2">
            {moneyMatters.map((item) => (
              <Card key={item.title} className="bg-card/50">
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={\`p-2 rounded-lg ${item.color}\`}>
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-lg font-semibold">₹{item.amount}</p>
                    </div>
                  </div>
                  <Button size="sm" className={item.buttonColor}>
                    View
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold tracking-tight">Your Goals</h2>
            <Link href="/goals">
              <Button variant="link" className="text-sm">
                View all
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {goals && goals.length > 0 ? (
              goals
                .slice(0, 2)
                .map((goal) => <SwipeableGoalCard key={goal.id} goal={goal} />)
            ) : (
              <Card>
                <CardContent className="p-4 text-center text-muted-foreground">
                  <p>No goals set yet.</p>
                  <Link href="/goals">
                    <Button variant="link">Create a Goal</Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold tracking-tight">
              Recent Activity
            </h2>
            <Link href="/insights">
              <Button variant="link" className="text-sm">
                View all
              </Button>
            </Link>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="space-y-2">
                {transactions && transactions.length > 0 ? (
                  transactions.map((transaction) => (
                    <SwipeableTransactionItem
                      key={transaction.id}
                      transaction={transaction}
                    />
                  ))
                ) : (
                  <div className="p-4 text-center text-muted-foreground">
                    No recent transactions.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
