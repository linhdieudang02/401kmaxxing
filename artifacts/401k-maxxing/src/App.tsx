import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import ClientsList from "@/pages/clients/index";
import ClientDetail from "@/pages/clients/detail";
import NewClient from "@/pages/clients/new";
import EtfsList from "@/pages/etfs/index";
import EtfDetail from "@/pages/etfs/detail";
import RegimesList from "@/pages/regimes/index";
import SignalsList from "@/pages/signals/index";
import BacktestPage from "@/pages/backtest/index";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Landing />
      </Route>
      <Route path="/dashboard">
        <Layout><Dashboard /></Layout>
      </Route>
      <Route path="/clients">
        <Layout><ClientsList /></Layout>
      </Route>
      <Route path="/clients/new">
        <Layout><NewClient /></Layout>
      </Route>
      <Route path="/clients/:clientId">
        <Layout><ClientDetail /></Layout>
      </Route>
      <Route path="/etfs">
        <Layout><EtfsList /></Layout>
      </Route>
      <Route path="/etfs/:etfId">
        <Layout><EtfDetail /></Layout>
      </Route>
      <Route path="/regimes">
        <Layout><RegimesList /></Layout>
      </Route>
      <Route path="/signals">
        <Layout><SignalsList /></Layout>
      </Route>
      <Route path="/backtest">
        <Layout><BacktestPage /></Layout>
      </Route>
      <Route>
        <Layout><NotFound /></Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
