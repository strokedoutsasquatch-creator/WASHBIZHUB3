import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, MapPin, Palette, Wrench, ArrowRight, ArrowLeft, X,
  Calculator, ShoppingBag, CreditCard, ChevronRight, Store,
  TrendingUp, DollarSign, Users, Briefcase, Building2, MessageSquare,
  User, Check, AlertCircle, Loader2, Lightbulb, Heart, Rocket
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const ONBOARDING_STORAGE_KEY = 'hasSeenOnboarding';
const PERSONA_STORAGE_KEY = 'userPersona';

interface OnboardingFlowProps {
  forceOpen?: boolean;
  onComplete?: () => void;
}

interface Persona {
  id: string;
  icon: typeof Store;
  title: string;
  description: string;
  color: string;
  dashboardPath: string;
}

interface Tool {
  icon: typeof MapPin;
  title: string;
  description: string;
  color: string;
}

interface QuickAction {
  icon: typeof Calculator;
  title: string;
  path: string;
}

const PERSONAS: Persona[] = [
  {
    id: 'buyer',
    icon: ShoppingBag,
    title: 'Buy a Laundromat',
    description: 'Find and analyze properties to purchase',
    color: 'bg-blue-500',
    dashboardPath: '/buyer-dashboard',
  },
  {
    id: 'seller',
    icon: DollarSign,
    title: 'Sell My Laundromat',
    description: 'List and market your business for sale',
    color: 'bg-green-500',
    dashboardPath: '/seller-dashboard',
  },
  {
    id: 'operator',
    icon: Store,
    title: 'Operate & Grow',
    description: 'Manage operations and increase profits',
    color: 'bg-purple-500',
    dashboardPath: '/operator-dashboard',
  },
  {
    id: 'investor',
    icon: TrendingUp,
    title: 'Invest & Analyze',
    description: 'Evaluate deals and portfolio opportunities',
    color: 'bg-amber-500',
    dashboardPath: '/investor-dashboard',
  },
  {
    id: 'service',
    icon: Wrench,
    title: 'Service & Repair',
    description: 'Equipment diagnostics and maintenance',
    color: 'bg-orange-500',
    dashboardPath: '/service-guy-ai',
  },
];

const TOOLS: Tool[] = [
  {
    icon: MapPin,
    title: 'CLEANBI Explorer',
    description: 'AI-powered location analysis and scoring for any address',
    color: 'bg-blue-500',
  },
  {
    icon: Palette,
    title: 'Design Studio',
    description: 'Create stunning 3D laundromat floor plans',
    color: 'bg-purple-500',
  },
  {
    icon: Wrench,
    title: 'Service Guy AI',
    description: 'Instant equipment diagnostics and repair guidance',
    color: 'bg-orange-500',
  },
];

const QUICK_ACTIONS: QuickAction[] = [
  {
    icon: Users,
    title: 'Meet the Network',
    path: '/network',
  },
  {
    icon: MessageSquare,
    title: 'Join Discussions',
    path: '/forum',
  },
  {
    icon: Calculator,
    title: 'Try CLEANBI',
    path: '/cleanbi-explorer',
  },
];

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
  }),
};

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

