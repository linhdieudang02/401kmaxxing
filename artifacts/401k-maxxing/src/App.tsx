import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { useRole } from "@/hooks/useRole";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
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
import EducationPage from "@/pages/education";
import AboutPage from "@/pages/about";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#D4307A",
    colorForeground: "#1C0F2E",
    colorMutedForeground: "#6B5080",
    colorDanger: "#C0392B",
    colorBackground: "#FFFFFF",
    colorInput: "#F3F0FA",
    colorInputForeground: "#1C0F2E",
    colorNeutral: "#C4AEE0",
    fontFamily: "'Nunito', ui-sans-serif, system-ui, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-lg",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[#1C0F2E] font-bold",
    headerSubtitle: "text-[#6B5080]",
    socialButtonsBlockButtonText: "text-[#1C0F2E] font-semibold",
    formFieldLabel: "text-[#1C0F2E] font-semibold",
    footerActionLink: "text-[#D4307A] font-semibold",
    footerActionText: "text-[#6B5080]",
    dividerText: "text-[#6B5080]",
    identityPreviewEditButton: "text-[#D4307A]",
    formFieldSuccessText: "text-emerald-600",
    alertText: "text-[#1C0F2E]",
    logoBox: "mb-2",
    logoImage: "h-10 w-10 rounded-xl",
    socialButtonsBlockButton: "border border-[#C4AEE0] hover:bg-[#F3F0FA]",
    formButtonPrimary: "bg-[#D4307A] hover:bg-[#B8266A] text-white font-bold",
    formFieldInput: "bg-[#F3F0FA] border-[#C4AEE0] text-[#1C0F2E]",
    footerAction: "bg-[#F8F5FF]",
    dividerLine: "bg-[#C4AEE0]",
    alert: "bg-[#FFF0F6]",
    otpCodeFieldInput: "border-[#C4AEE0] text-[#1C0F2E]",
    formFieldRow: "",
    main: "",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function HomeRedirect() {
  const { role, myClient, isLoading } = useRole();

  return (
    <>
      <Show when="signed-in">
        {isLoading ? (
          <div className="flex min-h-[100dvh] items-center justify-center">
            <span className="text-muted-foreground text-sm animate-pulse">Loading…</span>
          </div>
        ) : role === "admin" ? (
          <Redirect to="/dashboard" />
        ) : role === "client" && myClient ? (
          <Redirect to={`/clients/${myClient.clientId}`} />
        ) : (
          <Layout>
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <h2 className="text-xl font-bold text-foreground mb-2">No Portfolio Found</h2>
              <p className="text-muted-foreground text-sm max-w-sm">
                Your account isn't linked to a client portfolio yet. Please contact your advisor.
              </p>
            </div>
          </Layout>
        )}
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">
        <Layout>{children}</Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />

      <Route path="/education">
        <Layout><EducationPage /></Layout>
      </Route>
      <Route path="/about">
        <Layout><AboutPage /></Layout>
      </Route>

      <Route path="/dashboard">
        <ProtectedRoute><Dashboard /></ProtectedRoute>
      </Route>
      <Route path="/clients">
        <ProtectedRoute><ClientsList /></ProtectedRoute>
      </Route>
      <Route path="/clients/new">
        <ProtectedRoute><NewClient /></ProtectedRoute>
      </Route>
      <Route path="/clients/:clientId">
        <ProtectedRoute><ClientDetail /></ProtectedRoute>
      </Route>
      <Route path="/etfs">
        <ProtectedRoute><EtfsList /></ProtectedRoute>
      </Route>
      <Route path="/etfs/:etfId">
        <ProtectedRoute><EtfDetail /></ProtectedRoute>
      </Route>
      <Route path="/regimes">
        <ProtectedRoute><RegimesList /></ProtectedRoute>
      </Route>
      <Route path="/signals">
        <ProtectedRoute><SignalsList /></ProtectedRoute>
      </Route>
      <Route path="/backtest">
        <ProtectedRoute><BacktestPage /></ProtectedRoute>
      </Route>
      <Route>
        <Layout><NotFound /></Layout>
      </Route>
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to your 401k-Maxxing account",
          },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Start optimizing your retirement portfolio",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkQueryClientCacheInvalidator />
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
