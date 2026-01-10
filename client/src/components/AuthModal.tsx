import React, { useState, useEffect, createContext, useContext, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Loader2, Mail, Shield, ArrowLeft, LogIn, CheckCircle2, Info } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { useToast } from "../hooks/use-toast";

// Auth Modal Context
interface AuthModalContextType {
  isOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openAuthModal = useCallback(() => setIsOpen(true), []);
  const closeAuthModal = useCallback(() => setIsOpen(false), []);

  return (
    <AuthModalContext.Provider value={{ isOpen, openAuthModal, closeAuthModal }}>
      {children}
      <AuthModal isOpen={isOpen} onClose={closeAuthModal} />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);
  if (context === undefined) {
    throw new Error('useAuthModal must be used within an AuthModalProvider');
  }
  return context;
}

type AuthStep = 'identifier' | 'challenge-choice' | 'password';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  
  // State management
  const [step, setStep] = useState<AuthStep>('identifier');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Reset modal state when closed
  useEffect(() => {
    if (!isOpen) {
      setStep('identifier');
      setEmail('');
      setPassword('');
    }
  }, [isOpen]);

  const handleNext = () => {
    if (!email || !email.includes('@')) {
      toast({ 
        title: "Invalid email", 
        description: "Please enter a valid email address.", 
        variant: "destructive" 
      });
      return;
    }
    // In a real app, you could check if the user exists here.
    // For now, we move to the next logical step.
    setStep('challenge-choice');
  };

  const handleGoogleLogin = () => {
    window.location.href = '/api/auth/google'; 
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[420px] p-0 overflow-hidden rounded-xl border-none shadow-2xl bg-background">
        {/* Branding Header */}
        <div className="bg-[#0A1628] p-6 text-center text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold tracking-tight">
              {step === 'identifier' ? "Sign Up / Sign In" : "Welcome Back"}
            </DialogTitle>
            <DialogDescription className="text-gray-400 mt-2">
              The #1 platform for laundromat professionals.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-8">
          {/* STEP 1: EMAIL ENTRY & SOCIAL */}
          {step === 'identifier' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Button 
                onClick={handleGoogleLogin} 
                variant="outline" 
                className="w-full h-12 flex items-center justify-center gap-3 border-2 hover:bg-muted transition-all font-semibold"
              >
                <SiGoogle className="h-5 w-5 text-[#4285F4]" />
                Continue with Google
              </Button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-muted"></span></div>
                <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-background px-4 text-muted-foreground font-bold">OR EMAIL</span></div>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    type="email" 
                    placeholder="Enter your email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleNext()}
                    className="pl-10 h-12 text-base border-2 focus-visible:ring-[#C8A661]"
                  />
                </div>
                <Button className="w-full h-12 bg-[#0A1628] hover:bg-[#1a3a5c] text-white font-bold text-base shadow-lg transition-transform active:scale-95" onClick={handleNext}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: CHOICE (Magic Link vs Password) */}
          {step === 'challenge-choice' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <button onClick={() => setStep('identifier')} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2 font-medium">
                <ArrowLeft className="h-4 w-4" /> Back to email
              </button>
              
              <div className="bg-muted/50 p-4 rounded-lg flex gap-3 items-start border border-muted">
                <CheckCircle2 className="h-5 w-5 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <p className="text-sm text-muted-foreground leading-relaxed">
                  We'll send a secure link to <strong className="text-foreground">{email}</strong> to log you in instantly.
                </p>
              </div>

              <Button className="w-full h-12 bg-[#C8A661] hover:bg-[#b8963d] text-white font-bold text-base" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin mr-2" /> : <LogIn className="mr-2 h-5 w-5" />}
                Send Magic Link
              </Button>

              <div className="text-center pt-2">
                <button onClick={() => setStep('password')} className="text-xs text-muted-foreground font-semibold hover:text-[#C8A661] hover:underline transition-all">
                  I'd rather use a password instead
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PASSWORD FALLBACK */}
          {step === 'password' && (
            <div className="space-y-4 animate-in fade-in zoom-in-95 duration-300">
               <button onClick={() => setStep('challenge-choice')} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground font-medium transition-colors">
                <ArrowLeft className="h-4 w-4" /> Back to options
              </button>
              <Input 
                type="password" 
                placeholder="Enter your password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 border-2 focus-visible:ring-[#C8A661]"
              />
              <Button className="w-full h-12 bg-[#0A1628] hover:bg-[#1a3a5c] text-white font-bold text-base">
                Sign In
              </Button>
            </div>
          )}

          {/* Footer Proof & Security */}
          <div className="mt-8 pt-6 border-t border-muted">
            <div className="flex justify-between items-center text-[10px] text-muted-foreground tracking-tight">
              <div className="flex items-center gap-1"><Shield className="h-3 w-3 text-green-600" /> 256-bit SSL</div>
              <div className="font-bold">SOC 2 Compliant</div>
              <div className="flex items-center gap-1"><Info className="h-3 w-3" /> 74K+ Community</div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};