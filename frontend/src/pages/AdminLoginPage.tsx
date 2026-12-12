import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/app/AuthShell";
import { api } from "@/lib/api-client";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.loginAdmin({ email, password });
      toast.success("Signed in as Administrator");
      navigate("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Administrator sign in"
      subtitle="Manage events, seat inventory, and listings."
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
        <Shield className="h-3.5 w-3.5" /> Event Operations Portal
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="admin-email">Admin email</Label>
          <Input
            className="h-11 bg-card shadow-none"
            id="admin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-password">Password</Label>
          <Input
            className="h-11 bg-card shadow-none"
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-12 w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />} Sign in to Admin Portal
        </Button>
        <p className="border-t border-border pt-3 text-center text-xs text-muted-foreground">
          Looking to book tickets?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Member sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
