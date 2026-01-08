import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Users, CheckCircle, Award, TrendingUp, Phone, Mail, 
  Building2, MapPin, Shield, Star, ArrowRight, Check
} from "lucide-react";

const CONSULT_EMAIL = "consult@washbizhub.com";

const REGIONS = [
  "Southern California",
  "Northern California",
  "Orange County",
  "Los Angeles",
  "Texas",
  "Florida",
  "New York",
  "Arizona",
  "Nevada",
  "Washington",
  "Oregon",
  "Colorado",
  "Nationwide"
];

const SPECIALIZATIONS = [
  "Laundromat Sales",
  "Store Design",
  "Due Diligence",
  "Equipment Distribution",
  "Business Valuation",
  "Acquisitions",
  "Lease Negotiation",
  "SBA Financing",
  "Investment Analysis"
];

const signupSchema = z.object({
  companyName: z.string().min(2, "Company name is required"),
  contactName: z.string().min(2, "Contact name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(10, "Valid phone number required"),
  licenseNumber: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  bio: z.string().min(50, "Please provide at least 50 characters about your experience"),
  yearsExperience: z.string().min(1, "Years of experience required"),
  regions: z.array(z.string()).min(1, "Select at least one region"),
  specializations: z.array(z.string()).min(1, "Select at least one specialization"),
  totalTransactions: z.string().optional(),
  agreeToTerms: z.boolean().refine(val => val === true, "You must agree to the terms")
});

type SignupFormData = z.infer<typeof signupSchema>;

const benefits = [
  {
    icon: TrendingUp,
    title: "Qualified Leads",
    description: "Get connected with serious laundromat buyers actively searching for opportunities"
  },
  {
    icon: Star,
    title: "Premium Exposure",
    description: "Featured placement in our broker directory seen by thousands monthly"
  },
  {
    icon: Shield,
    title: "Verified Badge",
    description: "Stand out with our verified broker badge after credential review"
  },
  {
    icon: Building2,
    title: "Listing Integration",
    description: "Showcase your active listings directly on your broker profile"
  }
];

export default function BrokerSignup() {
  const { toast } = useToast();
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedSpecs, setSelectedSpecs] = useState<string[]>([]);

  const form = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      licenseNumber: "",
      website: "",
      bio: "",
      yearsExperience: "",
      regions: [],
      specializations: [],
      totalTransactions: "",
      agreeToTerms: false
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: SignupFormData) => {
      const response = await apiRequest("POST", "/api/broker-applications", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted",
        description: "Thank you! We'll review your application and contact you within 2 business days."
      });
      form.reset();
      setSelectedRegions([]);
      setSelectedSpecs([]);
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Error", 
        description: error.message || "Please try again or contact support.",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: SignupFormData) => {
    submitMutation.mutate(data);
  };

  const toggleRegion = (region: string) => {
    const newRegions = selectedRegions.includes(region)
      ? selectedRegions.filter(r => r !== region)
      : [...selectedRegions, region];
    setSelectedRegions(newRegions);
    form.setValue("regions", newRegions);
  };

  const toggleSpec = (spec: string) => {
    const newSpecs = selectedSpecs.includes(spec)
      ? selectedSpecs.filter(s => s !== spec)
      : [...selectedSpecs, spec];
    setSelectedSpecs(newSpecs);
    form.setValue("specializations", newSpecs);
  };

  return (
    <>
      <SEO 
        title="List Yourself as a Broker | Join WashBizHub Broker Directory"
        description="Join WashBizHub's verified broker directory. Get premium exposure, qualified leads, and connect with laundromat buyers. Free to apply."
        canonicalUrl="/broker-signup"
      />

      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-br from-[#0A1628] to-[#1e3a5f] text-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-3xl mx-auto">
              <Badge className="bg-[#C8A661] text-[#0A1628] mb-4">
                <Users className="w-3 h-3 mr-1" />
                Broker Directory
              </Badge>
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                List Yourself as a Broker
              </h1>
              <p className="text-lg text-white/80 mb-6">
                Join our verified broker network and connect with thousands of serious laundromat buyers. 
                Get premium placement and exclusive lead generation.
              </p>
              <div className="flex items-center justify-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Check className="w-4 h-4 text-[#C8A661]" />
                  Free to Apply
                </div>
                <div className="flex items-center gap-1">
                  <Check className="w-4 h-4 text-[#C8A661]" />
                  Verified Credentials
                </div>
                <div className="flex items-center gap-1">
                  <Check className="w-4 h-4 text-[#C8A661]" />
                  Premium Exposure
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Broker Application</CardTitle>
                  <CardDescription>
                    Complete this form to apply for listing in our broker directory. 
                    We review all applications within 2 business days.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="companyName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Brokerage / Company Name</FormLabel>
                              <FormControl>
                                <Input placeholder="ABC Business Brokers" {...field} data-testid="input-company-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="contactName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Your Name</FormLabel>
                              <FormControl>
                                <Input placeholder="John Smith" {...field} data-testid="input-contact-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email Address</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="broker@example.com" {...field} data-testid="input-email" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="phone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone Number</FormLabel>
                              <FormControl>
                                <Input placeholder="(555) 123-4567" {...field} data-testid="input-phone" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="licenseNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>License Number (Optional)</FormLabel>
                              <FormControl>
                                <Input placeholder="DRE 12345" {...field} data-testid="input-license" />
                              </FormControl>
                              <FormDescription>
                                Real estate or business broker license
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="website"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Website (Optional)</FormLabel>
                              <FormControl>
                                <Input placeholder="https://yourwebsite.com" {...field} data-testid="input-website" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="yearsExperience"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Years of Experience</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-years-experience">
                                    <SelectValue placeholder="Select experience" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="1-3">1-3 years</SelectItem>
                                  <SelectItem value="4-7">4-7 years</SelectItem>
                                  <SelectItem value="8-15">8-15 years</SelectItem>
                                  <SelectItem value="15-25">15-25 years</SelectItem>
                                  <SelectItem value="25+">25+ years</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="totalTransactions"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Laundromat Transactions (Optional)</FormLabel>
                              <FormControl>
                                <Input type="number" placeholder="25" {...field} data-testid="input-transactions" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="bio"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Professional Bio</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Tell us about your experience in laundromat brokerage, your approach to client service, and any notable transactions..."
                                className="min-h-[120px]"
                                {...field} 
                                data-testid="textarea-bio"
                              />
                            </FormControl>
                            <FormDescription>
                              Minimum 50 characters. This will appear on your public profile.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="regions"
                        render={() => (
                          <FormItem>
                            <FormLabel>Service Regions</FormLabel>
                            <FormDescription>
                              Select all regions where you actively work with clients
                            </FormDescription>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {REGIONS.map(region => (
                                <Badge
                                  key={region}
                                  variant={selectedRegions.includes(region) ? "default" : "outline"}
                                  className={`cursor-pointer transition-colors ${
                                    selectedRegions.includes(region) 
                                      ? "bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/80" 
                                      : "hover:bg-muted"
                                  }`}
                                  onClick={() => toggleRegion(region)}
                                  data-testid={`badge-region-${region.toLowerCase().replace(/\s+/g, '-')}`}
                                >
                                  {selectedRegions.includes(region) && <Check className="w-3 h-3 mr-1" />}
                                  {region}
                                </Badge>
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="specializations"
                        render={() => (
                          <FormItem>
                            <FormLabel>Specializations</FormLabel>
                            <FormDescription>
                              Select your areas of expertise
                            </FormDescription>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {SPECIALIZATIONS.map(spec => (
                                <Badge
                                  key={spec}
                                  variant={selectedSpecs.includes(spec) ? "default" : "outline"}
                                  className={`cursor-pointer transition-colors ${
                                    selectedSpecs.includes(spec) 
                                      ? "bg-accent text-accent-foreground hover:bg-accent/80" 
                                      : "hover:bg-muted"
                                  }`}
                                  onClick={() => toggleSpec(spec)}
                                  data-testid={`badge-spec-${spec.toLowerCase().replace(/\s+/g, '-')}`}
                                >
                                  {selectedSpecs.includes(spec) && <Check className="w-3 h-3 mr-1" />}
                                  {spec}
                                </Badge>
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="agreeToTerms"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="checkbox-agree-terms"
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>
                                I agree to the WashBizHub Broker Directory Terms
                              </FormLabel>
                              <FormDescription>
                                By submitting, you agree to our directory guidelines and consent to verification of your credentials.
                              </FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />

                      <Button 
                        type="submit" 
                        size="lg" 
                        className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                        disabled={submitMutation.isPending}
                        data-testid="button-submit-application"
                      >
                        {submitMutation.isPending ? "Submitting..." : "Submit Application"}
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-gradient-to-br from-[#C8A661]/10 to-transparent border-[#C8A661]/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#C8A661]" />
                    Why Join Our Directory?
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {benefits.map((benefit, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                        <benefit.icon className="w-5 h-5 text-[#C8A661]" />
                      </div>
                      <div>
                        <h4 className="font-medium text-sm">{benefit.title}</h4>
                        <p className="text-xs text-muted-foreground">{benefit.description}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Questions?</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Need help with your application or have questions about the directory?
                  </p>
                  <div className="space-y-2">
                    <a 
                      href={`mailto:${CONSULT_EMAIL}`}
                      className="flex items-center gap-2 text-sm text-accent hover:underline"
                    >
                      <Mail className="w-4 h-4" />
                      {CONSULT_EMAIL}
                    </a>
                  </div>
                </CardContent>
              </Card>

              <Link href="/brokers">
                <Button variant="outline" className="w-full" data-testid="button-view-directory">
                  <Users className="w-4 h-4 mr-2" />
                  View Broker Directory
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
