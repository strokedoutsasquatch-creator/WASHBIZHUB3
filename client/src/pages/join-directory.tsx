import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
  FormDescription 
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
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Users, Briefcase, MapPin, Mail, Phone, Globe, 
  Linkedin, Award, Clock, CheckCircle, ArrowRight,
  Plus, X
} from "lucide-react";

const US_STATES = [
  { value: "AL", label: "Alabama" }, { value: "AK", label: "Alaska" }, { value: "AZ", label: "Arizona" },
  { value: "AR", label: "Arkansas" }, { value: "CA", label: "California" }, { value: "CO", label: "Colorado" },
  { value: "CT", label: "Connecticut" }, { value: "DE", label: "Delaware" }, { value: "FL", label: "Florida" },
  { value: "GA", label: "Georgia" }, { value: "HI", label: "Hawaii" }, { value: "ID", label: "Idaho" },
  { value: "IL", label: "Illinois" }, { value: "IN", label: "Indiana" }, { value: "IA", label: "Iowa" },
  { value: "KS", label: "Kansas" }, { value: "KY", label: "Kentucky" }, { value: "LA", label: "Louisiana" },
  { value: "ME", label: "Maine" }, { value: "MD", label: "Maryland" }, { value: "MA", label: "Massachusetts" },
  { value: "MI", label: "Michigan" }, { value: "MN", label: "Minnesota" }, { value: "MS", label: "Mississippi" },
  { value: "MO", label: "Missouri" }, { value: "MT", label: "Montana" }, { value: "NE", label: "Nebraska" },
  { value: "NV", label: "Nevada" }, { value: "NH", label: "New Hampshire" }, { value: "NJ", label: "New Jersey" },
  { value: "NM", label: "New Mexico" }, { value: "NY", label: "New York" }, { value: "NC", label: "North Carolina" },
  { value: "ND", label: "North Dakota" }, { value: "OH", label: "Ohio" }, { value: "OK", label: "Oklahoma" },
  { value: "OR", label: "Oregon" }, { value: "PA", label: "Pennsylvania" }, { value: "RI", label: "Rhode Island" },
  { value: "SC", label: "South Carolina" }, { value: "SD", label: "South Dakota" }, { value: "TN", label: "Tennessee" },
  { value: "TX", label: "Texas" }, { value: "UT", label: "Utah" }, { value: "VT", label: "Vermont" },
  { value: "VA", label: "Virginia" }, { value: "WA", label: "Washington" }, { value: "WV", label: "West Virginia" },
  { value: "WI", label: "Wisconsin" }, { value: "WY", label: "Wyoming" }
];

const PROFESSIONAL_CATEGORIES = [
  { value: "broker", label: "Business Broker", description: "Help buyers and sellers with laundromat transactions" },
  { value: "service_tech", label: "Service Technician", description: "Repair and maintain laundromat equipment" },
  { value: "consultant", label: "Consultant", description: "Provide expert advice on operations and growth" },
  { value: "distributor", label: "Equipment Distributor", description: "Sell and distribute commercial laundry equipment" },
  { value: "accountant", label: "Accountant/CPA", description: "Financial and tax services for laundromats" },
  { value: "attorney", label: "Attorney", description: "Legal services for laundromat transactions" },
];

