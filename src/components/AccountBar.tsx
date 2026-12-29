import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOut, useUser } from "@/lib/auth";

/** The signed-in name and the Log out button, shown at the right of the top bar. */
export function AccountBar() {
  const user = useUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>
      <Button variant="outline" size="sm" onClick={signOut}>
        <LogOut className="size-4" />
        Log out
      </Button>
    </div>
  );
}
