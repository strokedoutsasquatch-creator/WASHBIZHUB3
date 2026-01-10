import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Building2,
  Key,
  Palette,
  Globe,
  CreditCard,
  BarChart3,
  Shield,
  Plus,
  Copy,
  Trash2,
  Settings,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  Crown,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  Loader2,
  ArrowUpRight,
  ChevronRight,
  Server,
  Lock,
  Users
} from "lucide-react";

interface Tenant {
  id: string;
  businessName: string;
  businessEmail: string;
  tier: string;
  status: string;
  creditBalance: number;
  monthlyCredits: number;
  customDomain: string | null;
  domainVerified: boolean;
  requestsToday: number;
  requestsThisMonth: number;
  rateLimit: number;
  dailyLimit: number;
  monthlyLimit: number;
  createdAt: string;
}

interface Branding {
  id: string;
  tenantId: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  companyName: string | null;
  tagline: string | null;
  showPoweredBy: boolean;
}

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  clientName: string | null;
  status: string;
  requestsToday: number;
  requestsThisMonth: number;
  totalRequests: number;
  createdAt: string;
}

interface Plan {
  id: string;
  name: string;
  tier: string;
  description: string;
  monthlyPriceUsd: string;
  monthlyCredits: number;
  features: string[];
}

const TIER_CONFIG = {
  starter: { color: "bg-blue-500", icon: Zap, label: "Starter" },
  professional: { color: "bg-[#C8A661]", icon: Crown, label: "Professional" },
  enterprise: { color: "bg-[#0A1628]", icon: Building2, label: "Enterprise" },
};

const STATUS_CONFIG = {
  pending: { color: "bg-amber-500", label: "Pending" },
  active: { color: "bg-green-500", label: "Active" },
  suspended: { color: "bg-red-500", label: "Suspended" },
  revoked: { color: "bg-gray-500", label: "Revoked" },
};