const SPECIALTIES = {
  broker: ["Laundromat Sales", "Multi-Store Deals", "SBA Financing", "Due Diligence", "Valuations"],
  service_tech: ["Dexter", "Speed Queen", "Continental Girbau", "Huebsch", "Maytag", "LG", "Coin Mechanisms", "Card Systems", "Preventive Maintenance"],
  consultant: ["Operations", "Marketing", "Site Selection", "Store Design", "Revenue Optimization", "Wash-Dry-Fold"],
  distributor: ["Commercial Washers", "Commercial Dryers", "Changers", "Card Systems", "Water Heaters"],
  accountant: ["Tax Planning", "Bookkeeping", "Payroll", "Business Valuation", "Cash Flow Analysis"],
  attorney: ["Business Transactions", "Lease Review", "Entity Formation", "Contracts", "ADA Compliance"],
};

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  companyName: z.string().optional(),
  category: z.string().min(1, "Please select a category"),
  title: z.string().optional(),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().optional(),
  website: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  linkedIn: z.string().optional(),
  primaryState: z.string().min(1, "Please select your primary state"),
  city: z.string().optional(),
  zipCode: z.string().optional(),
  serviceRadius: z.number().min(0).max(500).optional(),
  yearsExperience: z.number().min(0).max(70).optional(),
  bio: z.string().max(2000, "Bio must be under 2000 characters").optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function JoinDirectory() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [certifications, setCertifications] = useState<string[]>([]);
  const [newCertification, setNewCertification] = useState("");
  const [serviceStates, setServiceStates] = useState<string[]>([]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      companyName: "",
      category: "",
      title: "",
      email: "",
      phone: "",
      website: "",
      linkedIn: "",
      primaryState: "",
      city: "",
      zipCode: "",
      serviceRadius: 50,
      yearsExperience: undefined,
      bio: "",
    },
  });

  const category = form.watch("category");

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const payload = {
        ...data,
        specialties: selectedSpecialties,
        certifications,
        serviceStates,
        preferredContact: "email",
      };
      return apiRequest("POST", "/api/professional-directory", payload);
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted",
        description: "Your listing is pending review. We'll notify you once approved.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/professional-directory'] });
      setLocation('/digital-showroom?tab=directory');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit application",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormValues) => {
    createMutation.mutate(data);
  };

  const toggleSpecialty = (specialty: string) => {
    setSelectedSpecialties(prev =>
      prev.includes(specialty)
        ? prev.filter(s => s !== specialty)
        : [...prev, specialty]
    );
  };

  const addCertification = () => {
    if (newCertification.trim() && !certifications.includes(newCertification.trim())) {
      setCertifications([...certifications, newCertification.trim()]);
      setNewCertification("");
    }
  };

  const removeCertification = (cert: string) => {
    setCertifications(certifications.filter(c => c !== cert));
  };

  const toggleServiceState = (state: string) => {
    setServiceStates(prev =>
      prev.includes(state)
        ? prev.filter(s => s !== state)
        : [...prev, state]
    );
  };

  const availableSpecialties = category ? SPECIALTIES[category as keyof typeof SPECIALTIES] || [] : [];

  return (
    <>
      <SEO 
        title="Join Professional Directory | WashBizHub"
        description="Join the WashBizHub professional directory. Connect with laundromat owners as a broker, service technician, consultant, or industry professional."
      />
      
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-3xl mx-auto px-4">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 mb-4">
              <Users className="w-8 h-8 text-accent" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Join the Professional Directory
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Connect with laundromat owners looking for your expertise. Get listed and grow your business.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Professional Information</CardTitle>
              <CardDescription>
                Tell us about yourself and your services
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="John Smith" {...field} data-testid="input-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input placeholder="ABC Laundry Services" {...field} data-testid="input-company" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Professional Category *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-category">
                              <SelectValue placeholder="Select your category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PROFESSIONAL_CATEGORIES.map(cat => (
                              <SelectItem key={cat.value} value={cat.value}>
                                <div>
                                  <div className="font-medium">{cat.label}</div>
                                  <div className="text-xs text-muted-foreground">{cat.description}</div>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {availableSpecialties.length > 0 && (
                    <div className="space-y-2">
                      <Label>Specialties</Label>
                      <div className="flex flex-wrap gap-2">
                        {availableSpecialties.map(specialty => (
                          <Badge
                            key={specialty}
                            variant={selectedSpecialties.includes(specialty) ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => toggleSpecialty(specialty)}
                            data-testid={`badge-specialty-${specialty}`}
                          >
                            {specialty}
                            {selectedSpecialties.includes(specialty) && (
                              <CheckCircle className="w-3 h-3 ml-1" />
                            )}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">Click to select your areas of expertise</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email *</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input className="pl-10" placeholder="john@example.com" {...field} data-testid="input-email" />
                            </div>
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
                          <FormLabel>Phone</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input className="pl-10" placeholder="(555) 123-4567" {...field} data-testid="input-phone" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Website</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input className="pl-10" placeholder="https://example.com" {...field} data-testid="input-website" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="linkedIn"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>LinkedIn</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input className="pl-10" placeholder="linkedin.com/in/username" {...field} data-testid="input-linkedin" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="primaryState"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Primary State *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-state">
                                <SelectValue placeholder="Select state" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {US_STATES.map(state => (
                                <SelectItem key={state.value} value={state.value}>{state.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input placeholder="Los Angeles" {...field} data-testid="input-city" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="zipCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Zip Code</FormLabel>
                          <FormControl>
                            <Input placeholder="90210" {...field} data-testid="input-zip" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Additional Service States</Label>
                    <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto p-2 border rounded-md">
                      {US_STATES.map(state => (
                        <Badge
                          key={state.value}
                          variant={serviceStates.includes(state.value) ? "default" : "outline"}
                          className="cursor-pointer text-xs"
                          onClick={() => toggleServiceState(state.value)}
                        >
                          {state.value}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">Click states where you provide services</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="yearsExperience"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Years of Experience</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input 
                                className="pl-10" 
                                type="number" 
                                placeholder="10" 
                                {...field}
                                onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                data-testid="input-experience"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="serviceRadius"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Radius (miles)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input 
                                className="pl-10" 
                                type="number" 
                                placeholder="50" 
                                {...field}
                                onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                data-testid="input-radius"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Certifications & Licenses</Label>
                    <div className="flex gap-2">
                      <Input
                        value={newCertification}
                        onChange={(e) => setNewCertification(e.target.value)}
                        placeholder="Add certification (e.g., CMA, Licensed Broker)"
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCertification())}
                        data-testid="input-certification"
                      />
                      <Button type="button" variant="outline" onClick={addCertification} data-testid="button-add-cert">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    {certifications.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {certifications.map(cert => (
                          <Badge key={cert} variant="secondary" className="gap-1">
                            <Award className="w-3 h-3" />
                            {cert}
                            <X 
                              className="w-3 h-3 cursor-pointer hover:text-destructive" 
                              onClick={() => removeCertification(cert)}
                            />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Professional Bio</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Tell us about your experience, services, and what makes you unique..."
                            className="min-h-[120px]"
                            {...field}
                            data-testid="textarea-bio"
                          />
                        </FormControl>
                        <FormDescription>
                          {(field.value?.length || 0)}/2000 characters
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-center gap-4 pt-4 border-t">
                    <Button 
                      type="submit" 
                      className="flex-1 gap-2"
                      disabled={createMutation.isPending}
                      data-testid="button-submit"
                    >
                      {createMutation.isPending ? "Submitting..." : "Submit Application"}
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => setLocation('/digital-showroom')}
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardContent className="p-6">
              <h3 className="font-semibold text-foreground mb-4">Benefits of Joining</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Reach Buyers</p>
                    <p className="text-sm text-muted-foreground">Connect with laundromat owners actively seeking your services</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Build Credibility</p>
                    <p className="text-sm text-muted-foreground">Get verified and showcase your expertise</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Grow Business</p>
                    <p className="text-sm text-muted-foreground">Generate leads and expand your client base</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
