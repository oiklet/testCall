import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { FontSizeProvider } from "./contexts/FontSizeContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import MemberDetail from "./pages/MemberDetail";
import Instructors from "./pages/Instructors";
import Settings from "./pages/Settings";
import MembershipProducts from "./pages/MembershipProducts";
import Stats from "./pages/Stats";
import KakaoMessages from "./pages/KakaoMessages";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Login} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/members"} component={Members} />
      <Route path={"/members/:id"} component={MemberDetail} />
      <Route path={"/instructors"} component={Instructors} />
      <Route path={"/kakao-messages"} component={KakaoMessages} />
      <Route path={"/settings"} component={Settings} />
      <Route path={"/membership-products"} component={MembershipProducts} />
      <Route path={"/stats"} component={Stats} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <FontSizeProvider>
        <ThemeProvider
          defaultTheme="light"
          switchable
        >
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </ThemeProvider>
      </FontSizeProvider>
    </ErrorBoundary>
  );
}

export default App;
