import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";
import {
  HexGrid,
  GlowOrb,
  FuturisticCard,
  GoldBorderCard,
  TechLabel,
  PremiumBadge,
} from "@/components/premium-components";
import {
  ShoppingCart,
  Building2,
  DollarSign,
  Wrench,
  TrendingUp,
  MapPin,
  Calculator,
  Users,
  FileText,
  BarChart3,
  Store,
  Search,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Target,
  Zap,
  Send,
  Phone,
  Mail,
  Clock,
  Shield,
  Star,
  Briefcase,
  Scale,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type IntakeCategory =
  | "buying"
  | "selling"
  | "operating"
  | "investing"
  | "service"
  | "funding"
  | "analysis"
  | "other";

interface CategoryConfig {
  id: IntakeCategory;
  title: string;
  subtitle: string;
  icon: typeof ShoppingCart;
  color: string;
  questions: Question[];
  destinations: Destination[];
}

interface Question {
  id: string;
  label: string;
  type: "select" | "radio" | "text" | "textarea" | "number";
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}

interface Destination {
  condition: (answers: Record<string, string>) => boolean;
  path: string;
  label: string;
  description: string;
  icon: typeof MapPin;
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: "buying",
    title: "I Want to Buy a Laundromat",
    subtitle: "Find, analyze, and fund your acquisition",
    icon: ShoppingCart,
    color: "#22C55E",
    questions: [
      {
        id: "stage",
        label: "Where are you in your buying journey?",
        type: "radio",
        options: [
          { value: "researching", label: "Just researching the industry" },
          { value: "searching", label: "Actively searching for deals" },
          { value: "found-deal", label: "I found a deal to analyze" },
          { value: "under-contract", label: "Under contract / LOI signed" },
        ],
        required: true,
      },
      {
        id: "budget",
        label: "What's your target acquisition budget?",
        type: "select",
        options: [
          { value: "under-100k", label: "Under $100,000" },
          { value: "100k-250k", label: "$100,000 - $250,000" },
          { value: "250k-500k", label: "$250,000 - $500,000" },
          { value: "500k-1m", label: "$500,000 - $1,000,000" },
          { value: "over-1m", label: "Over $1,000,000" },
        ],
        required: true,
      },
      {
        id: "funding-need",
        label: "Do you need funding assistance?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, I need financing" },
          { value: "partial", label: "Partial - I have some capital" },
          { value: "no", label: "No, I'm paying cash" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.stage === "researching",
        path: "/academy",
        label: "Forensic Investor Academy",
        description: "Learn the fundamentals of laundromat investing",
        icon: FileText,
      },
      {
        condition: (a) => a.stage === "searching",
        path: "/marketplace",
        label: "Deal Marketplace",
        description: "Browse verified laundromat listings for sale",
        icon: Search,
      },
      {
        condition: (a) => a.stage === "found-deal",
        path: "/cleanbi-explorer",
        label: "CLEANBI Location Analysis",
        description: "Analyze any address with our 17-factor scoring system",
        icon: MapPin,
      },
      {
        condition: (a) => a.stage === "under-contract",
        path: "/vault/due-diligence",
        label: "Due Diligence Checklist",
        description: "Professional templates for deal verification",
        icon: CheckCircle2,
      },
      {
        condition: (a) => a["funding-need"] === "yes" || a["funding-need"] === "partial",
        path: "/funding-wizard",
        label: "Funding Wizard",
        description: "Match with lenders for your acquisition",
        icon: DollarSign,
      },
    ],
  },
  {
    id: "selling",
    title: "I Want to Sell My Laundromat",
    subtitle: "Get valued, listed, and connected with buyers",
    icon: Building2,
    color: "#3B82F6",
    questions: [
      {
        id: "timeline",
        label: "When are you looking to sell?",
        type: "radio",
        options: [
          { value: "asap", label: "As soon as possible" },
          { value: "3-6mo", label: "Within 3-6 months" },
          { value: "6-12mo", label: "Within 6-12 months" },
          { value: "exploring", label: "Just exploring options" },
        ],
        required: true,
      },
      {
        id: "valuation",
        label: "Have you gotten a professional valuation?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, I have a valuation" },
          { value: "no", label: "No, I need one" },
          { value: "unsure", label: "Not sure what it's worth" },
        ],
        required: true,
      },
      {
        id: "broker",
        label: "Are you working with a broker?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, already have a broker" },
          { value: "looking", label: "Looking for a broker" },
          { value: "self", label: "Planning to sell myself" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.valuation === "no" || a.valuation === "unsure",
        path: "/valuation-calculator",
        label: "Valuation Calculator",
        description: "Get an instant estimate of your business value",
        icon: Calculator,
      },
      {
        condition: (a) => a.broker === "looking",
        path: "/directory",
        label: "Broker Directory",
        description: "Find verified laundromat brokers in your area",
        icon: Users,
      },
      {
        condition: (a) => a.broker === "self",
        path: "/list-your-laundromat",
        label: "List Your Business",
        description: "Create a professional listing on our marketplace",
        icon: Target,
      },
      {
        condition: () => true,
        path: "/seller-dashboard",
        label: "Seller Dashboard",
        description: "Manage your selling process",
        icon: BarChart3,
      },
    ],
  },
  {
    id: "operating",
    title: "I Own & Operate a Laundromat",
    subtitle: "Optimize operations and boost revenue",
    icon: Store,
    color: "#C8A661",
    questions: [
      {
        id: "locations",
        label: "How many locations do you operate?",
        type: "select",
        options: [
          { value: "1", label: "1 location" },
          { value: "2-3", label: "2-3 locations" },
          { value: "4-10", label: "4-10 locations" },
          { value: "10+", label: "10+ locations" },
        ],
        required: true,
      },
      {
        id: "challenge",
        label: "What's your biggest challenge right now?",
        type: "radio",
        options: [
          { value: "revenue", label: "Increasing revenue" },
          { value: "equipment", label: "Equipment maintenance/repairs" },
          { value: "marketing", label: "Marketing & customer acquisition" },
          { value: "pricing", label: "Pricing optimization" },
          { value: "staffing", label: "Staffing & operations" },
        ],
        required: true,
      },
      {
        id: "wdf",
        label: "Do you offer Wash-Dry-Fold services?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, we offer WDF" },
          { value: "considering", label: "Considering adding it" },
          { value: "no", label: "No, self-service only" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.challenge === "equipment",
        path: "/service-guy-ai",
        label: "Service Guy AI",
        description: "AI-powered equipment diagnostics and repair guidance",
        icon: Wrench,
      },
      {
        condition: (a) => a.challenge === "revenue" || a.challenge === "pricing",
        path: "/calculators",
        label: "Calculator Suite",
        description: "ROI, pricing, and profitability calculators",
        icon: Calculator,
      },
      {
        condition: (a) => a.challenge === "marketing",
        path: "/marketing-loyalty",
        label: "Marketing & Loyalty",
        description: "Customer retention and marketing tools",
        icon: Target,
      },
      {
        condition: (a) => a.wdf === "yes" || a.wdf === "considering",
        path: "/pos-suite",
        label: "POS Suite",
        description: "Point of sale with WDF pricing calculator",
        icon: DollarSign,
      },
      {
        condition: (a) => a.locations !== "1",
        path: "/laundromat-command-center",
        label: "Command Center",
        description: "Unified dashboard for multi-location operations",
        icon: BarChart3,
      },
      {
        condition: () => true,
        path: "/operator-dashboard",
        label: "Operator Dashboard",
        description: "Your operational command center",
        icon: Store,
      },
    ],
  },
  {
    id: "investing",
    title: "I'm an Investor / Analyst",
    subtitle: "Evaluate deals and portfolio opportunities",
    icon: TrendingUp,
    color: "#F59E0B",
    questions: [
      {
        id: "type",
        label: "What type of investor are you?",
        type: "radio",
        options: [
          { value: "individual", label: "Individual investor" },
          { value: "fund", label: "Private equity / Fund" },
          { value: "family-office", label: "Family office" },
          { value: "analyst", label: "Business analyst / Broker" },
        ],
        required: true,
      },
      {
        id: "deal-flow",
        label: "What are you looking for?",
        type: "radio",
        options: [
          { value: "deals", label: "Access to deal flow" },
          { value: "analysis", label: "Analysis tools for due diligence" },
          { value: "data", label: "Market data and benchmarks" },
          { value: "all", label: "All of the above" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a["deal-flow"] === "deals" || a["deal-flow"] === "all",
        path: "/marketplace",
        label: "Deal Marketplace",
        description: "Browse verified laundromat listings",
        icon: Search,
      },
      {
        condition: (a) => a["deal-flow"] === "analysis" || a["deal-flow"] === "all",
        path: "/cleanbi-explorer",
        label: "CLEANBI Explorer",
        description: "17-factor location intelligence scoring",
        icon: MapPin,
      },
      {
        condition: (a) => a["deal-flow"] === "data" || a["deal-flow"] === "all",
        path: "/industry-benchmarks",
        label: "Industry Benchmarks",
        description: "Real-time market data and trends",
        icon: BarChart3,
      },
      {
        condition: (a) => a.type === "fund" || a.type === "family-office",
        path: "/enterprise-pricing",
        label: "Enterprise Solutions",
        description: "API access and white-label reports",
        icon: Building2,
      },
    ],
  },
  {
    id: "service",
    title: "I'm a Service Technician",
    subtitle: "Equipment diagnostics and repair resources",
    icon: Wrench,
    color: "#EF4444",
    questions: [
      {
        id: "role",
        label: "What's your role?",
        type: "radio",
        options: [
          { value: "independent", label: "Independent technician" },
          { value: "distributor", label: "Distributor technician" },
          { value: "owner-operator", label: "Owner who does own repairs" },
        ],
        required: true,
      },
      {
        id: "brands",
        label: "Which brands do you primarily service?",
        type: "select",
        options: [
          { value: "speed-queen", label: "Speed Queen" },
          { value: "dexter", label: "Dexter" },
          { value: "huebsch", label: "Huebsch" },
          { value: "continental", label: "Continental" },
          { value: "multiple", label: "Multiple brands" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: () => true,
        path: "/service-guy-ai",
        label: "Service Guy AI",
        description: "AI-powered diagnostics with voice & photo input",
        icon: Wrench,
      },
      {
        condition: () => true,
        path: "/error-codes",
        label: "Error Code Database",
        description: "Searchable database of error codes by brand",
        icon: FileText,
      },
      {
        condition: (a) => a.role === "distributor",
        path: "/distributor-command-center",
        label: "Distributor Command Center",
        description: "Fleet management and technician dispatch",
        icon: Building2,
      },
    ],
  },
  {
    id: "funding",
    title: "I Need Funding",
    subtitle: "SBA loans, equipment financing, working capital",
    icon: DollarSign,
    color: "#10B981",
    questions: [
      {
        id: "purpose",
        label: "What do you need funding for?",
        type: "radio",
        options: [
          { value: "acquisition", label: "Buying a laundromat" },
          { value: "equipment", label: "New equipment purchase" },
          { value: "renovation", label: "Renovation / Retool" },
          { value: "working-capital", label: "Working capital" },
          { value: "expansion", label: "Opening new location" },
        ],
        required: true,
      },
      {
        id: "amount",
        label: "Approximate amount needed?",
        type: "select",
        options: [
          { value: "under-50k", label: "Under $50,000" },
          { value: "50k-100k", label: "$50,000 - $100,000" },
          { value: "100k-250k", label: "$100,000 - $250,000" },
          { value: "250k-500k", label: "$250,000 - $500,000" },
          { value: "over-500k", label: "Over $500,000" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: () => true,
        path: "/funding-wizard",
        label: "Funding Wizard",
        description: "Get matched with the right lenders",
        icon: DollarSign,
      },
      {
        condition: (a) => a.purpose === "acquisition",
        path: "/sba-readiness",
        label: "SBA Readiness Checker",
        description: "See if you qualify for SBA financing",
        icon: CheckCircle2,
      },
      {
        condition: (a) => a.purpose === "equipment",
        path: "/equipment-funding",
        label: "Equipment Financing",
        description: "Specialized equipment lenders",
        icon: Wrench,
      },
    ],
  },
  {
    id: "analysis",
    title: "I Need a Location Analysis",
    subtitle: "Demographics, competition, foot traffic, scoring",
    icon: MapPin,
    color: "#8B5CF6",
    questions: [
      {
        id: "reason",
        label: "Why do you need the analysis?",
        type: "radio",
        options: [
          { value: "buying", label: "Evaluating a purchase" },
          { value: "new-build", label: "Planning a new build" },
          { value: "relocation", label: "Considering relocation" },
          { value: "competition", label: "Understanding my competition" },
          { value: "valuation", label: "For a business valuation" },
        ],
        required: true,
      },
      {
        id: "address",
        label: "Do you have a specific address?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, I have an address" },
          { value: "area", label: "I have a general area in mind" },
          { value: "no", label: "No, I need help finding one" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.address === "yes",
        path: "/cleanbi-explorer",
        label: "CLEANBI Explorer",
        description: "Enter your address for instant analysis",
        icon: MapPin,
      },
      {
        condition: (a) => a.address === "area",
        path: "/smart-location-scout",
        label: "Smart Location Scout",
        description: "AI-powered site selection assistance",
        icon: Search,
      },
      {
        condition: (a) => a.reason === "competition",
        path: "/competitor-dashboard",
        label: "Competitor Intelligence",
        description: "Map and analyze nearby competition",
        icon: Target,
      },
      {
        condition: (a) => a.reason === "valuation",
        path: "/valuation-calculator",
        label: "Valuation Calculator",
        description: "Estimate business value with location data",
        icon: Calculator,
      },
    ],
  },
  {
    id: "other",
    title: "Something Else",
    subtitle: "Tell us what you need help with",
    icon: HelpCircle,
    color: "#6B7280",
    questions: [
      {
        id: "description",
        label: "Describe what you're looking for",
        type: "textarea",
        placeholder: "Tell us about your situation and how we can help...",
        required: true,
      },
      {
        id: "urgency",
        label: "How urgent is your need?",
        type: "radio",
        options: [
          { value: "asap", label: "As soon as possible" },
          { value: "this-week", label: "This week" },
          { value: "this-month", label: "This month" },
          { value: "exploring", label: "Just exploring" },
        ],
        required: true,
      },
    ],
    destinations: [],
  },
];

export default function IntakeQualifier() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<IntakeCategory | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [contactInfo, setContactInfo] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [showResults, setShowResults] = useState(false);

  const currentCategory = CATEGORIES.find((c) => c.id === selectedCategory);
  const totalSteps = selectedCategory === "other" ? 3 : 2;
  const progress = (step / totalSteps) * 100;

  const submitMutation = useMutation({
    mutationFn: async (data: {
      category: string;
      answers: Record<string, string>;
      contact: { name: string; email: string; phone: string };
    }) => {
      return apiRequest("POST", "/api/intake-qualifier/submit", data);
    },
    onSuccess: () => {
      toast({
        title: "Request Submitted",
        description: "We'll be in touch within 24 hours.",
      });
    },
    onError: () => {
      toast({
        title: "Submission Failed",
        description: "Please try again or contact us directly.",
        variant: "destructive",
      });
    },
  });

  const handleCategorySelect = (categoryId: IntakeCategory) => {
    setSelectedCategory(categoryId);
    setAnswers({});
    setStep(2);
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleNext = () => {
    if (selectedCategory === "other" && step === 2) {
      setStep(3);
    } else {
      setShowResults(true);
    }
  };

  const handleBack = () => {
    if (step === 1) return;
    if (showResults) {
      setShowResults(false);
    } else {
      setStep(step - 1);
      if (step === 2) {
        setSelectedCategory(null);
        setAnswers({});
      }
    }
  };

  const handleSubmitOther = async () => {
    await submitMutation.mutateAsync({
      category: "other",
      answers,
      contact: contactInfo,
    });
    setShowResults(true);
  };

  const getMatchedDestinations = () => {
    if (!currentCategory) return [];
    return currentCategory.destinations.filter((d) => d.condition(answers));
  };

  const isStepValid = () => {
    if (step === 1) return true;
    if (step === 2 && currentCategory) {
      const requiredQuestions = currentCategory.questions.filter((q) => q.required);
      return requiredQuestions.every((q) => answers[q.id]);
    }
    if (step === 3) {
      return contactInfo.name && contactInfo.email;
    }
    return true;
  };

  const renderCategorySelection = () => (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
      {CATEGORIES.map((category) => {
        const Icon = category.icon;
        return (
          <motion.div
            key={category.id}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              className={cn(
                "h-full cursor-pointer transition-all duration-300 bg-white/[0.03] border-white/10 hover:border-white/30",
                "backdrop-blur-xl"
              )}
              style={{
                borderColor: `${category.color}30`,
              }}
              onClick={() => handleCategorySelect(category.id)}
              data-testid={`card-category-${category.id}`}
            >
              <CardContent className="p-5">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                  style={{ backgroundColor: `${category.color}20` }}
                >
                  <Icon className="w-6 h-6" style={{ color: category.color }} />
                </div>
                <h3 className="font-bold text-white mb-1">{category.title}</h3>
                <p className="text-sm text-gray-400">{category.subtitle}</p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );

  const renderQuestions = () => {
    if (!currentCategory) return null;

    return (
      <div className="space-y-6">
        {currentCategory.questions.map((question) => (
          <div key={question.id} className="space-y-3">
            <Label className="text-white text-base">{question.label}</Label>

            {question.type === "radio" && question.options && (
              <RadioGroup
                value={answers[question.id] || ""}
                onValueChange={(value) => handleAnswerChange(question.id, value)}
                className="space-y-2"
              >
                {question.options.map((option) => (
                  <div
                    key={option.value}
                    className={cn(
                      "flex items-center space-x-3 p-4 rounded-lg border transition-all cursor-pointer",
                      answers[question.id] === option.value
                        ? "border-[#C8A661] bg-[#C8A661]/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20"
                    )}
                    onClick={() => handleAnswerChange(question.id, option.value)}
                  >
                    <RadioGroupItem
                      value={option.value}
                      id={`${question.id}-${option.value}`}
                      className="border-white/30 text-[#C8A661]"
                      data-testid={`radio-${question.id}-${option.value}`}
                    />
                    <Label
                      htmlFor={`${question.id}-${option.value}`}
                      className="text-white cursor-pointer flex-1"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}

            {question.type === "select" && question.options && (
              <Select
                value={answers[question.id] || ""}
                onValueChange={(value) => handleAnswerChange(question.id, value)}
              >
                <SelectTrigger
                  className="bg-white/[0.05] border-white/10 text-white"
                  data-testid={`select-${question.id}`}
                >
                  <SelectValue placeholder="Select an option" />
                </SelectTrigger>
                <SelectContent>
                  {question.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {question.type === "textarea" && (
              <Textarea
                value={answers[question.id] || ""}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                className="bg-white/[0.05] border-white/10 text-white min-h-[120px]"
                data-testid={`textarea-${question.id}`}
              />
            )}

            {question.type === "text" && (
              <Input
                value={answers[question.id] || ""}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                className="bg-white/[0.05] border-white/10 text-white"
                data-testid={`input-${question.id}`}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderContactForm = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h3 className="text-xl font-bold text-white mb-2">Let's Connect You</h3>
        <p className="text-gray-400">
          We'll have a specialist reach out within 24 hours
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label className="text-white">Your Name *</Label>
          <Input
            value={contactInfo.name}
            onChange={(e) =>
              setContactInfo((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="John Smith"
            className="bg-white/[0.05] border-white/10 text-white mt-2"
            data-testid="input-contact-name"
          />
        </div>

        <div>
          <Label className="text-white">Email Address *</Label>
          <Input
            type="email"
            value={contactInfo.email}
            onChange={(e) =>
              setContactInfo((prev) => ({ ...prev, email: e.target.value }))
            }
            placeholder="john@example.com"
            className="bg-white/[0.05] border-white/10 text-white mt-2"
            data-testid="input-contact-email"
          />
        </div>

        <div>
          <Label className="text-white">Phone (Optional)</Label>
          <Input
            type="tel"
            value={contactInfo.phone}
            onChange={(e) =>
              setContactInfo((prev) => ({ ...prev, phone: e.target.value }))
            }
            placeholder="(555) 123-4567"
            className="bg-white/[0.05] border-white/10 text-white mt-2"
            data-testid="input-contact-phone"
          />
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-lg bg-[#C8A661]/10 border border-[#C8A661]/20">
        <Shield className="w-5 h-5 text-[#C8A661] flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-white">Your information is secure</p>
          <p className="text-gray-400">
            We never share your details without permission.
          </p>
        </div>
      </div>
    </div>
  );

  const renderResults = () => {
    const destinations = getMatchedDestinations();

    if (selectedCategory === "other") {
      return (
        <div className="text-center py-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Request Submitted!</h2>
          <p className="text-gray-400 max-w-md mx-auto mb-6">
            A member of our team will review your request and reach out within 24 hours.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button
              variant="outline"
              className="border-white/20 text-white"
              onClick={() => setLocation("/")}
            >
              Back to Home
            </Button>
            <Button
              className="bg-[#C8A661] text-[#0A1628]"
              onClick={() => setLocation("/network")}
            >
              <Users className="w-4 h-4 mr-2" />
              Join the Community
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#C8A661]/20 border border-[#C8A661]/30 mb-4">
            <Sparkles className="w-6 h-6 text-[#C8A661]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Here's What We Recommend
          </h2>
          <p className="text-gray-400">
            Based on your answers, these tools will help you most
          </p>
        </div>

        <div className="space-y-4">
          {destinations.slice(0, 3).map((dest, idx) => {
            const Icon = dest.icon;
            return idx === 0 ? (
              <GoldBorderCard key={dest.path} variant="thick" animated>
                <div className="p-6 bg-gradient-to-br from-[#0A1628] to-[#1a2a4a] rounded-xl">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <PremiumBadge variant="elite" size="sm">
                          <Star className="w-3 h-3 mr-1 fill-current" />
                          Best Match
                        </PremiumBadge>
                      </div>
                      <h3 className="text-xl font-bold text-white mb-1">
                        {dest.label}
                      </h3>
                      <p className="text-gray-400">{dest.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: currentCategory?.color + "20" }}
                      >
                        <Icon
                          className="w-6 h-6"
                          style={{ color: currentCategory?.color }}
                        />
                      </div>
                      <Button
                        className="bg-[#C8A661] text-[#0A1628]"
                        onClick={() => setLocation(dest.path)}
                        data-testid={`button-go-${dest.path.replace(/\//g, "-")}`}
                      >
                        Go Now
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                </div>
              </GoldBorderCard>
            ) : (
              <FuturisticCard key={dest.path} glowColor="cyan">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-white mb-1">
                        {dest.label}
                      </h3>
                      <p className="text-gray-400 text-sm">{dest.description}</p>
                    </div>
                    <Button
                      variant="outline"
                      className="border-cyan-500/30 text-cyan-400"
                      onClick={() => setLocation(dest.path)}
                      data-testid={`button-go-${dest.path.replace(/\//g, "-")}`}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </FuturisticCard>
            );
          })}
        </div>

        <div className="pt-6 border-t border-white/10">
          <p className="text-center text-gray-400 mb-4">
            Need personalized guidance? Our team is here to help.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button
              variant="outline"
              className="border-white/20 text-white"
              onClick={() => {
                setStep(1);
                setSelectedCategory(null);
                setAnswers({});
                setShowResults(false);
              }}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Start Over
            </Button>
            <Button
              className="bg-white/10 text-white hover:bg-white/20"
              onClick={() => setLocation("/consultation")}
            >
              <Phone className="w-4 h-4 mr-2" />
              Book a Consultation
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <SEO
        title="How Can We Help? | WashBizHub Intake Qualifier"
        description="Tell us what you're looking for and we'll connect you with the right tools, resources, and experts for your laundromat journey."
        canonicalUrl="/get-started"
      />

      <div className="min-h-screen bg-gradient-to-br from-[#050a14] via-[#0a1628] to-[#0f172a] py-12 relative overflow-hidden">
        <HexGrid opacity={0.02} />
        <div className="absolute top-20 right-10 opacity-10 pointer-events-none">
          <GlowOrb size="lg" color="gold" />
        </div>
        <div className="absolute bottom-20 left-10 opacity-10 pointer-events-none">
          <GlowOrb size="md" color="cyan" />
        </div>

        <div className="max-w-4xl mx-auto px-4 relative z-10">
          {!showResults && (
            <div className="mb-8">
              <Progress value={progress} className="h-1 bg-white/10" />
              <div className="flex justify-between mt-2 text-sm text-gray-500">
                <span>Step {step} of {totalSteps}</span>
                {step > 1 && (
                  <button
                    onClick={handleBack}
                    className="text-[#C8A661] hover:underline flex items-center gap-1"
                    data-testid="button-back"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    Back
                  </button>
                )}
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && !showResults && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="text-center mb-10">
                  <Badge
                    variant="outline"
                    className="mb-4 border-[#C8A661]/50 text-[#C8A661]"
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    Intelligent Routing
                  </Badge>
                  <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
                    How Can We Help You Today?
                  </h1>
                  <p className="text-gray-400 max-w-lg mx-auto">
                    Select what best describes your situation and we'll connect you
                    with the right tools and resources.
                  </p>
                </div>

                {renderCategorySelection()}
              </motion.div>
            )}

            {step === 2 && !showResults && currentCategory && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: currentCategory.color + "20" }}
                    >
                      <currentCategory.icon
                        className="w-5 h-5"
                        style={{ color: currentCategory.color }}
                      />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">
                        {currentCategory.title}
                      </h2>
                      <p className="text-sm text-gray-400">
                        {currentCategory.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                <Card className="bg-white/[0.03] border-white/10 backdrop-blur-xl">
                  <CardContent className="p-6">
                    {renderQuestions()}

                    <div className="mt-8 flex justify-end">
                      <Button
                        onClick={handleNext}
                        disabled={!isStepValid()}
                        className="bg-[#C8A661] text-[#0A1628] disabled:opacity-50"
                        data-testid="button-continue"
                      >
                        {selectedCategory === "other" ? "Continue" : "See Recommendations"}
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {step === 3 && !showResults && selectedCategory === "other" && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className="bg-white/[0.03] border-white/10 backdrop-blur-xl">
                  <CardContent className="p-6">
                    {renderContactForm()}

                    <div className="mt-8 flex justify-end">
                      <Button
                        onClick={handleSubmitOther}
                        disabled={!isStepValid() || submitMutation.isPending}
                        className="bg-[#C8A661] text-[#0A1628] disabled:opacity-50"
                        data-testid="button-submit"
                      >
                        {submitMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Submit Request
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {showResults && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className="bg-white/[0.03] border-white/10 backdrop-blur-xl">
                  <CardContent className="p-6">{renderResults()}</CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-12 text-center">
            <p className="text-gray-500 text-sm mb-2">
              Built for the 74K-member Laundromat Owners Facebook community
            </p>
            <div className="flex justify-center gap-6 text-gray-500 text-sm">
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                24hr response time
              </span>
              <span className="flex items-center gap-1">
                <Shield className="w-4 h-4" />
                Secure & private
              </span>
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4" />
                Expert guidance
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