export function OnboardingFlow({ forceOpen = false, onComplete }: OnboardingFlowProps) {
  const [, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    tagline: '',
  });
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const totalSteps = 6;

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true);
      return;
    }

    try {
      const hasSeenOnboarding = localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (!hasSeenOnboarding) {
        setIsOpen(true);
      }
    } catch (error) {
      console.warn('Failed to check onboarding status:', error);
    }
  }, [forceOpen]);

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        username: user.username || '',
        tagline: user.tagline || '',
      });
    }
  }, [user]);

  const checkUsernameAvailability = useCallback(async (username: string) => {
    if (!username || username.length < 3) {
      setUsernameStatus('idle');
      return;
    }
    
    if (user?.username === username) {
      setUsernameStatus('available');
      return;
    }

    setUsernameStatus('checking');
    try {
      const response = await fetch(`/api/users/check-username?username=${encodeURIComponent(username)}`);
      const data = await response.json();
      setUsernameStatus(data.available ? 'available' : 'taken');
    } catch {
      setUsernameStatus('idle');
    }
  }, [user?.username]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (profileData.username) {
        checkUsernameAvailability(profileData.username);
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [profileData.username, checkUsernameAvailability]);

  const handleSaveProfile = async () => {
    if (usernameStatus === 'taken') {
      toast({
        title: "Username taken",
        description: "Please choose a different username.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      await apiRequest('PATCH', '/api/users/profile', {
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        username: profileData.username,
        tagline: profileData.tagline,
      });
      
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      
      toast({
        title: "Profile saved!",
        description: "Your profile has been set up successfully.",
      });
      
      setDirection(1);
      setCurrentStep(currentStep + 1);
    } catch (error: any) {
      toast({
        title: "Error saving profile",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      if (selectedPersona) {
        localStorage.setItem(PERSONA_STORAGE_KEY, selectedPersona);
      }
    } catch (error) {
      console.warn('Failed to save onboarding status:', error);
    }
    setIsOpen(false);
    onComplete?.();
    
    if (selectedPersona) {
      const persona = PERSONAS.find(p => p.id === selectedPersona);
      if (persona) {
        setLocation(persona.dashboardPath);
      }
    }
  };

  const handleSkip = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch (error) {
      console.warn('Failed to save onboarding status:', error);
    }
    setIsOpen(false);
    onComplete?.();
  };

  const handleQuickAction = (path: string) => {
    handleComplete();
    setLocation(path);
  };

  const handlePersonaSelect = (personaId: string) => {
    setSelectedPersona(personaId);
  };

  const goToStep = (step: number) => {
    setDirection(step > currentStep ? 1 : -1);
    setCurrentStep(step);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleSkip()}>
      <DialogContent 
        className="max-w-md p-0 overflow-hidden border-0 bg-white dark:bg-[#0A1628]" 
        data-testid="dialog-onboarding"
      >
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-3 top-3 z-10 text-muted-foreground hover:text-foreground"
            onClick={handleSkip}
            data-testid="button-skip-onboarding"
          >
            <X className="w-4 h-4" />
          </Button>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentStep}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="p-6 pt-10"
            >
              {currentStep === 0 && (
                <div className="text-center space-y-6" data-testid="step-welcome">
                  <motion.div {...fadeInUp} className="space-y-4">
                    <div className="w-20 h-20 mx-auto rounded-2xl bg-[#1e3a5f] flex items-center justify-center shadow-lg">
                      <Users className="w-10 h-10 text-[#C8A661]" />
                    </div>
                    <div>
                      <h2 
                        className="text-2xl font-bold text-[#1e3a5f] dark:text-white"
                        data-testid="text-welcome-title"
                      >
                        Welcome to the Network!
                      </h2>
                      <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                        The first social network for commercial laundry. Connect with owners, investors, brokers, and vendors.
                      </p>
                    </div>
                  </motion.div>

                  <motion.div 
                    {...fadeInUp}
                    transition={{ delay: 0.1 }}
                    className="grid grid-cols-3 gap-3"
                  >
                    <div className="bg-muted/50 dark:bg-white/5 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-[#C8A661]" data-testid="text-stat-professionals">74K+</p>
                      <p className="text-[10px] text-muted-foreground">Facebook Group</p>
                    </div>
                    <div className="bg-muted/50 dark:bg-white/5 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-[#C8A661]" data-testid="text-stat-analyzed">$50M+</p>
                      <p className="text-[10px] text-muted-foreground">Deals Shared</p>
                    </div>
                    <div className="bg-muted/50 dark:bg-white/5 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-[#C8A661]" data-testid="text-stat-tools">50+</p>
                      <p className="text-[10px] text-muted-foreground">Pro Tools</p>
                    </div>
                  </motion.div>
                </div>
              )}

              {currentStep === 1 && (
                <div className="space-y-5" data-testid="step-profile-setup">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto rounded-full bg-[#1e3a5f] flex items-center justify-center mb-4">
                      <User className="w-8 h-8 text-[#C8A661]" />
                    </div>
                    <h2 
                      className="text-2xl font-bold text-[#1e3a5f] dark:text-white"
                      data-testid="text-profile-title"
                    >
                      Set Up Your Profile
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Let others in the community know who you are
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="firstName" className="text-xs text-muted-foreground">First Name</Label>
                        <Input
                          id="firstName"
                          placeholder="John"
                          value={profileData.firstName}
                          onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                          className="h-10"
                          data-testid="input-first-name"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="lastName" className="text-xs text-muted-foreground">Last Name</Label>
                        <Input
                          id="lastName"
                          placeholder="Smith"
                          value={profileData.lastName}
                          onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                          className="h-10"
                          data-testid="input-last-name"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="username" className="text-xs text-muted-foreground">Username</Label>
                      <div className="relative">
                        <Input
                          id="username"
                          placeholder="johnsmith"
                          value={profileData.username}
                          onChange={(e) => setProfileData(prev => ({ ...prev, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') }))}
                          className={cn(
                            "h-10 pr-10",
                            usernameStatus === 'available' && "border-green-500 focus-visible:ring-green-500",
                            usernameStatus === 'taken' && "border-red-500 focus-visible:ring-red-500"
                          )}
                          data-testid="input-username"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          {usernameStatus === 'checking' && <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />}
                          {usernameStatus === 'available' && <Check className="w-4 h-4 text-green-500" />}
                          {usernameStatus === 'taken' && <AlertCircle className="w-4 h-4 text-red-500" />}
                        </div>
                      </div>
                      {usernameStatus === 'taken' && (
                        <p className="text-xs text-red-500">This username is already taken</p>
                      )}
                      {usernameStatus === 'available' && profileData.username.length >= 3 && (
                        <p className="text-xs text-green-500">Username is available!</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="tagline" className="text-xs text-muted-foreground">Tagline (optional)</Label>
                      <Input
                        id="tagline"
                        placeholder="Owner of 3 laundromats in Texas"
                        value={profileData.tagline}
                        onChange={(e) => setProfileData(prev => ({ ...prev, tagline: e.target.value }))}
                        className="h-10"
                        data-testid="input-tagline"
                      />
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-5" data-testid="step-persona-select">
                  <div className="text-center">
                    <h2 
                      className="text-2xl font-bold text-[#1e3a5f] dark:text-white"
                      data-testid="text-persona-title"
                    >
                      What brings you here?
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Select your primary goal to personalize your experience
                    </p>
                  </div>

                  <div className="space-y-2">
                    {PERSONAS.map((persona, index) => {
                      const Icon = persona.icon;
                      const isSelected = selectedPersona === persona.id;
                      return (
                        <motion.button
                          key={persona.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => handlePersonaSelect(persona.id)}
                          className={cn(
                            "w-full flex items-center gap-3 p-3 rounded-lg transition-all",
                            isSelected 
                              ? "bg-[#C8A661]/20 border-2 border-[#C8A661]" 
                              : "bg-muted/30 dark:bg-white/5 hover:bg-muted/50 dark:hover:bg-white/10 border-2 border-transparent"
                          )}
                          data-testid={`persona-${persona.id}`}
                        >
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                            persona.color
                          )}>
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 text-left">
                            <h3 className="font-semibold text-sm text-foreground">{persona.title}</h3>
                            <p className="text-xs text-muted-foreground">{persona.description}</p>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-[#C8A661] flex items-center justify-center">
                              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-5" data-testid="step-explore-tools">
                  <div className="text-center">
                    <h2 
                      className="text-2xl font-bold text-[#1e3a5f] dark:text-white"
                      data-testid="text-explore-title"
                    >
                      Explore Our Tools
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Powerful features to grow your business
                    </p>
                  </div>

                  <div className="space-y-3">
                    {TOOLS.map((tool, index) => {
                      const Icon = tool.icon;
                      return (
                        <motion.div
                          key={tool.title}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 dark:bg-white/5 hover-elevate"
                          data-testid={`tool-${index}`}
                        >
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                            tool.color
                          )}>
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm text-foreground">{tool.title}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                              {tool.description}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-5" data-testid="step-community">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#C8A661] to-[#B89451] mx-auto mb-4 flex items-center justify-center">
                      <Heart className="w-8 h-8 text-white" />
                    </div>
                    <h2 
                      className="text-2xl font-bold text-[#1e3a5f] dark:text-white"
                      data-testid="text-community-title"
                    >
                      Built With You
                    </h2>
                    <p className="text-muted-foreground mt-2 text-sm max-w-xs mx-auto">
                      WashBizHub is a brand new platform, built for the 74K-member Facebook community. We're adding new features every week based on your requests.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800"
                    >
                      <Lightbulb className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm text-blue-900 dark:text-blue-100">Feature Requests Welcome</p>
                        <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                          Have an idea that would help your business? We want to hear it.
                        </p>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="flex items-start gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800"
                    >
                      <Rocket className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm text-green-900 dark:text-green-100">Evolving Platform</p>
                        <p className="text-xs text-green-700 dark:text-green-300 mt-0.5">
                          New tools and improvements ship regularly. Your input shapes what's next.
                        </p>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="flex items-start gap-3 p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800"
                    >
                      <MessageSquare className="w-5 h-5 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm text-purple-900 dark:text-purple-100">Community First</p>
                        <p className="text-xs text-purple-700 dark:text-purple-300 mt-0.5">
                          Use the feedback button anytime to share ideas, report issues, or suggest improvements.
                        </p>
                      </div>
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-center pt-2"
                  >
                    <p className="text-xs text-muted-foreground">
                      Look for the <span className="text-[#C8A661] font-medium">Feedback</span> button throughout the app
                    </p>
                  </motion.div>
                </div>
              )}

              {currentStep === 5 && (
                <div className="space-y-5" data-testid="step-get-started">
                  <div className="text-center">
                    <h2 
                      className="text-2xl font-bold text-[#1e3a5f] dark:text-white"
                      data-testid="text-get-started-title"
                    >
                      Get Started
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Jump right in with these quick actions
                    </p>
                  </div>

                  <div className="space-y-2">
                    {QUICK_ACTIONS.map((action, index) => {
                      const Icon = action.icon;
                      return (
                        <motion.button
                          key={action.title}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          onClick={() => handleQuickAction(action.path)}
                          className="w-full flex items-center justify-between p-4 rounded-lg bg-muted/30 dark:bg-white/5 hover:bg-muted/50 dark:hover:bg-white/10 transition-colors group"
                          data-testid={`quick-action-${index}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-[#1e3a5f] flex items-center justify-center">
                              <Icon className="w-5 h-5 text-[#C8A661]" />
                            </div>
                            <span className="font-medium text-foreground">{action.title}</span>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-[#C8A661] transition-colors" />
                        </motion.button>
                      );
                    })}
                  </div>

                  {selectedPersona && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                      className="text-center pt-2"
                    >
                      <p className="text-xs text-muted-foreground">
                        Or go to your personalized{' '}
                        <span className="text-[#C8A661] font-medium">
                          {PERSONAS.find(p => p.id === selectedPersona)?.title} Dashboard
                        </span>
                      </p>
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="px-6 pb-6 space-y-4">
            <div className="flex justify-center gap-2" data-testid="navigation-dots">
              {Array.from({ length: totalSteps }).map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToStep(index)}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all",
                    currentStep === index 
                      ? "w-6 bg-[#C8A661]" 
                      : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  )}
                  data-testid={`dot-${index}`}
                  aria-label={`Go to step ${index + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="w-24">
                {currentStep > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handlePrevious}
                    className="text-muted-foreground"
                    data-testid="button-previous"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Back
                  </Button>
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkip}
                className="text-muted-foreground"
                data-testid="button-skip"
              >
                Skip
              </Button>

              <div className="w-24 flex justify-end">
                {currentStep === 1 ? (
                  <Button
                    size="sm"
                    onClick={handleSaveProfile}
                    disabled={isSavingProfile || usernameStatus === 'taken' || usernameStatus === 'checking'}
                    className="bg-[#1e3a5f] hover:bg-[#1e3a5f]/90 text-white"
                    data-testid="button-save-profile"
                  >
                    {isSavingProfile ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Save
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </Button>
                ) : currentStep < totalSteps - 1 ? (
                  <Button
                    size="sm"
                    onClick={handleNext}
                    className="bg-[#1e3a5f] hover:bg-[#1e3a5f]/90 text-white"
                    data-testid="button-next"
                    disabled={currentStep === 2 && !selectedPersona}
                  >
                    Next
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleComplete}
                    className="bg-[#C8A661] hover:bg-[#B8964F] text-[#1e3a5f] font-semibold"
                    data-testid="button-complete"
                  >
                    Done
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function getUserPersona(): string | null {
  try {
    return localStorage.getItem(PERSONA_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setUserPersona(persona: string): void {
  try {
    localStorage.setItem(PERSONA_STORAGE_KEY, persona);
  } catch (error) {
    console.warn('Failed to save persona:', error);
  }
}

export default OnboardingFlow;