export default function WhiteLabelAdmin() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [newApiKey, setNewApiKey] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    businessName: "",
    businessEmail: "",
    businessPhone: "",
    businessWebsite: "",
    tier: "starter",
  });
  const [apiKeyForm, setApiKeyForm] = useState({
    name: "",
    clientName: "",
    clientEmail: "",
  });

  const { data: tenantData, isLoading: tenantLoading } = useQuery<{ tenant: Tenant | null; branding: Branding | null }>({
    queryKey: ["/api/white-label/my-tenant"],
    enabled: isAuthenticated,
  });

  const { data: plansData, isLoading: plansLoading } = useQuery<{ plans: Plan[]; creditPackages: any[] }>({
    queryKey: ["/api/white-label/plans"],
  });

  const { data: apiKeysData, isLoading: apiKeysLoading } = useQuery<{ keys: ApiKey[] }>({
    queryKey: ["/api/white-label/api-keys", tenantData?.tenant?.id],
    enabled: !!tenantData?.tenant?.id,
  });

  const { data: usageData, isLoading: usageLoading } = useQuery<{ summary: any; apiKeyStats: any[] }>({
    queryKey: ["/api/white-label/usage", tenantData?.tenant?.id],
    enabled: !!tenantData?.tenant?.id,
  });

  const createTenantMutation = useMutation({
    mutationFn: async (data: typeof createForm) => {
      const res = await apiRequest("POST", "/api/white-label/tenants", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "White label account created successfully!" });
      setShowCreateDialog(false);
      queryClient.invalidateQueries({ queryKey: ["/api/white-label/my-tenant"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create account", variant: "destructive" });
    },
  });

  const createApiKeyMutation = useMutation({
    mutationFn: async (data: typeof apiKeyForm) => {
      const res = await apiRequest("POST", `/api/white-label/api-keys/${tenantData?.tenant?.id}`, data);
      return res.json();
    },
    onSuccess: (data: any) => {
      setNewApiKey(data.key);
      toast({ title: "API Key Created", description: "Save this key now - it won't be shown again!" });
      queryClient.invalidateQueries({ queryKey: ["/api/white-label/api-keys"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create API key", variant: "destructive" });
    },
  });

  const updateBrandingMutation = useMutation({
    mutationFn: async (data: Partial<Branding>) => {
      const res = await apiRequest("PUT", `/api/white-label/branding/${tenantData?.tenant?.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Branding updated successfully!" });
      queryClient.invalidateQueries({ queryKey: ["/api/white-label/my-tenant"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update branding", variant: "destructive" });
    },
  });

  const revokeApiKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      const res = await apiRequest("DELETE", `/api/white-label/api-keys/${keyId}`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "API key revoked" });
      queryClient.invalidateQueries({ queryKey: ["/api/white-label/api-keys"] });
    },
  });

  const tenant = tenantData?.tenant as Tenant | undefined;
  const branding = tenantData?.branding as Branding | undefined;
  const plans = (plansData?.plans || []) as Plan[];
  const creditPackages = plansData?.creditPackages || [];
  const apiKeys = (apiKeysData?.keys || []) as ApiKey[];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Copied to clipboard" });
  };

  if (tenantLoading || plansLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] via-[#0f1f38] to-[#0A1628] flex items-center justify-center">
        <div className="flex items-center gap-3 text-white">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Loading White Label Suite...</span>
        </div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] via-[#0f1f38] to-[#0A1628] p-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
              Enterprise White Label
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              White Label Suite
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Rebrand and resell Blog Factory under your own identity. Full API access, custom branding, and enterprise support.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {plans.map((plan) => {
              const tierConfig = TIER_CONFIG[plan.tier as keyof typeof TIER_CONFIG] || TIER_CONFIG.starter;
              const TierIcon = tierConfig.icon;
              const features = typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features || [];
              
              return (
                <Card key={plan.id} className={`bg-[#0f1f38] border-[#1a2d4a] relative overflow-hidden ${plan.tier === 'professional' ? 'ring-2 ring-[#C8A661]' : ''}`}>
                  {plan.tier === 'professional' && (
                    <div className="absolute top-0 right-0 bg-[#C8A661] text-[#0A1628] text-xs font-bold px-3 py-1">
                      POPULAR
                    </div>
                  )}
                  <CardHeader>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`p-2 rounded-lg ${tierConfig.color}`}>
                        <TierIcon className="w-5 h-5 text-white" />
                      </div>
                      <CardTitle className="text-white">{plan.name}</CardTitle>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-white">${plan.monthlyPriceUsd}</span>
                      <span className="text-gray-400">/month</span>
                    </div>
                    <CardDescription className="text-gray-400">{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-[#C8A661]">
                        <CreditCard className="w-4 h-4" />
                        <span className="font-semibold">{plan.monthlyCredits.toLocaleString()} credits/mo</span>
                      </div>
                      <Separator className="bg-[#1a2d4a]" />
                      <ul className="space-y-2">
                        {features.map((feature: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                            <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      className={`w-full ${plan.tier === 'professional' ? 'bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]' : 'bg-blue-600 hover:bg-blue-700'}`}
                      onClick={() => {
                        setCreateForm(prev => ({ ...prev, tier: plan.tier }));
                        setShowCreateDialog(true);
                      }}
                      data-testid={`button-select-plan-${plan.tier}`}
                    >
                      Get Started
                      <ArrowUpRight className="w-4 h-4 ml-1" />
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>

          <div className="text-center">
            <Button
              size="lg"
              variant="outline"
              className="border-[#C8A661]/50 text-[#C8A661] hover:bg-[#C8A661]/10"
              onClick={() => setShowCreateDialog(true)}
              data-testid="button-start-trial"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Start Free Trial
            </Button>
          </div>

          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogContent className="bg-[#0f1f38] border-[#1a2d4a] text-white max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#C8A661]" />
                  Create White Label Account
                </DialogTitle>
                <DialogDescription className="text-gray-400">
                  Set up your white label reseller account
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    value={createForm.businessName}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, businessName: e.target.value }))}
                    className="bg-[#0A1628] border-[#1a2d4a] text-white"
                    placeholder="Your Company Name"
                    data-testid="input-business-name"
                  />
                </div>
                <div>
                  <Label htmlFor="businessEmail">Business Email *</Label>
                  <Input
                    id="businessEmail"
                    type="email"
                    value={createForm.businessEmail}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, businessEmail: e.target.value }))}
                    className="bg-[#0A1628] border-[#1a2d4a] text-white"
                    placeholder="contact@company.com"
                    data-testid="input-business-email"
                  />
                </div>
                <div>
                  <Label htmlFor="businessWebsite">Website (optional)</Label>
                  <Input
                    id="businessWebsite"
                    value={createForm.businessWebsite}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, businessWebsite: e.target.value }))}
                    className="bg-[#0A1628] border-[#1a2d4a] text-white"
                    placeholder="https://company.com"
                    data-testid="input-business-website"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button
                  className="bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]"
                  onClick={() => createTenantMutation.mutate(createForm)}
                  disabled={createTenantMutation.isPending || !createForm.businessName || !createForm.businessEmail}
                  data-testid="button-create-account"
                >
                  {createTenantMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Create Account
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    );
  }

  const tierConfig = TIER_CONFIG[tenant.tier as keyof typeof TIER_CONFIG] || TIER_CONFIG.starter;
  const statusConfig = STATUS_CONFIG[tenant.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
  const TierIcon = tierConfig.icon;
  const usagePercent = tenant.monthlyLimit ? (tenant.requestsThisMonth / tenant.monthlyLimit) * 100 : 0;
  const creditsPercent = tenant.monthlyCredits ? (tenant.creditBalance / tenant.monthlyCredits) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A1628] via-[#0f1f38] to-[#0A1628] p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-white">{tenant.businessName}</h1>
              <Badge className={`${tierConfig.color} text-white`}>
                <TierIcon className="w-3 h-3 mr-1" />
                {tierConfig.label}
              </Badge>
              <Badge className={`${statusConfig.color} text-white`}>
                {statusConfig.label}
              </Badge>
            </div>
            <p className="text-gray-400">{tenant.businessEmail}</p>
          </div>
          <Button className="bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]" data-testid="button-upgrade-plan">
            <ArrowUpRight className="w-4 h-4 mr-1" />
            Upgrade Plan
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-[#0f1f38] border-[#1a2d4a]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Credits Balance</span>
                <CreditCard className="w-4 h-4 text-[#C8A661]" />
              </div>
              <div className="text-2xl font-bold text-white">{tenant.creditBalance.toLocaleString()}</div>
              <Progress value={creditsPercent} className="h-1 mt-2" />
              <div className="text-xs text-gray-500 mt-1">{tenant.monthlyCredits.toLocaleString()} monthly</div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f1f38] border-[#1a2d4a]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Requests Today</span>
                <BarChart3 className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-2xl font-bold text-white">{tenant.requestsToday.toLocaleString()}</div>
              <div className="text-xs text-gray-500 mt-1">/ {tenant.dailyLimit.toLocaleString()} daily limit</div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f1f38] border-[#1a2d4a]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Monthly Usage</span>
                <Server className="w-4 h-4 text-green-500" />
              </div>
              <div className="text-2xl font-bold text-white">{tenant.requestsThisMonth.toLocaleString()}</div>
              <Progress value={usagePercent} className="h-1 mt-2" />
              <div className="text-xs text-gray-500 mt-1">/ {tenant.monthlyLimit.toLocaleString()} limit</div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f1f38] border-[#1a2d4a]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">API Keys</span>
                <Key className="w-4 h-4 text-purple-500" />
              </div>
              <div className="text-2xl font-bold text-white">{apiKeys.length}</div>
              <div className="text-xs text-gray-500 mt-1">
                {apiKeys.filter(k => k.status === 'active').length} active
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-[#0f1f38] border border-[#1a2d4a]">
            <TabsTrigger value="overview" className="data-[state=active]:bg-[#1a2d4a]" data-testid="tab-overview">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="api-keys" className="data-[state=active]:bg-[#1a2d4a]" data-testid="tab-api-keys">
              <Key className="w-4 h-4 mr-2" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="branding" className="data-[state=active]:bg-[#1a2d4a]" data-testid="tab-branding">
              <Palette className="w-4 h-4 mr-2" />
              Branding
            </TabsTrigger>
            <TabsTrigger value="domain" className="data-[state=active]:bg-[#1a2d4a]" data-testid="tab-domain">
              <Globe className="w-4 h-4 mr-2" />
              Domain
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-[#1a2d4a]" data-testid="tab-settings">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-[#0f1f38] border-[#1a2d4a]">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[#C8A661]" />
                    Security Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">HMAC Authentication</span>
                    <Badge className="bg-green-500/20 text-green-400">Enabled</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Rate Limiting</span>
                    <Badge className="bg-green-500/20 text-green-400">{tenant.rateLimit}/min</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Domain Verification</span>
                    <Badge className={tenant.domainVerified ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"}>
                      {tenant.domainVerified ? "Verified" : "Pending"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#0f1f38] border-[#1a2d4a]">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-[#C8A661]" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start border-[#1a2d4a] text-gray-300 hover:bg-[#1a2d4a]"
                    onClick={() => setActiveTab("api-keys")}
                    data-testid="button-manage-api-keys"
                  >
                    <Key className="w-4 h-4 mr-2" />
                    Manage API Keys
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start border-[#1a2d4a] text-gray-300 hover:bg-[#1a2d4a]"
                    onClick={() => setActiveTab("branding")}
                    data-testid="button-customize-branding"
                  >
                    <Palette className="w-4 h-4 mr-2" />
                    Customize Branding
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start border-[#1a2d4a] text-gray-300 hover:bg-[#1a2d4a]"
                    data-testid="button-view-docs"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    API Documentation
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="api-keys">
            <Card className="bg-[#0f1f38] border-[#1a2d4a]">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Key className="w-5 h-5 text-[#C8A661]" />
                    API Keys
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Manage API keys for your clients
                  </CardDescription>
                </div>
                <Button 
                  className="bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]"
                  onClick={() => setShowKeyDialog(true)}
                  data-testid="button-create-api-key"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Create Key
                </Button>
              </CardHeader>
              <CardContent>
                {apiKeys.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <Key className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No API keys yet</p>
                    <p className="text-sm">Create your first key to start integrating</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[#1a2d4a]">
                        <TableHead className="text-gray-400">Name</TableHead>
                        <TableHead className="text-gray-400">Key Prefix</TableHead>
                        <TableHead className="text-gray-400">Client</TableHead>
                        <TableHead className="text-gray-400">Requests</TableHead>
                        <TableHead className="text-gray-400">Status</TableHead>
                        <TableHead className="text-gray-400">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {apiKeys.map((key) => (
                        <TableRow key={key.id} className="border-[#1a2d4a]" data-testid={`row-api-key-${key.id}`}>
                          <TableCell className="text-white font-medium">{key.name}</TableCell>
                          <TableCell>
                            <code className="text-xs bg-[#0A1628] px-2 py-1 rounded text-gray-300">
                              {key.keyPrefix}...
                            </code>
                          </TableCell>
                          <TableCell className="text-gray-400">{key.clientName || "-"}</TableCell>
                          <TableCell className="text-gray-400">
                            {key.totalRequests.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge className={key.status === 'active' ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}>
                              {key.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                              onClick={() => revokeApiKeyMutation.mutate(key.id)}
                              disabled={key.status !== 'active'}
                              data-testid={`button-revoke-key-${key.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Dialog open={showKeyDialog} onOpenChange={(open) => {
              setShowKeyDialog(open);
              if (!open) setNewApiKey(null);
            }}>
              <DialogContent className="bg-[#0f1f38] border-[#1a2d4a] text-white max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Key className="w-5 h-5 text-[#C8A661]" />
                    {newApiKey ? "API Key Created!" : "Create API Key"}
                  </DialogTitle>
                  {!newApiKey && (
                    <DialogDescription className="text-gray-400">
                      Create a new API key for your client
                    </DialogDescription>
                  )}
                </DialogHeader>
                
                {newApiKey ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                      <div className="flex items-center gap-2 text-amber-400 mb-2">
                        <AlertTriangle className="w-4 h-4" />
                        <span className="font-semibold">Save this key now!</span>
                      </div>
                      <p className="text-sm text-gray-400">This key will only be shown once and cannot be retrieved later.</p>
                    </div>
                    <div className="relative">
                      <Input
                        value={newApiKey}
                        readOnly
                        className="bg-[#0A1628] border-[#1a2d4a] text-white pr-10 font-mono text-sm"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2"
                        onClick={() => copyToClipboard(newApiKey)}
                        data-testid="button-copy-api-key"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    <DialogFooter>
                      <Button 
                        className="w-full bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]"
                        onClick={() => {
                          setShowKeyDialog(false);
                          setNewApiKey(null);
                          setApiKeyForm({ name: "", clientName: "", clientEmail: "" });
                        }}
                        data-testid="button-done"
                      >
                        Done
                      </Button>
                    </DialogFooter>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="keyName">Key Name *</Label>
                        <Input
                          id="keyName"
                          value={apiKeyForm.name}
                          onChange={(e) => setApiKeyForm(prev => ({ ...prev, name: e.target.value }))}
                          className="bg-[#0A1628] border-[#1a2d4a] text-white"
                          placeholder="Production API Key"
                          data-testid="input-key-name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="clientName">Client Name (optional)</Label>
                        <Input
                          id="clientName"
                          value={apiKeyForm.clientName}
                          onChange={(e) => setApiKeyForm(prev => ({ ...prev, clientName: e.target.value }))}
                          className="bg-[#0A1628] border-[#1a2d4a] text-white"
                          placeholder="Client Company"
                          data-testid="input-client-name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="clientEmail">Client Email (optional)</Label>
                        <Input
                          id="clientEmail"
                          type="email"
                          value={apiKeyForm.clientEmail}
                          onChange={(e) => setApiKeyForm(prev => ({ ...prev, clientEmail: e.target.value }))}
                          className="bg-[#0A1628] border-[#1a2d4a] text-white"
                          placeholder="client@company.com"
                          data-testid="input-client-email"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="ghost" onClick={() => setShowKeyDialog(false)}>
                        Cancel
                      </Button>
                      <Button
                        className="bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]"
                        onClick={() => createApiKeyMutation.mutate(apiKeyForm)}
                        disabled={createApiKeyMutation.isPending || !apiKeyForm.name}
                        data-testid="button-generate-key"
                      >
                        {createApiKeyMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : null}
                        Generate Key
                      </Button>
                    </DialogFooter>
                  </>
                )}
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="branding">
            <Card className="bg-[#0f1f38] border-[#1a2d4a]">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Palette className="w-5 h-5 text-[#C8A661]" />
                  Brand Customization
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Customize how your white-labeled platform appears to your clients
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="companyName" className="text-gray-300">Company Name</Label>
                    <Input
                      id="companyName"
                      defaultValue={branding?.companyName || tenant.businessName}
                      className="bg-[#0A1628] border-[#1a2d4a] text-white mt-1"
                      placeholder="Your Company"
                      data-testid="input-company-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tagline" className="text-gray-300">Tagline</Label>
                    <Input
                      id="tagline"
                      defaultValue={branding?.tagline || ""}
                      className="bg-[#0A1628] border-[#1a2d4a] text-white mt-1"
                      placeholder="Your tagline here"
                      data-testid="input-tagline"
                    />
                  </div>
                </div>

                <Separator className="bg-[#1a2d4a]" />

                <div>
                  <Label className="text-gray-300 mb-3 block">Brand Colors</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="primaryColor" className="text-xs text-gray-400">Primary</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <div 
                          className="w-8 h-8 rounded border border-[#1a2d4a]" 
                          style={{ backgroundColor: branding?.primaryColor || "#0A1628" }}
                        />
                        <Input
                          id="primaryColor"
                          type="text"
                          defaultValue={branding?.primaryColor || "#0A1628"}
                          className="bg-[#0A1628] border-[#1a2d4a] text-white text-sm"
                          data-testid="input-primary-color"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="secondaryColor" className="text-xs text-gray-400">Secondary</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <div 
                          className="w-8 h-8 rounded border border-[#1a2d4a]" 
                          style={{ backgroundColor: branding?.secondaryColor || "#C8A661" }}
                        />
                        <Input
                          id="secondaryColor"
                          type="text"
                          defaultValue={branding?.secondaryColor || "#C8A661"}
                          className="bg-[#0A1628] border-[#1a2d4a] text-white text-sm"
                          data-testid="input-secondary-color"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <Separator className="bg-[#1a2d4a]" />

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-gray-300">Show "Powered by WashBizHub"</Label>
                    <p className="text-xs text-gray-500 mt-1">Display attribution in the footer</p>
                  </div>
                  <Switch 
                    defaultChecked={branding?.showPoweredBy !== false}
                    data-testid="switch-powered-by"
                  />
                </div>

                <Button 
                  className="bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]"
                  data-testid="button-save-branding"
                >
                  Save Branding
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="domain">
            <Card className="bg-[#0f1f38] border-[#1a2d4a]">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-[#C8A661]" />
                  Custom Domain
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Configure your custom domain for white-label API access
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-[#0A1628] rounded-lg border border-[#1a2d4a]">
                  <div>
                    <Label className="text-gray-300">Current Domain</Label>
                    <p className="text-white font-mono mt-1">
                      {tenant.customDomain || "Not configured"}
                    </p>
                  </div>
                  <Badge className={tenant.domainVerified ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"}>
                    {tenant.domainVerified ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Verified
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                      </>
                    )}
                  </Badge>
                </div>

                {!tenant.domainVerified && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="newDomain" className="text-gray-300">Add Custom Domain</Label>
                      <Input
                        id="newDomain"
                        className="bg-[#0A1628] border-[#1a2d4a] text-white mt-1"
                        placeholder="api.yourdomain.com"
                        data-testid="input-custom-domain"
                      />
                    </div>
                    <Button 
                      className="bg-[#C8A661] hover:bg-[#b8964d] text-[#0A1628]"
                      data-testid="button-verify-domain"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Start Verification
                    </Button>
                  </div>
                )}

                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <h4 className="text-blue-400 font-semibold mb-2">DNS Configuration</h4>
                  <p className="text-sm text-gray-400 mb-3">
                    Add the following CNAME record to your DNS configuration:
                  </p>
                  <div className="bg-[#0A1628] p-3 rounded font-mono text-sm">
                    <div className="flex items-center justify-between text-gray-300">
                      <span>CNAME</span>
                      <span>api.washbizhub.com</span>
                      <Button variant="ghost" size="sm" onClick={() => copyToClipboard("api.washbizhub.com")}>
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card className="bg-[#0f1f38] border-[#1a2d4a]">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-[#C8A661]" />
                  Account Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-gray-300">Business Name</Label>
                    <Input
                      defaultValue={tenant.businessName}
                      className="bg-[#0A1628] border-[#1a2d4a] text-white mt-1"
                      data-testid="input-settings-business-name"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">Business Email</Label>
                    <Input
                      defaultValue={tenant.businessEmail}
                      className="bg-[#0A1628] border-[#1a2d4a] text-white mt-1"
                      data-testid="input-settings-business-email"
                    />
                  </div>
                </div>

                <Separator className="bg-[#1a2d4a]" />

                <div>
                  <h4 className="text-white font-semibold mb-3">Rate Limits</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-[#0A1628] rounded-lg border border-[#1a2d4a]">
                      <Label className="text-gray-400 text-xs">Per Minute</Label>
                      <p className="text-xl font-bold text-white">{tenant.rateLimit}</p>
                    </div>
                    <div className="p-4 bg-[#0A1628] rounded-lg border border-[#1a2d4a]">
                      <Label className="text-gray-400 text-xs">Daily</Label>
                      <p className="text-xl font-bold text-white">{tenant.dailyLimit.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-[#0A1628] rounded-lg border border-[#1a2d4a]">
                      <Label className="text-gray-400 text-xs">Monthly</Label>
                      <p className="text-xl font-bold text-white">{tenant.monthlyLimit.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                <Separator className="bg-[#1a2d4a]" />

                <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <div>
                    <h4 className="text-red-400 font-semibold">Danger Zone</h4>
                    <p className="text-sm text-gray-400">Permanently delete your white label account</p>
                  </div>
                  <Button variant="destructive" size="sm" data-testid="button-delete-account">
                    Delete Account
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
