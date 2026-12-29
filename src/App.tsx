import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CalendarCheck, DoorOpen } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AccountBar } from "@/components/AccountBar";
import { BrandMark } from "@/components/BrandMark";
import { AppShell } from "@/components/layout/AppShell";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RequireSignIn } from "@/lib/auth";
import Index from "./pages/Index";
import Login from "./pages/Login";
import MyBookings from "./pages/MyBookings";
import NotFound from "./pages/NotFound";
import RoomTimeline from "./pages/RoomTimeline";
import SignUp from "./pages/SignUp";

const queryClient = new QueryClient();

const NAV = [
  { label: "Rooms", href: "/", icon: DoorOpen },
  { label: "My Bookings", href: "/my-bookings", icon: CalendarCheck },
];

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route
            path="/*"
            element={
              <RequireSignIn>
                <AppShell
                  layout="topbar"
                  appName="MeetingRoom Book"
                  logo={<BrandMark />}
                  nav={NAV}
                  topBar={<AccountBar />}
                >
                  <Routes>
                    <Route index element={<Index />} />
                    <Route path="rooms/:roomId" element={<RoomTimeline />} />
                    <Route path="my-bookings" element={<MyBookings />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </AppShell>
              </RequireSignIn>
            }
          />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
