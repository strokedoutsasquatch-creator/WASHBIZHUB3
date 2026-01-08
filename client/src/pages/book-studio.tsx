import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { AuthGuard } from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";

// TipTap Enterprise Editor
import { useEditor, EditorContent, BubbleMenu, FloatingMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Underline } from "@tiptap/extension-underline";
import { TextAlign } from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extension-placeholder";
import { Highlight } from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { FontFamily } from "@tiptap/extension-font-family";
import { Color } from "@tiptap/extension-color";
import { Link } from "@tiptap/extension-link";
import { Image } from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { HorizontalRule } from "@tiptap/extension-horizontal-rule";
import {
  BookOpen, PenTool, Brain, Search, FileText, Loader2, CheckCircle2,
  Sparkles, Upload, Download, Send, Wand2, BookMarked, Lightbulb, Zap,
  Globe, RefreshCw, Copy, ExternalLink, Save, Plus, Trash2, Move,
  Image as ImageIcon, Layout, Type, AlignLeft, AlignCenter, AlignRight,
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, Heading1, Heading2, Heading3,
  MessageSquare, Settings, FileDown, Printer, Share2, Eye, ChevronRight,
  ChevronDown, ChevronUp, ChevronLeft, GripVertical, X, MoreVertical, FileImage, Video, Mic,
  Play, Pause, RotateCcw, Clock, Users, Target, TrendingUp, Star, Heart,
  Palette, Layers, Grid, BookCopy, Library, FolderOpen, FilePlus,
  Undo2, Redo2, Strikethrough, Quote, Code, Link2, Table2, Minus, HighlighterIcon,
  Maximize2, Minimize2, AlertTriangle, SpellCheck, FileUp, History, Bot,
  MessageCircle, Eraser, WandSparkles, BookCheck, FileQuestion
} from "lucide-react";

// AI Model Configuration for Multi-AI Orchestration with Cost Tiers
// Strategy: Use budget AI (Gemini) for 80% of work, premium AI (Claude) for polish/perfection
type AIModel = "gemini" | "gemini-flash" | "claude" | "gpt4" | "perplexity" | "grok";
type CostTier = "budget" | "premium" | "research";
type TaskType = "chat" | "generate" | "brainstorm" | "analyze" | "polish" | "perfect" | "research";

interface AIModelConfig {
  id: AIModel;
  name: string;
  provider: string;
  description: string;
  strengths: string[];
  icon: string;
  color: string;
  costTier: CostTier;
  costPerToken: string; // Approximate cost indicator
  bestFor: TaskType[];
  isDefault?: boolean;
}

// Cost-optimized AI routing: Gemini Flash for bulk work, Claude for perfection
const AI_MODELS: AIModelConfig[] = [
  {
    id: "gemini-flash",
    name: "Gemini 2.0 Flash",
    provider: "Google",
    description: "Ultra-fast, ultra-cheap - ideal for chat & drafts",
    strengths: ["Speed", "Cost-effective", "Bulk generation", "Chat"],
    icon: "G",
    color: "#4285F4",
    costTier: "budget",
    costPerToken: "$0.000075/1K",
    bestFor: ["chat", "generate", "brainstorm", "analyze"],
    isDefault: true
  },
  {
    id: "gemini",
    name: "Gemini 1.5 Pro",
    provider: "Google",
    description: "Research and complex analysis",
    strengths: ["Research", "Long context", "Scene description"],
    icon: "G",
    color: "#4285F4",
    costTier: "budget",
    costPerToken: "$0.00125/1K",
    bestFor: ["analyze", "research", "generate"]
  },
  {
    id: "claude",
    name: "Claude 3.5 Sonnet",
    provider: "Anthropic",
    description: "Premium polish & professional editing",
    strengths: ["Professional prose", "Nuanced editing", "Perfect grammar"],
    icon: "C",
    color: "#FF6B35",
    costTier: "premium",
    costPerToken: "$0.003/1K",
    bestFor: ["polish", "perfect"]
  },
  {
    id: "gpt4",
    name: "GPT-4o",
    provider: "OpenAI",
    description: "Publishing-quality final review",
    strengths: ["Structure", "Flow", "Final polish"],
    icon: "O",
    color: "#10A37F",
    costTier: "premium",
    costPerToken: "$0.005/1K",
    bestFor: ["polish", "perfect", "analyze"]
  },
  {
    id: "perplexity",
    name: "Perplexity",
    provider: "Perplexity AI",
    description: "Real-time research with citations",
    strengths: ["Sourced facts", "Current events", "Citations"],
    icon: "P",
    color: "#1FB8CD",
    costTier: "research",
    costPerToken: "$0.001/1K",
    bestFor: ["research"]
  },
  {
    id: "grok",
    name: "Grok",
    provider: "xAI",
    description: "Bold ideas and trending topics",
    strengths: ["Creativity", "Trends", "Unconventional"],
    icon: "X",
    color: "#000000",
    costTier: "budget",
    costPerToken: "$0.0005/1K",
    bestFor: ["brainstorm", "chat"]
  }
];

// Auto-route to optimal model based on task - smart cost optimization
const getOptimalModel = (taskType: TaskType, userPreference?: AIModel): AIModel => {
  if (userPreference) return userPreference;
  
  // Polish/perfect tasks go to premium AI (Claude)
  if (taskType === "polish" || taskType === "perfect") {
    return "claude";
  }
  
  // Research tasks go to Perplexity
  if (taskType === "research") {
    return "perplexity";
  }
  
  // Everything else uses budget AI (Gemini Flash)
  return "gemini-flash";
};

// Keywords that trigger premium AI for perfection
const PREMIUM_KEYWORDS = [
  "polish", "perfect", "professional", "publish", "finalize", 
  "edit for quality", "make it perfect", "publishing ready",
  "final review", "proofread", "professional edit"
];

const shouldUsePremiumAI = (message: string): boolean => {
  const lowerMessage = message.toLowerCase();
  return PREMIUM_KEYWORDS.some(keyword => lowerMessage.includes(keyword));
};

// Get cost tier badge color
const getCostTierColor = (tier: CostTier): string => {
  switch (tier) {
    case "budget": return "bg-green-500/20 text-green-400 border-green-500/30";
    case "premium": return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    case "research": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
  }
};

const getCostTierLabel = (tier: CostTier): string => {
  switch (tier) {
    case "budget": return "Budget";
    case "premium": return "Premium";
    case "research": return "Research";
  }
};

// Manuscript upload types
interface ManuscriptAnalysis {
  wordCount: number;
  chapterCount: number;
  estimatedReadTime: string;
  suggestedGenre: string;
  keyThemes: string[];
  writingStyleAnalysis: string;
  improvementSuggestions: string[];
  chapters: {
    title: string;
    content: string;
    wordCount: number;
  }[];
}

// Conversation memory for AI
interface ConversationContext {
  bookTitle: string;
  bookDescription: string;
  genre: string;
  targetAudience: string;
  currentChapter: string;
  previousMessages: AIMessage[];
  characterNotes: string[];
  plotPoints: string[];
  styleGuide: string;
}

// Spell check suggestion
interface SpellSuggestion {
  word: string;
  suggestions: string[];
  position: { from: number; to: number };
  type: "spelling" | "grammar" | "style";
}

// KDP Trim Size Configuration
interface TrimSize {
  id: string;
  name: string;
  width: number;
  height: number;
  margins: {
    top: number;
    bottom: number;
    inside: number;
    outside: number;
  };
  bleed: boolean;
}

interface Chapter {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  status: "draft" | "generating" | "complete" | "editing";
  images: ChapterImage[];
}

interface ChapterImage {
  id: string;
  url: string;
  alt: string;
  placement: "inline" | "full-width" | "float-left" | "float-right";
  caption?: string;
}

interface BookProject {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  description: string;
  genre: string;
  targetAudience: string;
  chapters: Chapter[];
  coverImage?: string;
  createdAt: string;
  updatedAt: string;
  wordCount: number;
  status: "planning" | "writing" | "editing" | "complete";
  isIllustratedMode?: boolean;
  artStyle?: string;
  ageRange?: string;
  characters?: CharacterDescription[];
  pageIllustrations?: PageIllustration[];
}

interface AIMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: "author" | "co-author" | "editor" | "reviewer";
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: string;
  color: string;
}

interface Comment {
  id: string;
  chapterId: string;
  authorId: string;
  authorName: string;
  content: string;
  timestamp: string;
  resolved: boolean;
  replies: Comment[];
  selection?: { start: number; end: number };
}

interface Activity {
  id: string;
  userId: string;
  userName: string;
  action: "edit" | "comment" | "approve" | "suggestion" | "join";
  target: string;
  timestamp: string;
  details?: string;
}

const DEFAULT_COLLABORATORS: Collaborator[] = [
  { 
    id: "nick", 
    name: "Nick Kremers", 
    email: "nick@washbizhub.com", 
    role: "author",
    color: "#39CCCC",
    isOnline: true 
  },
  { 
    id: "larry", 
    name: "Larry Larsen", 
    email: "larry@washbizhub.com", 
    role: "co-author",
    color: "#C8A661",
    isOnline: false,
    lastSeen: new Date(Date.now() - 3600000).toISOString()
  }
];

const GENRES = [
  "Business & Finance", "Self-Help", "Health & Wellness", "Biography",
  "How-To Guide", "Technical Manual", "Educational", "Memoir",
  "Industry Guide", "Recovery & Rehabilitation", "Entrepreneurship",
  "Children's Picture Book", "Children's Chapter Book", "Young Adult",
  "Fiction", "Fantasy", "Mystery", "Romance", "Sci-Fi"
];

const ART_STYLES = [
  { id: "watercolor", name: "Watercolor", description: "Soft, dreamy colors" },
  { id: "cartoon", name: "Cartoon", description: "Vibrant, Disney-style" },
  { id: "digital-painting", name: "Digital Painting", description: "Rich, detailed" },
  { id: "pencil-sketch", name: "Pencil Sketch", description: "Hand-drawn feel" },
  { id: "flat-design", name: "Flat Design", description: "Modern minimalist" },
  { id: "storybook-classic", name: "Storybook Classic", description: "Beatrix Potter style" },
  { id: "whimsical", name: "Whimsical", description: "Magical, enchanted" },
  { id: "anime", name: "Anime", description: "Japanese animation" }
];

const AGE_RANGES = [
  { id: "0-3", name: "Baby/Toddler (0-3)" },
  { id: "3-5", name: "Preschool (3-5)" },
  { id: "5-8", name: "Early Reader (5-8)" },
  { id: "8-12", name: "Middle Grade (8-12)" },
  { id: "12-18", name: "Young Adult (12-18)" },
  { id: "adult", name: "Adult" }
];

// KDP Trim Sizes with professional margins (inches)
const KDP_TRIM_SIZES: TrimSize[] = [
  { id: "5x8", name: "5\" x 8\"", width: 5, height: 8, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: false },
  { id: "5.5x8.5", name: "5.5\" x 8.5\" (Standard)", width: 5.5, height: 8.5, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: false },
  { id: "6x9", name: "6\" x 9\" (Trade)", width: 6, height: 9, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: false },
  { id: "7x10", name: "7\" x 10\"", width: 7, height: 10, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: false },
  { id: "8x10", name: "8\" x 10\"", width: 8, height: 10, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: false },
  { id: "8.5x8.5", name: "8.5\" x 8.5\" (Square)", width: 8.5, height: 8.5, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: true },
  { id: "8.5x11", name: "8.5\" x 11\" (Letter)", width: 8.5, height: 11, margins: { top: 0.5, bottom: 0.5, inside: 0.75, outside: 0.5 }, bleed: false },
];

// Professional book fonts
const BOOK_FONTS = [
  { id: "georgia", name: "Georgia", category: "Serif" },
  { id: "garamond", name: "Garamond", category: "Serif" },
  { id: "times", name: "Times New Roman", category: "Serif" },
  { id: "palatino", name: "Palatino", category: "Serif" },
  { id: "baskerville", name: "Baskerville", category: "Serif" },
  { id: "bookman", name: "Bookman", category: "Serif" },
  { id: "arial", name: "Arial", category: "Sans-Serif" },
  { id: "helvetica", name: "Helvetica", category: "Sans-Serif" },
  { id: "verdana", name: "Verdana", category: "Sans-Serif" },
  { id: "courier", name: "Courier New", category: "Monospace" },
];

interface CharacterDescription {
  id: string;
  name: string;
  description: string;
  clothing?: string;
}

interface PlacementHint {
  id: string;
  x: number; // Normalized 0-1
  y: number; // Normalized 0-1
  width: number; // Normalized 0-1
  height: number; // Normalized 0-1
  label: string; // e.g., "top-safe", "bottom-clear", "left-margin"
  confidence: number; // 0-1
  reason?: string; // Why this spot is recommended
}

interface TextFrame {
  x: number; // Normalized 0-1
  y: number; // Normalized 0-1
  width: number; // Normalized 0-1
  height: number; // Normalized 0-1
}

interface CropSettings {
  x: number; // Normalized 0-1 offset from left
  y: number; // Normalized 0-1 offset from top
  scale: number; // 1 = no zoom, >1 = zoomed in
}

interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: "normal" | "bold";
  color: string;
  backgroundColor: string;
  textAlign: "left" | "center" | "right";
  lineHeight: number;
}

interface PageIllustration {
  id: string;
  pageNumber: number;
  imageUrl: string;
  sceneDescription: string;
  textPosition: "left" | "right" | "top" | "bottom" | "none";
  pageText: string;
  // Placement mode and settings
  placementMode?: "auto" | "manual" | "hybrid";
  textFrame?: TextFrame; // Custom text position (for manual/hybrid)
  cropSettings?: CropSettings; // Image crop/pan settings
  placementHints?: PlacementHint[]; // AI-suggested "perfect spots"
  selectedHintId?: string; // Which AI suggestion was chosen (for hybrid)
  // Typography settings
  textStyle?: TextStyle;
}

const DEFAULT_TEXT_STYLE: TextStyle = {
  fontFamily: "Georgia",
  fontSize: 18,
  fontWeight: "normal",
  color: "#1f2937",
  backgroundColor: "rgba(255,255,255,0.95)",
  textAlign: "center",
  lineHeight: 1.6
};

const FONT_FAMILIES = [
  { id: "Georgia", name: "Georgia (Classic)" },
  { id: "Comic Sans MS", name: "Comic Sans (Playful)" },
  { id: "Courier New", name: "Courier (Typewriter)" },
  { id: "Arial", name: "Arial (Clean)" },
  { id: "Times New Roman", name: "Times (Traditional)" },
  { id: "Verdana", name: "Verdana (Modern)" },
  { id: "Trebuchet MS", name: "Trebuchet (Friendly)" },
  { id: "Palatino", name: "Palatino (Elegant)" }
];

interface SavedProject {
  id: string;
  title: string;
  author: string;
  genre: string;
  status: string;
  wordCount: number;
  updatedAt: string;
  coverImage?: string;
}

export default function BookStudio() {
  const { toast } = useToast();
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState("editor");
  const [sidebarTab, setSidebarTab] = useState("chapters");

  const [project, setProject] = useState<BookProject>({
    id: crypto.randomUUID(),
    title: "",
    subtitle: "",
    author: "Nick Kremers",
    description: "",
    genre: "Business & Finance",
    targetAudience: "",
    chapters: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    wordCount: 0,
    status: "planning",
    isIllustratedMode: false,
    artStyle: "watercolor",
    ageRange: "3-5",
    characters: [],
    pageIllustrations: []
  });

  const [currentChapterIndex, setCurrentChapterIndex] = useState<number | null>(null);
  const [editorContent, setEditorContent] = useState("");
  const [aiChat, setAiChat] = useState<AIMessage[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showNewBookDialog, setShowNewBookDialog] = useState(true);
  
  // Illustrated book mode - page index for current page being edited
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [generatingIllustration, setGeneratingIllustration] = useState(false);
  
  // Advanced features
  const [showFlipbook, setShowFlipbook] = useState(false);
  const [showCoverDesigner, setShowCoverDesigner] = useState(false);
  const [showKdpPreflight, setShowKdpPreflight] = useState(false);
  const [flipbookPageIndex, setFlipbookPageIndex] = useState(0);
  const [batchGenerating, setBatchGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  
  // Collaboration features
  const [collaborators, setCollaborators] = useState<Collaborator[]>(DEFAULT_COLLABORATORS);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<Activity[]>([
    { id: "1", userId: "nick", userName: "Nick Kremers", action: "edit", target: "Chapter 1", timestamp: new Date().toISOString(), details: "Updated introduction" },
    { id: "2", userId: "larry", userName: "Larry Larsen", action: "comment", target: "Chapter 4", timestamp: new Date(Date.now() - 7200000).toISOString(), details: "Great section on lease traps" },
    { id: "3", userId: "nick", userName: "Nick Kremers", action: "edit", target: "CLEANBI Formula", timestamp: new Date(Date.now() - 86400000).toISOString(), details: "Added weight breakdown" }
  ]);
  const [newComment, setNewComment] = useState("");
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "reviewer">("editor");
  
  // Library and import features
  const [showLibrary, setShowLibrary] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importingMarkdown, setImportingMarkdown] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [selectedTrimSize, setSelectedTrimSize] = useState("7x10");
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Cover settings
  const [coverSettings, setCoverSettings] = useState({
    frontTitle: "",
    frontSubtitle: "",
    frontAuthor: "",
    frontImageUrl: "",
    backBlurb: "",
    backAuthor: "",
    spineText: "",
    backgroundColor: "#1e3a5f",
    textColor: "#ffffff"
  });

  // ============================================================================
  // ENTERPRISE BOOK STUDIO ENHANCEMENTS
  // ============================================================================
  
  // Multi-AI Model Selection
  const [activeAIModel, setActiveAIModel] = useState<AIModel>("gemini-flash"); // Default to budget AI
  
  // AI Conversation Memory and Context
  const [conversationContext, setConversationContext] = useState<ConversationContext>({
    bookTitle: "",
    bookDescription: "",
    genre: "",
    targetAudience: "",
    currentChapter: "",
    previousMessages: [],
    characterNotes: [],
    plotPoints: [],
    styleGuide: ""
  });
  
  // AI Assistant Panel State
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [aiAssistantMode, setAIAssistantMode] = useState<"chat" | "generate" | "analyze" | "polish">("chat");
  const [aiIsThinking, setAIIsThinking] = useState(false);
  
  // Workspace Mode: manual (typing only), ai-assisted (AI sidebar open), hybrid (inline AI suggestions)
  const [workspaceMode, setWorkspaceMode] = useState<"manual" | "ai-assisted" | "hybrid">("hybrid");
  
  // AI Image Generation State
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imagePrompt, setImagePrompt] = useState("");
  const [showImageDialog, setShowImageDialog] = useState(false);
  
  // Manuscript Upload & Analysis
  const [showManuscriptUpload, setShowManuscriptUpload] = useState(false);
  const [manuscriptAnalysis, setManuscriptAnalysis] = useState<ManuscriptAnalysis | null>(null);
  const [isAnalyzingManuscript, setIsAnalyzingManuscript] = useState(false);
  const manuscriptInputRef = useRef<HTMLInputElement>(null);
  
  // Spell Check
  const [spellCheckEnabled, setSpellCheckEnabled] = useState(true);
  const [spellSuggestions, setSpellSuggestions] = useState<SpellSuggestion[]>([]);
  
  // KDP Export Settings
  const [kdpSettings, setKdpSettings] = useState({
    trimSize: "6x9",
    includeBleed: false,
    fontFamily: "georgia",
    fontSize: 12,
    lineHeight: 1.6,
    pageNumbers: true,
    chapterHeaders: true,
    includeTableOfContents: true,
    includeTitlePage: true,
    includeCopyrightPage: true,
    includeAboutAuthor: true
  });
  
  // TipTap Editor Instance
  const tiptapEditor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6]
        }
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph']
      }),
      Placeholder.configure({
        placeholder: 'Begin writing your masterpiece...'
      }),
      Highlight.configure({
        multicolor: true
      }),
      TextStyle,
      FontFamily.configure({
        types: ['textStyle']
      }),
      Color.configure({
        types: ['textStyle']
      }),
      Link.configure({
        openOnClick: false
      }),
      Image.configure({
        inline: true,
        allowBase64: true
      }),
      Table.configure({
        resizable: true
      }),
      TableRow,
      TableCell,
      TableHeader,
      HorizontalRule
    ],
    content: editorContent,
    editorProps: {
      attributes: {
        class: 'prose prose-lg max-w-none min-h-[600px] focus:outline-none text-gray-800 leading-relaxed p-8',
        style: 'font-family: Georgia, serif;',
        spellcheck: spellCheckEnabled ? 'true' : 'false'
      }
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      setEditorContent(html);
      
      if (currentChapterIndex !== null) {
        const wordCount = updateWordCount(html);
        setProject(prev => ({
          ...prev,
          chapters: prev.chapters.map((ch, i) => 
            i === currentChapterIndex 
              ? { ...ch, content: html, wordCount, updatedAt: new Date().toISOString() }
              : ch
          ),
          updatedAt: new Date().toISOString()
        }));
      }
    }
  }, [currentChapterIndex, spellCheckEnabled]);

  // Derived state - must be defined before useEffects that reference it
  const currentChapter = currentChapterIndex !== null ? project.chapters[currentChapterIndex] : null;
  const pageIllustrations = project.pageIllustrations || [];
  const characters = project.characters || [];
  
  // Sync TipTap editor content when chapter changes
  useEffect(() => {
    if (tiptapEditor && currentChapter?.content !== undefined) {
      const currentContent = tiptapEditor.getHTML();
      if (currentContent !== currentChapter.content) {
        tiptapEditor.commands.setContent(currentChapter.content || '');
      }
    }
  }, [currentChapter?.content, tiptapEditor]);
  
  // Keep currentPageIndex in bounds
  useEffect(() => {
    if (pageIllustrations.length === 0) {
      setCurrentPageIndex(0);
    } else if (currentPageIndex >= pageIllustrations.length) {
      setCurrentPageIndex(pageIllustrations.length - 1);
    } else if (currentPageIndex < 0) {
      setCurrentPageIndex(0);
    }
  }, [pageIllustrations.length, currentPageIndex]);
  
  // Auto-load saved projects when dialog opens (refresh every time)
  useEffect(() => {
    if (showNewBookDialog && !loadingProjects) {
      setLoadingProjects(true);
      fetch('/api/book-studio/projects', { credentials: 'include' })
        .then(res => res.ok ? res.json() : [])
        .then(projects => {
          setSavedProjects(projects.map((p: any) => ({
            id: p.id,
            title: p.title,
            author: p.author || "Unknown",
            genre: p.genre || "General",
            status: p.status || "draft",
            wordCount: p.wordCount || 0,
            updatedAt: p.updatedAt,
            coverImage: p.coverImage
          })));
        })
        .catch(() => {})
        .finally(() => setLoadingProjects(false));
    }
  }, [showNewBookDialog]);

  const updateWordCount = useCallback((content: string) => {
    const text = content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    return text ? text.split(" ").length : 0;
  }, []);

  const handleEditorChange = useCallback((evt: any) => {
    const content = evt.target.value;
    setEditorContent(content);
    
    if (currentChapterIndex !== null) {
      const wordCount = updateWordCount(content);
      setProject(prev => ({
        ...prev,
        chapters: prev.chapters.map((ch, i) => 
          i === currentChapterIndex 
            ? { ...ch, content, wordCount, updatedAt: new Date().toISOString() }
            : ch
        ),
        updatedAt: new Date().toISOString(),
        wordCount: prev.chapters.reduce((sum, ch, i) => 
          sum + (i === currentChapterIndex ? wordCount : ch.wordCount), 0
        )
      }));
    }
  }, [currentChapterIndex, updateWordCount]);

  const addChapter = useCallback(() => {
    const newChapter: Chapter = {
      id: crypto.randomUUID(),
      title: `Chapter ${project.chapters.length + 1}`,
      content: "",
      wordCount: 0,
      status: "draft",
      images: []
    };
    setProject(prev => ({
      ...prev,
      chapters: [...prev.chapters, newChapter]
    }));
    setCurrentChapterIndex(project.chapters.length);
    setEditorContent("");
  }, [project.chapters.length]);

  const selectChapter = useCallback((index: number) => {
    setCurrentChapterIndex(index);
    setEditorContent(project.chapters[index]?.content || "");
  }, [project.chapters]);

  const deleteChapter = useCallback((index: number) => {
    setProject(prev => ({
      ...prev,
      chapters: prev.chapters.filter((_, i) => i !== index)
    }));
    if (currentChapterIndex === index) {
      setCurrentChapterIndex(null);
      setEditorContent("");
    } else if (currentChapterIndex !== null && currentChapterIndex > index) {
      setCurrentChapterIndex(currentChapterIndex - 1);
    }
  }, [currentChapterIndex]);

  const updateChapterTitle = useCallback((index: number, title: string) => {
    setProject(prev => ({
      ...prev,
      chapters: prev.chapters.map((ch, i) => i === index ? { ...ch, title } : ch)
    }));
  }, []);

  const generateOutlineMutation = useMutation({
    mutationFn: async () => {
      // Use budget AI for outline generation (bulk work)
      const optimalModel = getOptimalModel("generate");
      const res = await apiRequest("POST", "/api/book-studio/generate-outline", {
        title: project.title,
        description: project.description,
        genre: project.genre,
        targetAudience: project.targetAudience,
        chapterCount: 12,
        aiModel: optimalModel
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.chapters) {
        setProject(prev => ({
          ...prev,
          chapters: data.chapters.map((ch: any, i: number) => ({
            id: crypto.randomUUID(),
            title: ch.title || `Chapter ${i + 1}`,
            content: ch.description || "",
            wordCount: 0,
            status: "draft" as const,
            images: []
          })),
          status: "writing"
        }));
        toast({ title: "Outline Generated", description: `Created ${data.chapters.length} chapters` });
      }
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  // Generate Full Book Structure with chapters, appendices, TOC
  const generateFullBookMutation = useMutation({
    mutationFn: async () => {
      const optimalModel = getOptimalModel("generate");
      const res = await apiRequest("POST", "/api/book-studio/generate-full-structure", {
        title: project.title,
        description: project.description,
        genre: project.genre,
        targetAudience: project.targetAudience,
        chapterCount: 12,
        includeAppendix: true,
        includeIndex: true,
        aiModel: optimalModel
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.chapters) {
        // Create chapter entries with types (intro, standard, conclusion, appendix)
        const chaptersWithTypes = data.chapters.map((ch: any, i: number) => ({
          id: crypto.randomUUID(),
          title: ch.title || `Chapter ${i + 1}`,
          content: ch.description || ch.content || "",
          wordCount: 0,
          status: "draft" as const,
          images: [],
          type: ch.type || "standard" // intro, standard, conclusion, appendix, index
        }));
        
        setProject(prev => ({
          ...prev,
          chapters: chaptersWithTypes,
          tableOfContents: data.tableOfContents || chaptersWithTypes.map((ch: any, i: number) => ({
            title: ch.title,
            pageNumber: i + 1,
            type: ch.type
          })),
          status: "writing"
        }));
        toast({ 
          title: "Full Book Structure Generated", 
          description: `Created ${chaptersWithTypes.length} sections with TOC` 
        });
      }
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  // Auto-generate TOC from existing chapters
  const generateTableOfContents = useCallback(() => {
    const toc = project.chapters.map((ch, i) => ({
      title: ch.title,
      chapterNumber: i + 1,
      wordCount: ch.wordCount,
      status: ch.status,
      type: (ch as any).type || "standard"
    }));
    setProject(prev => ({ ...prev, tableOfContents: toc }));
    toast({ title: "Table of Contents Updated", description: `${toc.length} entries` });
    return toc;
  }, [project.chapters]);

  const generateChapterMutation = useMutation({
    mutationFn: async () => {
      if (!currentChapter) throw new Error("No chapter selected");
      // Use budget AI for chapter generation (bulk content creation)
      const optimalModel = getOptimalModel("generate");
      const res = await apiRequest("POST", "/api/book-studio/generate-chapter", {
        bookTitle: project.title,
        bookDescription: project.description,
        chapterTitle: currentChapter.title,
        chapterNumber: (currentChapterIndex || 0) + 1,
        totalChapters: project.chapters.length,
        previousChapter: currentChapterIndex && currentChapterIndex > 0 
          ? project.chapters[currentChapterIndex - 1].content.substring(0, 1000)
          : null,
        targetWordCount: 3000,
        genre: project.genre,
        targetAudience: project.targetAudience,
        aiModel: optimalModel
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.content && currentChapterIndex !== null) {
        const wordCount = updateWordCount(data.content);
        setEditorContent(data.content);
        setProject(prev => ({
          ...prev,
          chapters: prev.chapters.map((ch, i) => 
            i === currentChapterIndex 
              ? { ...ch, content: data.content, wordCount, status: "complete" }
              : ch
          )
        }));
        toast({ title: "Chapter Generated", description: `${wordCount} words written` });
      }
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  const sendAiMessage = useMutation({
    mutationFn: async () => {
      const userMessage: AIMessage = {
        role: "user",
        content: aiInput,
        timestamp: new Date().toISOString()
      };
      setAiChat(prev => [...prev, userMessage]);
      
      // Smart cost-optimized routing:
      // - If mode is "polish" OR message contains polish keywords → use Premium AI (Claude)
      // - Otherwise → use Budget AI (Gemini Flash)
      let optimalModel: AIModel;
      
      if (aiAssistantMode === "polish" || shouldUsePremiumAI(aiInput)) {
        // Premium routing for polish/perfect tasks
        optimalModel = "claude";
      } else if (aiAssistantMode === "chat" || aiAssistantMode === "generate" || aiAssistantMode === "analyze") {
        // Budget routing - only use budget-tier models
        const budgetModels: AIModel[] = ["gemini-flash", "gemini", "grok"];
        if (budgetModels.includes(activeAIModel)) {
          optimalModel = activeAIModel; // User already selected a budget model
        } else {
          optimalModel = "gemini-flash"; // Default to cheapest
        }
      } else {
        optimalModel = activeAIModel; // Respect user selection for other modes
      }
      
      // Always sync UI with actual model being used
      setActiveAIModel(optimalModel);
      
      setAiInput("");
      setIsGenerating(true);

      const res = await apiRequest("POST", "/api/book-studio/ai-chat", {
        message: aiInput,
        bookContext: {
          title: project.title,
          description: project.description,
          currentChapter: currentChapter?.title,
          currentContent: editorContent.substring(0, 2000)
        },
        aiModel: optimalModel,
        mode: aiAssistantMode
      });
      return res.json();
    },
    onSuccess: (data) => {
      setIsGenerating(false);
      if (data.response) {
        setAiChat(prev => [...prev, {
          role: "assistant",
          content: data.response,
          timestamp: new Date().toISOString()
        }]);
      }
    },
    onError: (err: any) => {
      setIsGenerating(false);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  const exportDocxMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/book-studio/export/docx", {
        project,
        format: "kdp"
      });
      return res.blob();
    },
    onSuccess: async (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.title.replace(/\s+/g, "_")}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Exported", description: "DOCX file downloaded" });
    },
    onError: (err: any) => {
      toast({ title: "Export Error", description: err.message, variant: "destructive" });
    }
  });

  const exportPdfMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/book-studio/export/pdf", {
        project,
        format: "kdp"
      });
      return res.blob();
    },
    onSuccess: async (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.title.replace(/\s+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Exported", description: "PDF file downloaded" });
    },
    onError: (err: any) => {
      toast({ title: "Export Error", description: err.message, variant: "destructive" });
    }
  });

  const [kdpTrimSize, setKdpTrimSize] = useState("8.5x8.5");
  const [showKdpExport, setShowKdpExport] = useState(false);
  const [kdpBleed, setKdpBleed] = useState(true);
  const [kdpFont, setKdpFont] = useState("georgia");
  const [kdpMargins, setKdpMargins] = useState("standard"); // minimal, standard, generous
  
  const exportKdpMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/book-studio/export/kdp-illustrated", {
        project,
        trimSize: kdpTrimSize,
        bleed: kdpBleed,
        fontFamily: kdpFont,
        margins: kdpMargins
      });
      return res.blob();
    },
    onSuccess: async (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.title.replace(/\s+/g, "_")}_KDP_${kdpTrimSize.replace(".", "_")}.html`;
      a.click();
      URL.revokeObjectURL(url);
      setShowKdpExport(false);
      toast({ title: "KDP Export Ready", description: "Open the HTML file in a browser and print to PDF for KDP upload" });
    },
    onError: (err: any) => {
      toast({ title: "Export Error", description: err.message, variant: "destructive" });
    }
  });

  const generateCoverMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/book-studio/generate-cover", {
        title: project.title,
        subtitle: project.subtitle,
        author: project.author,
        genre: project.genre,
        description: project.description
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.imageUrl) {
        setProject(prev => ({ ...prev, coverImage: data.imageUrl }));
        toast({ title: "Cover Generated", description: "Book cover created successfully" });
      }
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  // Generate illustration for a page
  const generateIllustrationMutation = useMutation({
    mutationFn: async ({ sceneDescription, pageText, textPosition }: { 
      sceneDescription: string; 
      pageText: string; 
      textPosition: string;
    }) => {
      setGeneratingIllustration(true);
      const res = await apiRequest("POST", "/api/book-studio/generate-children-illustration", {
        sceneDescription,
        characterDescriptions: characters,
        artStyle: project.artStyle || "watercolor",
        pageNumber: currentPageIndex + 1,
        bookTitle: project.title,
        ageRange: project.ageRange || "3-5",
        mood: "cheerful",
        setting: ""
      });
      return res.json();
    },
    onSuccess: (data) => {
      setGeneratingIllustration(false);
      if (data.imageUrl && pageIllustrations.length > 0 && currentPageIndex < pageIllustrations.length) {
        // Update the existing page with the new illustration
        setProject(prev => ({
          ...prev,
          pageIllustrations: (prev.pageIllustrations || []).map((p, i) => 
            i === currentPageIndex ? { ...p, imageUrl: data.imageUrl } : p
          )
        }));
        toast({ title: "Illustration Created", description: "Your page illustration is ready!" });
      }
    },
    onError: (err: any) => {
      setGeneratingIllustration(false);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  // Generate full storyboard
  const generateStoryboardMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/book-studio/generate-storyboard", {
        bookTitle: project.title,
        synopsis: project.description,
        pageCount: 24,
        characterDescriptions: characters,
        artStyle: project.artStyle || "watercolor",
        ageRange: project.ageRange || "3-5"
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.storyboard) {
        const pages: PageIllustration[] = data.storyboard.map((page: any) => ({
          id: crypto.randomUUID(),
          pageNumber: page.pageNumber,
          imageUrl: "",
          sceneDescription: page.sceneDescription,
          textPosition: page.isSpread ? "bottom" : "bottom",
          pageText: page.pageText
        }));
        setProject(prev => ({ ...prev, pageIllustrations: pages }));
        setCurrentPageIndex(0);
        toast({ title: "Storyboard Created", description: `${pages.length} pages planned` });
      }
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });

  // Add character
  const addCharacter = useCallback(() => {
    setProject(prev => {
      const newChar: CharacterDescription = {
        id: crypto.randomUUID(),
        name: `Character ${(prev.characters?.length || 0) + 1}`,
        description: "",
        clothing: ""
      };
      return { ...prev, characters: [...(prev.characters || []), newChar] };
    });
  }, []);

  // Update character
  const updateCharacter = useCallback((id: string, updates: Partial<CharacterDescription>) => {
    setProject(prev => ({
      ...prev,
      characters: (prev.characters || []).map(c => c.id === id ? { ...c, ...updates } : c)
    }));
  }, []);

  // Remove character
  const removeCharacter = useCallback((id: string) => {
    setProject(prev => ({
      ...prev,
      characters: (prev.characters || []).filter(c => c.id !== id)
    }));
  }, []);

  // Add blank page
  const addPage = useCallback(() => {
    setProject(prev => {
      const newPage: PageIllustration = {
        id: crypto.randomUUID(),
        pageNumber: (prev.pageIllustrations?.length || 0) + 1,
        imageUrl: "",
        sceneDescription: "",
        textPosition: "bottom",
        pageText: ""
      };
      const newPages = [...(prev.pageIllustrations || []), newPage];
      // Set the new page as selected after render
      setTimeout(() => setCurrentPageIndex(newPages.length - 1), 0);
      return { ...prev, pageIllustrations: newPages };
    });
  }, []);

  // Update page
  const updatePage = useCallback((index: number, updates: Partial<PageIllustration>) => {
    setProject(prev => ({
      ...prev,
      pageIllustrations: (prev.pageIllustrations || []).map((p, i) => i === index ? { ...p, ...updates } : p)
    }));
  }, []);

  const saveProject = useCallback(() => {
    localStorage.setItem(`book_project_${project.id}`, JSON.stringify(project));
    toast({ title: "Saved", description: "Project saved locally" });
  }, [project, toast]);

  const execCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  }, []);

  const formatTools = [
    { icon: Bold, command: "bold", label: "Bold" },
    { icon: Italic, command: "italic", label: "Italic" },
    { icon: UnderlineIcon, command: "underline", label: "Underline" },
    { icon: AlignLeft, command: "justifyLeft", label: "Align Left" },
    { icon: AlignCenter, command: "justifyCenter", label: "Center" },
    { icon: AlignRight, command: "justifyRight", label: "Align Right" },
    { icon: List, command: "insertUnorderedList", label: "Bullet List" },
    { icon: ListOrdered, command: "insertOrderedList", label: "Numbered List" },
  ];

  const totalWordCount = project.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return (
    <AuthGuard>
      <SEO
        title="Book Studio | Stroke Lyfe Publishing"
        description="Professional book creation studio with AI-powered writing, editing, and KDP formatting"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="border-b border-slate-700 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
          <div className="flex items-center justify-between px-4 py-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-[#C8A661]" />
                <span className="font-bold text-white">Book Studio</span>
              </div>
              <Separator orientation="vertical" className="h-6 bg-slate-600" />
              <Input
                value={project.title}
                onChange={(e) => setProject(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Book Title"
                className="w-64 bg-slate-800 border-slate-600 text-white"
                data-testid="input-book-title"
              />
              <Badge variant="outline" className="text-slate-300 border-slate-600">
                {totalWordCount.toLocaleString()} words
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              {/* Cost-Optimized AI Model Selector */}
              <Select value={activeAIModel} onValueChange={(v) => setActiveAIModel(v as AIModel)}>
                <SelectTrigger className="w-48 bg-slate-800 border-slate-600 text-white" data-testid="select-ai-model">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {AI_MODELS.map(m => (
                    <SelectItem key={m.id} value={m.id} className="text-white">
                      <span className="flex items-center gap-2">
                        <span 
                          className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                          style={{ backgroundColor: m.color }}
                        >
                          {m.icon}
                        </span>
                        <span>{m.name}</span>
                        <Badge 
                          variant="outline" 
                          className={`text-[9px] px-1 ${getCostTierColor(m.costTier)}`}
                        >
                          {getCostTierLabel(m.costTier)}
                        </Badge>
                        {m.isDefault && (
                          <Badge variant="outline" className="text-[9px] px-1 bg-green-500/20 text-green-400 border-green-500/30">
                            Auto
                          </Badge>
                        )}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button variant="outline" size="sm" onClick={saveProject} className="border-slate-600 text-white" data-testid="button-save">
                <Save className="w-4 h-4 mr-1" /> Save
              </Button>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowManuscriptUpload(true)}
                className="border-slate-600 text-white"
                data-testid="button-import-manuscript"
              >
                <FileUp className="w-4 h-4 mr-1" /> Import
              </Button>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => exportDocxMutation.mutate()}
                disabled={exportDocxMutation.isPending}
                className="border-slate-600 text-white"
                data-testid="button-export-docx"
              >
                {exportDocxMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4 mr-1" />}
                DOCX
              </Button>

              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportPdfMutation.mutate()}
                disabled={exportPdfMutation.isPending}
                className="border-slate-600 text-white"
                data-testid="button-export-pdf"
              >
                {exportPdfMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4 mr-1" />}
                PDF
              </Button>
              
              {pageIllustrations.length > 0 && (
                <Button 
                  variant="default"
                  size="sm"
                  onClick={() => setShowKdpExport(true)}
                  className="bg-[#C8A661] hover:bg-[#b89551]"
                  data-testid="button-export-kdp"
                >
                  <Printer className="w-4 h-4 mr-1" />
                  KDP Export
                </Button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 px-4 py-1 border-t border-slate-700 bg-slate-800/50">
            <Select onValueChange={(v) => execCommand("formatBlock", v)}>
              <SelectTrigger className="w-32 h-8 bg-transparent border-none text-white text-sm">
                <SelectValue placeholder="Heading" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="<h1>">Heading 1</SelectItem>
                <SelectItem value="<h2>">Heading 2</SelectItem>
                <SelectItem value="<h3>">Heading 3</SelectItem>
                <SelectItem value="<p>">Paragraph</SelectItem>
              </SelectContent>
            </Select>

            <Separator orientation="vertical" className="h-6 bg-slate-600 mx-2" />

            {formatTools.map((tool) => (
              <Button
                key={tool.command}
                variant="ghost"
                size="icon"
                className="w-8 h-8 text-slate-300 hover:text-white hover:bg-slate-700"
                onClick={() => execCommand(tool.command)}
                title={tool.label}
              >
                <tool.icon className="w-4 h-4" />
              </Button>
            ))}

            <Separator orientation="vertical" className="h-6 bg-slate-600 mx-2" />

            <Button
              variant="ghost"
              size="sm"
              className="text-slate-300 hover:text-white"
              onClick={() => generateChapterMutation.mutate()}
              disabled={generateChapterMutation.isPending || !currentChapter}
              data-testid="button-generate-chapter"
            >
              {generateChapterMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4 mr-1" />
              )}
              Generate Chapter
            </Button>
          </div>
        </div>

        <div className="flex h-[calc(100vh-100px)]">
          <div className="w-64 border-r border-slate-700 bg-slate-900/50 flex flex-col">
            <Tabs value={sidebarTab} onValueChange={setSidebarTab} className="flex-1 flex flex-col">
              <TabsList className="w-full rounded-none bg-slate-800 border-b border-slate-700 grid grid-cols-4">
                <TabsTrigger value="chapters" className="text-xs px-1">Chapters</TabsTrigger>
                <TabsTrigger value="outline" className="text-xs px-1">Outline</TabsTrigger>
                <TabsTrigger value="collab" className="text-xs px-1 relative">
                  <Users className="w-3 h-3 mr-1" />
                  Team
                  {collaborators.filter(c => c.isOnline).length > 0 && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="activity" className="text-xs px-1">Activity</TabsTrigger>
              </TabsList>

              <TabsContent value="chapters" className="flex-1 m-0 overflow-hidden">
                <div className="p-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full border-slate-600 text-white"
                    onClick={addChapter}
                    data-testid="button-add-chapter"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add Chapter
                  </Button>
                </div>
                <ScrollArea className="flex-1 h-[calc(100%-60px)]">
                  <div className="p-2 space-y-1">
                    {project.chapters.map((chapter, index) => (
                      <div
                        key={chapter.id}
                        className={`group flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                          currentChapterIndex === index 
                            ? "bg-[#C8A661]/20 text-[#C8A661]" 
                            : "text-slate-300 hover:bg-slate-700/50"
                        }`}
                        onClick={() => selectChapter(index)}
                        data-testid={`chapter-item-${index}`}
                      >
                        <GripVertical className="w-4 h-4 opacity-50" />
                        <div className="flex-1 min-w-0">
                          <Input
                            value={chapter.title}
                            onChange={(e) => {
                              e.stopPropagation();
                              updateChapterTitle(index, e.target.value);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="h-6 text-sm bg-transparent border-none p-0 text-inherit focus:ring-0"
                          />
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>{chapter.wordCount} words</span>
                            <Badge 
                              variant={chapter.status === "complete" ? "default" : "secondary"}
                              className="text-[10px] h-4"
                            >
                              {chapter.status}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-6 h-6 opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteChapter(index);
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="outline" className="flex-1 m-0 p-4 overflow-hidden">
                <div className="space-y-4">
                  <div>
                    <Label className="text-slate-400 text-xs">Description</Label>
                    <Textarea
                      value={project.description}
                      onChange={(e) => setProject(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="What is your book about?"
                      className="mt-1 bg-slate-800 border-slate-600 text-white text-sm resize-none h-24"
                      data-testid="input-description"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-400 text-xs">Genre</Label>
                    <Select 
                      value={project.genre} 
                      onValueChange={(v) => setProject(prev => ({ ...prev, genre: v }))}
                    >
                      <SelectTrigger className="mt-1 bg-slate-800 border-slate-600 text-white text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GENRES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-slate-400 text-xs">Target Audience</Label>
                    <Input
                      value={project.targetAudience}
                      onChange={(e) => setProject(prev => ({ ...prev, targetAudience: e.target.value }))}
                      placeholder="Who is this book for?"
                      className="mt-1 bg-slate-800 border-slate-600 text-white text-sm"
                      data-testid="input-audience"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      className="flex-1 bg-[#C8A661] hover:bg-[#b89551]"
                      onClick={() => generateOutlineMutation.mutate()}
                      disabled={generateOutlineMutation.isPending || !project.title || !project.description}
                      data-testid="button-generate-outline"
                    >
                      {generateOutlineMutation.isPending ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Wand2 className="w-4 h-4 mr-2" />
                      )}
                      Outline
                    </Button>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="border-slate-600"
                          onClick={generateTableOfContents}
                          disabled={project.chapters.length === 0}
                          data-testid="button-update-toc"
                        >
                          <BookMarked className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Update Table of Contents</TooltipContent>
                    </Tooltip>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/10"
                    onClick={() => generateFullBookMutation.mutate()}
                    disabled={generateFullBookMutation.isPending || !project.title || !project.description}
                    data-testid="button-generate-full-structure"
                  >
                    {generateFullBookMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <BookOpen className="w-4 h-4 mr-2" />
                    )}
                    Full Book Structure
                  </Button>
                  
                  {/* Show TOC if generated */}
                  {project.tableOfContents && project.tableOfContents.length > 0 && (
                    <div className="mt-4 p-2 bg-slate-800/50 rounded-lg border border-slate-700">
                      <div className="flex items-center gap-2 mb-2">
                        <BookMarked className="w-4 h-4 text-[#C8A661]" />
                        <span className="text-xs text-slate-400 font-medium">Table of Contents</span>
                      </div>
                      <div className="space-y-1 text-xs">
                        {project.tableOfContents.map((entry: any, i: number) => (
                          <div 
                            key={i} 
                            className="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer"
                            onClick={() => {
                              const chapterIndex = project.chapters.findIndex(ch => ch.title === entry.title);
                              if (chapterIndex !== -1) selectChapter(chapterIndex);
                            }}
                          >
                            <span className="text-slate-500 w-6">{i + 1}.</span>
                            <span className="flex-1 truncate">{entry.title}</span>
                            {entry.type && entry.type !== "standard" && (
                              <Badge variant="outline" className="text-[10px] h-4 px-1">
                                {entry.type}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="illustrations" className="flex-1 m-0 overflow-hidden">
                <ScrollArea className="h-full">
                  <div className="p-3 space-y-4">
                    {/* Art Style Selection */}
                    <div>
                      <Label className="text-slate-400 text-xs">Art Style</Label>
                      <Select 
                        value={project.artStyle || "watercolor"} 
                        onValueChange={(v) => setProject(prev => ({ ...prev, artStyle: v }))}
                      >
                        <SelectTrigger className="mt-1 bg-slate-800 border-slate-600 text-white text-sm" data-testid="select-art-style">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ART_STYLES.map(style => (
                            <SelectItem key={style.id} value={style.id}>
                              <span className="flex flex-col">
                                <span>{style.name}</span>
                                <span className="text-xs text-muted-foreground">{style.description}</span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Age Range Selection */}
                    <div>
                      <Label className="text-slate-400 text-xs">Age Range</Label>
                      <Select 
                        value={project.ageRange || "3-5"} 
                        onValueChange={(v) => setProject(prev => ({ ...prev, ageRange: v }))}
                      >
                        <SelectTrigger className="mt-1 bg-slate-800 border-slate-600 text-white text-sm" data-testid="select-age-range">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AGE_RANGES.map(range => (
                            <SelectItem key={range.id} value={range.id}>{range.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Characters Section */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-slate-400 text-xs">Characters</Label>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 px-2 text-xs text-[#C8A661]"
                          onClick={addCharacter}
                          data-testid="button-add-character"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Add
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {characters.map(char => (
                          <div key={char.id} className="bg-slate-800 rounded-lg p-2 border border-slate-700">
                            <div className="flex items-center justify-between mb-1">
                              <Input
                                value={char.name}
                                onChange={(e) => updateCharacter(char.id, { name: e.target.value })}
                                placeholder="Name"
                                className="h-7 text-xs bg-transparent border-none p-0 text-white font-medium"
                              />
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-5 w-5 text-slate-500 hover:text-red-400"
                                onClick={() => removeCharacter(char.id)}
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                            <Textarea
                              value={char.description}
                              onChange={(e) => updateCharacter(char.id, { description: e.target.value })}
                              placeholder="Describe appearance..."
                              className="h-16 text-xs bg-slate-700/50 border-slate-600 text-white resize-none"
                            />
                          </div>
                        ))}
                        {characters.length === 0 && (
                          <p className="text-xs text-slate-500 text-center py-2">No characters yet</p>
                        )}
                      </div>
                    </div>

                    <Separator className="bg-slate-700" />

                    {/* Pages Section */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-slate-400 text-xs">Pages ({pageIllustrations.length})</Label>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 px-2 text-xs text-[#C8A661]"
                          onClick={addPage}
                          data-testid="button-add-page"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Add Page
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {pageIllustrations.map((page, index) => (
                          <div 
                            key={page.id}
                            className={`p-2 rounded-lg cursor-pointer transition-colors ${
                              currentPageIndex === index 
                                ? "bg-[#C8A661]/20 border border-[#C8A661]" 
                                : "bg-slate-800 border border-slate-700 hover:border-slate-600"
                            }`}
                            onClick={() => setCurrentPageIndex(index)}
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-16 bg-slate-700 rounded flex items-center justify-center overflow-hidden">
                                {page.imageUrl ? (
                                  <img src={page.imageUrl} alt={`Page ${page.pageNumber}`} className="w-full h-full object-cover" />
                                ) : (
                                  <ImageIcon className="w-4 h-4 text-slate-500" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-white">Page {page.pageNumber}</p>
                                <p className="text-xs text-slate-400 truncate">{page.sceneDescription || "No description"}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                        {pageIllustrations.length === 0 && (
                          <p className="text-xs text-slate-500 text-center py-2">No pages yet</p>
                        )}
                      </div>
                    </div>

                    <Separator className="bg-slate-700" />

                    {/* Generate Storyboard */}
                    <Button
                      className="w-full bg-[#C8A661]"
                      onClick={() => generateStoryboardMutation.mutate()}
                      disabled={generateStoryboardMutation.isPending || !project.title || !project.description}
                      data-testid="button-generate-storyboard"
                    >
                      {generateStoryboardMutation.isPending ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Layers className="w-4 h-4 mr-2" />
                      )}
                      Generate Storyboard
                    </Button>

                    {/* Cover Image */}
                    <div className="pt-2">
                      <Label className="text-slate-400 text-xs">Cover</Label>
                      <div className="mt-2 text-center">
                        {project.coverImage ? (
                          <img 
                            src={project.coverImage} 
                            alt="Book cover" 
                            className="w-full rounded-lg shadow-lg"
                          />
                        ) : (
                          <div className="aspect-[2/3] bg-slate-800 rounded-lg flex items-center justify-center border border-dashed border-slate-600">
                            <div className="text-center text-slate-500">
                              <ImageIcon className="w-6 h-6 mx-auto mb-1" />
                              <span className="text-xs">No cover</span>
                            </div>
                          </div>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-2 border-slate-600 text-white"
                        onClick={() => generateCoverMutation.mutate()}
                        disabled={generateCoverMutation.isPending}
                        data-testid="button-generate-cover"
                      >
                        {generateCoverMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Palette className="w-4 h-4 mr-2" />
                        )}
                        Generate Cover
                      </Button>
                    </div>
                    
                    <Separator className="bg-slate-700" />
                    
                    {/* Publishing Tools */}
                    <div className="space-y-2">
                      <Label className="text-slate-400 text-xs">Publishing Tools</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-slate-600 text-white"
                        onClick={() => setShowFlipbook(true)}
                        disabled={pageIllustrations.length === 0}
                        data-testid="button-flipbook-preview"
                      >
                        <BookOpen className="w-4 h-4 mr-2" />
                        Flipbook Preview
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-slate-600 text-white"
                        onClick={() => setShowCoverDesigner(true)}
                        data-testid="button-cover-designer"
                      >
                        <Palette className="w-4 h-4 mr-2" />
                        Cover Designer
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-slate-600 text-white"
                        onClick={() => setShowKdpPreflight(true)}
                        disabled={pageIllustrations.length === 0}
                        data-testid="button-kdp-preflight"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        KDP Preflight Check
                      </Button>
                      <Button
                        className="w-full bg-purple-600 hover:bg-purple-700"
                        onClick={async () => {
                          const pagesWithoutArt = pageIllustrations.filter(p => !p.imageUrl && p.sceneDescription);
                          if (pagesWithoutArt.length === 0) {
                            toast({ title: "All pages already have illustrations!" });
                            return;
                          }
                          setBatchGenerating(true);
                          setBatchProgress({ current: 0, total: pagesWithoutArt.length });
                          for (let i = 0; i < pagesWithoutArt.length; i++) {
                            const page = pagesWithoutArt[i];
                            const pageIndex = pageIllustrations.findIndex(p => p.id === page.id);
                            try {
                              const response = await apiRequest("/api/book-studio/generate-children-illustration", {
                                method: "POST",
                                body: JSON.stringify({
                                  sceneDescription: page.sceneDescription,
                                  artStyle: project.artStyle,
                                  ageRange: project.ageRange,
                                  characters: characters,
                                  pageText: page.pageText,
                                  textPosition: page.textPosition
                                })
                              });
                              const data = await response.json();
                              if (data.imageUrl) {
                                setProject(prev => ({
                                  ...prev,
                                  pageIllustrations: prev.pageIllustrations?.map((p, idx) =>
                                    idx === pageIndex ? { ...p, imageUrl: data.imageUrl } : p
                                  )
                                }));
                              }
                            } catch (error) {
                              console.error(`Failed to generate page ${page.pageNumber}:`, error);
                            }
                            setBatchProgress({ current: i + 1, total: pagesWithoutArt.length });
                          }
                          setBatchGenerating(false);
                          toast({ title: `Generated ${pagesWithoutArt.length} illustrations!` });
                        }}
                        disabled={batchGenerating || pageIllustrations.filter(p => !p.imageUrl && p.sceneDescription).length === 0}
                        data-testid="button-batch-generate"
                      >
                        {batchGenerating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            {batchProgress.current}/{batchProgress.total}
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4 mr-2" />
                            Batch Generate All
                          </>
                        )}
                      </Button>
                    </div>
                    
                    <Separator className="bg-slate-700" />
                    
                    {/* Project Save/Load */}
                    <div className="space-y-2">
                      <Label className="text-slate-400 text-xs">Project</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-slate-600 text-white"
                        onClick={() => {
                          const projectData = JSON.stringify(project, null, 2);
                          const blob = new Blob([projectData], { type: "application/json" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `${project.title || "book"}-project.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                          toast({ title: "Project saved!" });
                        }}
                        data-testid="button-save-project"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        Save Project
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-slate-600 text-white"
                        onClick={() => {
                          const input = document.createElement("input");
                          input.type = "file";
                          input.accept = ".json";
                          input.onchange = async (e) => {
                            const file = (e.target as HTMLInputElement).files?.[0];
                            if (file) {
                              const text = await file.text();
                              try {
                                const loadedProject = JSON.parse(text);
                                setProject(loadedProject);
                                setCurrentPageIndex(0);
                                toast({ title: "Project loaded!" });
                              } catch {
                                toast({ title: "Invalid project file", variant: "destructive" });
                              }
                            }
                          };
                          input.click();
                        }}
                        data-testid="button-load-project"
                      >
                        <FolderOpen className="w-4 h-4 mr-2" />
                        Load Project
                      </Button>
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Collaboration Tab */}
              <TabsContent value="collab" className="flex-1 m-0 overflow-hidden">
                <ScrollArea className="h-full">
                  <div className="p-3 space-y-4">
                    {/* Team Header */}
                    <div className="flex items-center justify-between">
                      <Label className="text-slate-400 text-xs">Team</Label>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 px-2 text-xs text-[#C8A661]"
                        onClick={() => setShowInviteDialog(true)}
                        data-testid="button-invite-collaborator"
                      >
                        <Plus className="w-3 h-3 mr-1" /> Invite
                      </Button>
                    </div>

                    {/* Collaborators List */}
                    <div className="space-y-2">
                      {collaborators.map(collab => (
                        <div key={collab.id} className="bg-slate-800 rounded-lg p-3 border border-slate-700">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div 
                                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                                style={{ backgroundColor: collab.color }}
                              >
                                {collab.name.split(' ').map(n => n[0]).join('')}
                              </div>
                              {collab.isOnline && (
                                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-800" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-white truncate">{collab.name}</span>
                                <Badge variant="outline" className="text-[10px] border-slate-600 text-slate-400">
                                  {collab.role}
                                </Badge>
                              </div>
                              <p className="text-xs text-slate-500 truncate">{collab.email}</p>
                              <p className="text-[10px] text-slate-600">
                                {collab.isOnline ? (
                                  <span className="text-green-400">Online now</span>
                                ) : (
                                  `Last seen ${collab.lastSeen ? new Date(collab.lastSeen).toLocaleString() : 'recently'}`
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Separator className="bg-slate-700" />

                    {/* Chapter Comments */}
                    <div>
                      <Label className="text-slate-400 text-xs mb-2 block">Chapter Comments</Label>
                      {currentChapter ? (
                        <div className="space-y-3">
                          {comments.filter(c => c.chapterId === currentChapter.id).length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-3">No comments on this chapter</p>
                          ) : (
                            comments.filter(c => c.chapterId === currentChapter.id).map(comment => (
                              <div key={comment.id} className="bg-slate-800 rounded-lg p-2 border border-slate-700">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-medium text-[#C8A661]">{comment.authorName}</span>
                                  <span className="text-[10px] text-slate-500">
                                    {new Date(comment.timestamp).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-300">{comment.content}</p>
                              </div>
                            ))
                          )}
                          {/* Add Comment */}
                          <div className="flex gap-2">
                            <Input
                              value={newComment}
                              onChange={(e) => setNewComment(e.target.value)}
                              placeholder="Add a comment..."
                              className="flex-1 h-8 text-xs bg-slate-800 border-slate-600 text-white"
                              data-testid="input-comment"
                            />
                            <Button
                              size="sm"
                              className="h-8 bg-[#C8A661] hover:bg-[#b89551]"
                              onClick={() => {
                                if (newComment.trim() && currentChapter) {
                                  const comment: Comment = {
                                    id: crypto.randomUUID(),
                                    chapterId: currentChapter.id,
                                    authorId: "nick",
                                    authorName: "Nick Kremers",
                                    content: newComment,
                                    timestamp: new Date().toISOString(),
                                    resolved: false,
                                    replies: []
                                  };
                                  setComments(prev => [...prev, comment]);
                                  setActivities(prev => [{
                                    id: crypto.randomUUID(),
                                    userId: "nick",
                                    userName: "Nick Kremers",
                                    action: "comment",
                                    target: currentChapter.title,
                                    timestamp: new Date().toISOString(),
                                    details: newComment.substring(0, 50) + (newComment.length > 50 ? '...' : '')
                                  }, ...prev]);
                                  setNewComment("");
                                  toast({ title: "Comment added" });
                                }
                              }}
                              data-testid="button-add-comment"
                            >
                              <Send className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 text-center py-3">Select a chapter to view comments</p>
                      )}
                    </div>

                    <Separator className="bg-slate-700" />

                    {/* Quick Notify */}
                    <div>
                      <Label className="text-slate-400 text-xs mb-2 block">Quick Notify</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs border-slate-600 text-white"
                          onClick={() => {
                            toast({ title: "Notification sent to Larry!" });
                            setActivities(prev => [{
                              id: crypto.randomUUID(),
                              userId: "nick",
                              userName: "Nick Kremers",
                              action: "suggestion",
                              target: "Larry Larsen",
                              timestamp: new Date().toISOString(),
                              details: "Requested review"
                            }, ...prev]);
                          }}
                          data-testid="button-notify-larry"
                        >
                          <MessageSquare className="w-3 h-3 mr-1" />
                          Ping Larry
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs border-slate-600 text-white"
                          onClick={() => {
                            toast({ title: "Review request sent!" });
                          }}
                          data-testid="button-request-review"
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Request Review
                        </Button>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Activity Tab */}
              <TabsContent value="activity" className="flex-1 m-0 overflow-hidden">
                <ScrollArea className="h-full">
                  <div className="p-3 space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-slate-400 text-xs">Recent Activity</Label>
                      <Badge variant="outline" className="text-[10px] border-slate-600 text-slate-400">
                        {activities.length} events
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      {activities.slice(0, 20).map(activity => (
                        <div key={activity.id} className="bg-slate-800 rounded-lg p-2 border border-slate-700">
                          <div className="flex items-center gap-2">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${
                              activity.userId === "nick" ? "bg-[#39CCCC]" : "bg-[#C8A661]"
                            }`}>
                              {activity.userName.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-medium text-white">{activity.userName}</span>
                                <span className="text-[10px] text-slate-500">
                                  {activity.action === "edit" && "edited"}
                                  {activity.action === "comment" && "commented on"}
                                  {activity.action === "approve" && "approved"}
                                  {activity.action === "suggestion" && "suggested"}
                                  {activity.action === "join" && "joined"}
                                </span>
                                <span className="text-xs text-[#C8A661] truncate">{activity.target}</span>
                              </div>
                              {activity.details && (
                                <p className="text-[10px] text-slate-400 truncate">{activity.details}</p>
                              )}
                              <p className="text-[10px] text-slate-600">
                                {new Date(activity.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                      {activities.length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-4">No activity yet</p>
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1">
              <div className="max-w-4xl mx-auto p-8">
                {/* Illustrated Page Editor */}
                {currentPageIndex !== null && pageIllustrations[currentPageIndex] ? (
                  <div className="space-y-6">
                    {/* Page Preview with Real-time Text Positioning */}
                    <div className="bg-white rounded-lg shadow-xl overflow-hidden relative group">
                      {/* Page Number Badge */}
                      <div className="absolute top-3 left-3 z-10 bg-[#C8A661] text-white px-2 py-1 rounded-full text-xs font-semibold shadow-lg">
                        Page {currentPageIndex + 1} of {pageIllustrations.length}
                      </div>
                      
                      {/* Live Preview */}
                      <div className="aspect-[4/3] bg-gray-100 relative">
                        {pageIllustrations[currentPageIndex].imageUrl ? (
                          <img 
                            src={pageIllustrations[currentPageIndex].imageUrl} 
                            alt={`Page ${currentPageIndex + 1}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-amber-50 to-amber-100">
                            <div className="text-center p-6">
                              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-amber-200/50 flex items-center justify-center">
                                <ImageIcon className="w-12 h-12 text-amber-400" />
                              </div>
                              <p className="text-amber-700 font-medium mb-1">Illustration Pending</p>
                              <p className="text-amber-600 text-sm mb-4">Add a scene description below</p>
                              <Button
                                className="bg-[#C8A661] hover:bg-[#b89551]"
                                onClick={() => {
                                  const page = pageIllustrations[currentPageIndex];
                                  if (page?.sceneDescription) {
                                    generateIllustrationMutation.mutate({
                                      sceneDescription: page.sceneDescription,
                                      pageText: page.pageText || "",
                                      textPosition: page.textPosition || "bottom"
                                    });
                                  }
                                }}
                                disabled={generatingIllustration || !pageIllustrations[currentPageIndex].sceneDescription}
                                data-testid="button-generate-illustration"
                              >
                                {generatingIllustration ? (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                  <Wand2 className="w-4 h-4 mr-2" />
                                )}
                                Generate Art
                              </Button>
                            </div>
                          </div>
                        )}
                        
                        {/* Perfect Spots Overlay Visualization */}
                        {pageIllustrations[currentPageIndex].placementHints && 
                         pageIllustrations[currentPageIndex].placementMode === "hybrid" && (
                          <div className="absolute inset-0 pointer-events-none">
                            {pageIllustrations[currentPageIndex].placementHints.map((hint: PlacementHint) => (
                              <div
                                key={hint.id}
                                className={`absolute border-2 rounded transition-all ${
                                  pageIllustrations[currentPageIndex].selectedHintId === hint.id
                                    ? "border-[#C8A661] bg-[#C8A661]/20"
                                    : "border-purple-400/50 bg-purple-400/10"
                                }`}
                                style={{
                                  left: `${hint.x * 100}%`,
                                  top: `${hint.y * 100}%`,
                                  width: `${hint.width * 100}%`,
                                  height: `${hint.height * 100}%`
                                }}
                              >
                                <span className="absolute -top-5 left-0 text-[10px] text-purple-300 bg-slate-900/80 px-1 rounded">
                                  {hint.label} ({Math.round(hint.confidence * 100)}%)
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        {/* Text Overlay with Real-time Preview + Typography */}
                        {pageIllustrations[currentPageIndex].pageText && pageIllustrations[currentPageIndex].textPosition !== "none" && (() => {
                          const style = pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE;
                          const textFrame = pageIllustrations[currentPageIndex].textFrame;
                          const useCustomFrame = textFrame && pageIllustrations[currentPageIndex].placementMode !== "auto";
                          
                          return (
                            <div 
                              className={`absolute transition-all duration-300 ${
                                useCustomFrame ? "" : 
                                pageIllustrations[currentPageIndex].textPosition === "top" 
                                  ? "top-0 left-0 right-0 p-4" 
                                  : pageIllustrations[currentPageIndex].textPosition === "bottom" 
                                  ? "bottom-0 left-0 right-0 p-4" 
                                  : pageIllustrations[currentPageIndex].textPosition === "left" 
                                  ? "left-0 top-0 bottom-0 w-2/5 flex items-center p-4" 
                                  : "right-0 top-0 bottom-0 w-2/5 flex items-center p-4"
                              }`}
                              style={useCustomFrame ? {
                                left: `${(textFrame?.x || 0) * 100}%`,
                                top: `${(textFrame?.y || 0) * 100}%`,
                                width: `${(textFrame?.width || 0.9) * 100}%`,
                                height: `${(textFrame?.height || 0.2) * 100}%`,
                                padding: "8px"
                              } : undefined}
                            >
                              <div 
                                className="backdrop-blur-sm rounded-lg p-4 shadow-lg h-full flex items-center justify-center"
                                style={{ backgroundColor: style.backgroundColor }}
                              >
                                <p style={{
                                  fontFamily: style.fontFamily,
                                  fontSize: `${style.fontSize}px`,
                                  fontWeight: style.fontWeight,
                                  color: style.color,
                                  textAlign: style.textAlign,
                                  lineHeight: style.lineHeight
                                }}>
                                  {pageIllustrations[currentPageIndex].pageText}
                                </p>
                              </div>
                            </div>
                          );
                        })()}
                        
                        {/* Clickable Position Indicators - Always visible for touch/mobile */}
                        <div className="absolute inset-0 pointer-events-none">
                          {["top", "bottom", "left", "right"].map((pos) => (
                            <div 
                              key={pos}
                              onClick={() => updatePage(currentPageIndex, { textPosition: pos })}
                              className={`absolute cursor-pointer pointer-events-auto transition-all ${
                                pos === "top" ? "top-2 left-1/4 right-1/4 h-7" :
                                pos === "bottom" ? "bottom-2 left-1/4 right-1/4 h-7" :
                                pos === "left" ? "left-2 top-1/4 bottom-1/4 w-7" :
                                "right-2 top-1/4 bottom-1/4 w-7"
                              } ${
                                pageIllustrations[currentPageIndex].textPosition === pos 
                                  ? "bg-[#C8A661] border-2 border-[#C8A661] shadow-lg" 
                                  : "bg-slate-800/70 hover:bg-slate-700/90 border border-slate-500/50"
                              } rounded flex items-center justify-center`}
                              data-testid={`position-indicator-${pos}`}
                            >
                              <span className={`text-[9px] font-bold uppercase ${
                                pageIllustrations[currentPageIndex].textPosition === pos 
                                  ? "text-white" 
                                  : "text-slate-200"
                              }`}>
                                {pageIllustrations[currentPageIndex].textPosition === pos ? "Text" : pos}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Quick Action Bar - Always visible */}
                      <div className="absolute bottom-2 right-2 flex gap-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 text-xs bg-white/95 hover:bg-white shadow-lg"
                          onClick={() => updatePage(currentPageIndex, { textPosition: "none" })}
                          data-testid="button-hide-text"
                        >
                          Hide Text
                        </Button>
                      </div>
                    </div>

                    {/* Page Details Editor */}
                    <Card className="bg-slate-800 border-slate-700">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-white text-lg">Page {currentPageIndex + 1} Details</CardTitle>
                          {/* Placement Mode Toggle */}
                          <div className="flex gap-1 bg-slate-700 rounded-lg p-1">
                            {(["auto", "manual", "hybrid"] as const).map((mode) => (
                              <Button
                                key={mode}
                                size="sm"
                                variant="ghost"
                                className={`h-7 px-3 text-xs capitalize ${
                                  (pageIllustrations[currentPageIndex].placementMode || "auto") === mode
                                    ? "bg-[#C8A661] text-white hover:bg-[#b89551]"
                                    : "text-slate-400 hover:text-white hover:bg-slate-600"
                                }`}
                                onClick={() => updatePage(currentPageIndex, { placementMode: mode })}
                                data-testid={`button-mode-${mode}`}
                              >
                                {mode === "auto" ? "Auto" : mode === "manual" ? "Manual" : "Hybrid"}
                              </Button>
                            ))}
                          </div>
                        </div>
                        <p className="text-slate-500 text-xs mt-1">
                          {(pageIllustrations[currentPageIndex].placementMode || "auto") === "auto" 
                            ? "AI finds perfect spots for text placement"
                            : (pageIllustrations[currentPageIndex].placementMode || "auto") === "manual"
                            ? "You control exact text position"
                            : "AI suggests, you refine"}
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label className="text-slate-400 text-sm">Scene Description (for AI)</Label>
                          <Textarea
                            value={pageIllustrations[currentPageIndex].sceneDescription}
                            onChange={(e) => updatePage(currentPageIndex, { sceneDescription: e.target.value })}
                            placeholder="Describe what should be illustrated on this page..."
                            className="mt-1 bg-slate-700 border-slate-600 text-white resize-none h-24"
                            data-testid="input-scene-description"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-400 text-sm">Page Text</Label>
                          <Textarea
                            value={pageIllustrations[currentPageIndex].pageText}
                            onChange={(e) => updatePage(currentPageIndex, { pageText: e.target.value })}
                            placeholder="The story text for this page..."
                            className="mt-1 bg-slate-700 border-slate-600 text-white resize-none h-20 font-serif"
                            data-testid="input-page-text"
                          />
                        </div>
                        
                        {/* Text Position & Typography Controls */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-slate-400 text-sm">Text Position</Label>
                            <Select 
                              value={pageIllustrations[currentPageIndex].textPosition} 
                              onValueChange={(val) => updatePage(currentPageIndex, { textPosition: val })}
                            >
                              <SelectTrigger className="mt-1 bg-slate-700 border-slate-600 text-white" data-testid="select-text-position">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="top">Top</SelectItem>
                                <SelectItem value="bottom">Bottom</SelectItem>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                                <SelectItem value="none">No Text</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-slate-400 text-sm">Find Perfect Spots</Label>
                            <Button
                              className="w-full mt-1 bg-purple-600 hover:bg-purple-700"
                              onClick={async () => {
                                const page = pageIllustrations[currentPageIndex];
                                if (!page.imageUrl) {
                                  toast({ title: "Generate illustration first", variant: "destructive" });
                                  return;
                                }
                                try {
                                  const response = await apiRequest("/api/book-studio/analyze-illustration", {
                                    method: "POST",
                                    body: JSON.stringify({
                                      imageUrl: page.imageUrl,
                                      pageText: page.pageText
                                    })
                                  });
                                  const data = await response.json();
                                  if (data.placementHints) {
                                    updatePage(currentPageIndex, { placementHints: data.placementHints });
                                    toast({ title: `Found ${data.placementHints.length} perfect spots!` });
                                  }
                                } catch (error) {
                                  toast({ title: "Analysis failed", variant: "destructive" });
                                }
                              }}
                              disabled={!pageIllustrations[currentPageIndex].imageUrl}
                              data-testid="button-find-perfect-spots"
                            >
                              <Search className="w-4 h-4 mr-2" />
                              AI Analyze
                            </Button>
                          </div>
                        </div>
                        
                        {/* Perfect Spots Preview */}
                        {pageIllustrations[currentPageIndex].placementHints && pageIllustrations[currentPageIndex].placementHints.length > 0 && (
                          <div className="bg-slate-700/50 rounded-lg p-3">
                            <Label className="text-slate-400 text-sm mb-2 block">Perfect Spots Found</Label>
                            <div className="flex flex-wrap gap-2">
                              {pageIllustrations[currentPageIndex].placementHints.map((hint: PlacementHint) => (
                                <Button
                                  key={hint.id}
                                  size="sm"
                                  variant="outline"
                                  className={`h-auto py-1 px-2 text-xs ${
                                    pageIllustrations[currentPageIndex].selectedHintId === hint.id
                                      ? "bg-[#C8A661] border-[#C8A661] text-white"
                                      : "border-slate-500 text-slate-300"
                                  }`}
                                  onClick={() => {
                                    updatePage(currentPageIndex, { 
                                      selectedHintId: hint.id,
                                      textFrame: { x: hint.x, y: hint.y, width: hint.width, height: hint.height }
                                    });
                                  }}
                                  title={hint.reason}
                                  data-testid={`hint-${hint.id}`}
                                >
                                  <span className="mr-1">{Math.round(hint.confidence * 100)}%</span>
                                  {hint.label}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Typography Controls */}
                        <div className="bg-slate-700/50 rounded-lg p-3">
                          <Label className="text-slate-400 text-sm mb-2 block">Typography</Label>
                          <div className="grid grid-cols-2 gap-2">
                            <Select 
                              value={(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE).fontFamily}
                              onValueChange={(val) => updatePage(currentPageIndex, { 
                                textStyle: { ...(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE), fontFamily: val }
                              })}
                            >
                              <SelectTrigger className="bg-slate-600 border-slate-500 text-white text-xs h-8" data-testid="select-font-family">
                                <SelectValue placeholder="Font" />
                              </SelectTrigger>
                              <SelectContent>
                                {FONT_FAMILIES.map(f => (
                                  <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select 
                              value={String((pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE).fontSize)}
                              onValueChange={(val) => updatePage(currentPageIndex, { 
                                textStyle: { ...(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE), fontSize: parseInt(val) }
                              })}
                            >
                              <SelectTrigger className="bg-slate-600 border-slate-500 text-white text-xs h-8" data-testid="select-font-size">
                                <SelectValue placeholder="Size" />
                              </SelectTrigger>
                              <SelectContent>
                                {[12, 14, 16, 18, 20, 24, 28, 32, 36].map(s => (
                                  <SelectItem key={s} value={String(s)}>{s}px</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex gap-1 mt-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className={`h-7 px-2 ${(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE).fontWeight === "bold" ? "bg-slate-600" : ""}`}
                              onClick={() => {
                                const current = pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE;
                                updatePage(currentPageIndex, { 
                                  textStyle: { ...current, fontWeight: current.fontWeight === "bold" ? "normal" : "bold" }
                                });
                              }}
                              data-testid="button-bold"
                            >
                              <Bold className="w-3 h-3 text-slate-300" />
                            </Button>
                            {(["left", "center", "right"] as const).map(align => (
                              <Button
                                key={align}
                                size="sm"
                                variant="ghost"
                                className={`h-7 px-2 ${(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE).textAlign === align ? "bg-slate-600" : ""}`}
                                onClick={() => updatePage(currentPageIndex, { 
                                  textStyle: { ...(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE), textAlign: align }
                                })}
                                data-testid={`button-align-${align}`}
                              >
                                {align === "left" ? <AlignLeft className="w-3 h-3 text-slate-300" /> : 
                                 align === "center" ? <AlignCenter className="w-3 h-3 text-slate-300" /> : 
                                 <AlignRight className="w-3 h-3 text-slate-300" />}
                              </Button>
                            ))}
                            <div className="flex-1" />
                            <Input
                              type="color"
                              value={(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE).color}
                              onChange={(e) => updatePage(currentPageIndex, { 
                                textStyle: { ...(pageIllustrations[currentPageIndex].textStyle || DEFAULT_TEXT_STYLE), color: e.target.value }
                              })}
                              className="w-7 h-7 p-0 border-0 cursor-pointer"
                              title="Text Color"
                              data-testid="input-text-color"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            className="flex-1 bg-[#C8A661] hover:bg-[#b89551]"
                            onClick={() => {
                              const page = pageIllustrations[currentPageIndex];
                              generateIllustrationMutation.mutate({
                                sceneDescription: page.sceneDescription,
                                pageText: page.pageText || "",
                                textPosition: page.textPosition || "bottom"
                              });
                            }}
                            disabled={generatingIllustration || !pageIllustrations[currentPageIndex].sceneDescription}
                            data-testid="button-regenerate-illustration"
                          >
                            {generatingIllustration ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <RefreshCw className="w-4 h-4 mr-2" />
                            )}
                            {pageIllustrations[currentPageIndex].imageUrl ? "Regenerate" : "Generate"} Illustration
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="border-slate-600 text-slate-400 hover:text-white"
                            onClick={() => {
                              if (currentPageIndex > 0) {
                                setProject(prev => {
                                  const pages = [...(prev.pageIllustrations || [])];
                                  [pages[currentPageIndex - 1], pages[currentPageIndex]] = [pages[currentPageIndex], pages[currentPageIndex - 1]];
                                  return { ...prev, pageIllustrations: pages.map((p, i) => ({ ...p, pageNumber: i + 1 })) };
                                });
                                setCurrentPageIndex(prev => prev - 1);
                              }
                            }}
                            disabled={currentPageIndex === 0}
                            data-testid="button-move-page-up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="border-slate-600 text-slate-400 hover:text-white"
                            onClick={() => {
                              if (currentPageIndex < pageIllustrations.length - 1) {
                                setProject(prev => {
                                  const pages = [...(prev.pageIllustrations || [])];
                                  [pages[currentPageIndex], pages[currentPageIndex + 1]] = [pages[currentPageIndex + 1], pages[currentPageIndex]];
                                  return { ...prev, pageIllustrations: pages.map((p, i) => ({ ...p, pageNumber: i + 1 })) };
                                });
                                setCurrentPageIndex(prev => prev + 1);
                              }
                            }}
                            disabled={currentPageIndex >= pageIllustrations.length - 1}
                            data-testid="button-move-page-down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                            onClick={() => {
                              const newIndex = Math.min(currentPageIndex, pageIllustrations.length - 2);
                              setProject(prev => {
                                const filtered = prev.pageIllustrations?.filter((_, i) => i !== currentPageIndex) || [];
                                return { ...prev, pageIllustrations: filtered.map((p, i) => ({ ...p, pageNumber: i + 1 })) };
                              });
                              setCurrentPageIndex(Math.max(0, newIndex));
                            }}
                            disabled={pageIllustrations.length <= 1}
                            data-testid="button-delete-page"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ) : currentChapter ? (
                  <div className="bg-white rounded-lg shadow-xl min-h-[800px]">
                    {/* Enterprise TipTap Toolbar */}
                    <div className="sticky top-0 z-10 bg-slate-100 border-b border-slate-300 p-2 flex flex-wrap items-center gap-1">
                      {/* Undo/Redo */}
                      <div className="flex items-center gap-0.5 pr-2 border-r border-slate-300">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => tiptapEditor?.chain().focus().undo().run()}
                              disabled={!tiptapEditor?.can().undo()}
                              data-testid="button-undo"
                            >
                              <Undo2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Undo</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => tiptapEditor?.chain().focus().redo().run()}
                              disabled={!tiptapEditor?.can().redo()}
                              data-testid="button-redo"
                            >
                              <Redo2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Redo</TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Text Formatting */}
                      <div className="flex items-center gap-0.5 pr-2 border-r border-slate-300">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('bold') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleBold().run()}
                              data-testid="button-bold"
                            >
                              <Bold className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Bold (Ctrl+B)</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('italic') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleItalic().run()}
                              data-testid="button-italic"
                            >
                              <Italic className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Italic (Ctrl+I)</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('underline') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleUnderline().run()}
                              data-testid="button-underline"
                            >
                              <UnderlineIcon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Underline (Ctrl+U)</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('strike') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleStrike().run()}
                              data-testid="button-strikethrough"
                            >
                              <Strikethrough className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Strikethrough</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('highlight') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleHighlight().run()}
                              data-testid="button-highlight"
                            >
                              <HighlighterIcon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Highlight</TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Headings */}
                      <div className="flex items-center gap-0.5 pr-2 border-r border-slate-300">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 gap-1" data-testid="button-heading-menu">
                              <Type className="h-4 w-4" />
                              <ChevronDown className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuLabel>Heading Level</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => tiptapEditor?.chain().focus().setParagraph().run()}>
                              Paragraph
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => tiptapEditor?.chain().focus().toggleHeading({ level: 1 }).run()}>
                              <Heading1 className="h-4 w-4 mr-2" /> Heading 1
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => tiptapEditor?.chain().focus().toggleHeading({ level: 2 }).run()}>
                              <Heading2 className="h-4 w-4 mr-2" /> Heading 2
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => tiptapEditor?.chain().focus().toggleHeading({ level: 3 }).run()}>
                              <Heading3 className="h-4 w-4 mr-2" /> Heading 3
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Alignment */}
                      <div className="flex items-center gap-0.5 pr-2 border-r border-slate-300">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive({ textAlign: 'left' }) ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().setTextAlign('left').run()}
                              data-testid="button-align-left"
                            >
                              <AlignLeft className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Align Left</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive({ textAlign: 'center' }) ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().setTextAlign('center').run()}
                              data-testid="button-align-center"
                            >
                              <AlignCenter className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Align Center</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive({ textAlign: 'right' }) ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().setTextAlign('right').run()}
                              data-testid="button-align-right"
                            >
                              <AlignRight className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Align Right</TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Lists */}
                      <div className="flex items-center gap-0.5 pr-2 border-r border-slate-300">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('bulletList') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleBulletList().run()}
                              data-testid="button-bullet-list"
                            >
                              <List className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Bullet List</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('orderedList') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleOrderedList().run()}
                              data-testid="button-ordered-list"
                            >
                              <ListOrdered className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Numbered List</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('blockquote') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleBlockquote().run()}
                              data-testid="button-blockquote"
                            >
                              <Quote className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Block Quote</TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Insert Elements */}
                      <div className="flex items-center gap-0.5 pr-2 border-r border-slate-300">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => tiptapEditor?.chain().focus().setHorizontalRule().run()}
                              data-testid="button-horizontal-rule"
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Horizontal Rule</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${tiptapEditor?.isActive('codeBlock') ? 'bg-slate-200' : ''}`}
                              onClick={() => tiptapEditor?.chain().focus().toggleCodeBlock().run()}
                              data-testid="button-code-block"
                            >
                              <Code className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Code Block</TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Workspace Mode Indicator */}
                      <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 gap-1"
                              data-testid="button-workspace-mode"
                            >
                              <Badge 
                                variant="outline"
                                className={`text-xs ${
                                  workspaceMode === 'manual' ? 'border-blue-500 text-blue-600' :
                                  workspaceMode === 'ai-assisted' ? 'border-purple-500 text-purple-600' :
                                  'border-[#C8A661] text-[#C8A661]'
                                }`}
                              >
                                {workspaceMode === 'manual' ? 'Manual' : 
                                 workspaceMode === 'ai-assisted' ? 'AI Mode' : 'Hybrid'}
                              </Badge>
                              <ChevronDown className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            <DropdownMenuLabel>Workspace Mode</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { setWorkspaceMode('manual'); setShowAIAssistant(false); }}>
                              <PenTool className="h-4 w-4 mr-2 text-blue-500" />
                              <div>
                                <div className="font-medium">Manual</div>
                                <div className="text-xs text-muted-foreground">Pure writing, no AI suggestions</div>
                              </div>
                              {workspaceMode === 'manual' && <CheckCircle2 className="h-4 w-4 ml-2 text-green-500" />}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setWorkspaceMode('ai-assisted'); setShowAIAssistant(true); }}>
                              <Bot className="h-4 w-4 mr-2 text-purple-500" />
                              <div>
                                <div className="font-medium">AI-Assisted</div>
                                <div className="text-xs text-muted-foreground">AI sidebar for help on demand</div>
                              </div>
                              {workspaceMode === 'ai-assisted' && <CheckCircle2 className="h-4 w-4 ml-2 text-green-500" />}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setWorkspaceMode('hybrid')}>
                              <Zap className="h-4 w-4 mr-2 text-[#C8A661]" />
                              <div>
                                <div className="font-medium">Hybrid</div>
                                <div className="text-xs text-muted-foreground">Type + AI suggestions inline</div>
                              </div>
                              {workspaceMode === 'hybrid' && <CheckCircle2 className="h-4 w-4 ml-2 text-green-500" />}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* AI Tools */}
                      <div className="flex items-center gap-1 ml-auto">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-8 gap-1 ${spellCheckEnabled ? 'text-green-600' : 'text-slate-400'}`}
                              onClick={() => setSpellCheckEnabled(!spellCheckEnabled)}
                              data-testid="button-spell-check"
                            >
                              <SpellCheck className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Spell Check {spellCheckEnabled ? 'On' : 'Off'}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 gap-1 text-indigo-500"
                              onClick={() => setShowImageDialog(true)}
                              disabled={isGeneratingImage}
                              data-testid="button-generate-image"
                            >
                              {isGeneratingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Generate AI Image</TooltipContent>
                        </Tooltip>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 gap-1 text-[#C8A661]"
                          onClick={() => setShowAIAssistant(true)}
                          data-testid="button-ai-assistant"
                        >
                          <Sparkles className="h-4 w-4" />
                          AI Assistant
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 gap-1" data-testid="button-ai-model-select">
                              <Badge 
                                variant="outline" 
                                className="h-5 text-xs"
                                style={{ borderColor: AI_MODELS.find(m => m.id === activeAIModel)?.color }}
                              >
                                {AI_MODELS.find(m => m.id === activeAIModel)?.icon}
                              </Badge>
                              <ChevronDown className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Select AI Model</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {AI_MODELS.map(model => (
                              <DropdownMenuItem
                                key={model.id}
                                onClick={() => setActiveAIModel(model.id)}
                                className="flex items-center gap-2"
                              >
                                <Badge 
                                  variant="outline" 
                                  className="h-5 w-5 text-xs justify-center"
                                  style={{ borderColor: model.color, color: model.color }}
                                >
                                  {model.icon}
                                </Badge>
                                <div className="flex-1">
                                  <div className="font-medium">{model.name}</div>
                                  <div className="text-xs text-muted-foreground">{model.description}</div>
                                </div>
                                {activeAIModel === model.id && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {/* Editor Content */}
                    <div className="p-8">
                      <h1 className="text-3xl font-serif font-bold text-gray-900 mb-8 text-center">
                        {currentChapter.title}
                      </h1>
                      {tiptapEditor && (
                        <EditorContent 
                          editor={tiptapEditor} 
                          className="min-h-[600px]"
                          data-testid="editor-content"
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[600px]">
                    <div className="text-center text-slate-400">
                      <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="text-lg">Select or create a chapter to begin writing</p>
                      <p className="text-sm mt-2 opacity-75">Or use the Illustrations tab to create a picture book</p>
                      <div className="flex gap-2 justify-center mt-4">
                        <Button 
                          className="bg-[#C8A661] hover:bg-[#b89551]"
                          onClick={addChapter}
                        >
                          <Plus className="w-4 h-4 mr-2" /> Create Chapter
                        </Button>
                        <Button 
                          variant="outline"
                          className="border-slate-600 text-white"
                          onClick={() => {
                            setSidebarTab("illustrations");
                            addPage();
                          }}
                        >
                          <ImageIcon className="w-4 h-4 mr-2" /> Create Picture Book
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            
            {/* Horizontal Page Strip - Storyboard Navigator */}
            {pageIllustrations.length > 0 && (
              <div className="h-28 border-t border-slate-700 bg-slate-900/80 flex items-center px-4 gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-slate-400 hover:text-white"
                  onClick={() => setCurrentPageIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentPageIndex === 0}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                
                <div className="flex-1 overflow-x-auto">
                  <div className="flex gap-2 py-2">
                    {pageIllustrations.map((page, idx) => (
                      <div
                        key={page.id}
                        className={`shrink-0 w-16 h-20 rounded-lg cursor-pointer transition-all ${
                          idx === currentPageIndex 
                            ? "ring-2 ring-[#C8A661] scale-105" 
                            : "ring-1 ring-slate-600 hover:ring-slate-400"
                        }`}
                        onClick={() => setCurrentPageIndex(idx)}
                        data-testid={`page-thumbnail-${idx}`}
                      >
                        {page.imageUrl ? (
                          <img 
                            src={page.imageUrl} 
                            alt={`Page ${idx + 1}`}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-800 rounded-lg flex flex-col items-center justify-center">
                            <span className="text-[10px] text-slate-500">{idx + 1}</span>
                            {page.sceneDescription && (
                              <div className="w-1 h-1 bg-[#C8A661] rounded-full mt-1" />
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      className="shrink-0 w-16 h-20 border border-dashed border-slate-600 rounded-lg text-slate-500 hover:text-white hover:border-slate-400"
                      onClick={addPage}
                      data-testid="button-add-page-strip"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-slate-400 hover:text-white"
                  onClick={() => setCurrentPageIndex(prev => Math.min(pageIllustrations.length - 1, prev + 1))}
                  disabled={currentPageIndex >= pageIllustrations.length - 1}
                  data-testid="button-next-page"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
                
                <div className="shrink-0 text-sm text-slate-400 ml-2">
                  Page {currentPageIndex + 1} / {pageIllustrations.length}
                </div>
              </div>
            )}
          </div>

          <div className="w-80 border-l border-slate-700 bg-slate-900/50 flex flex-col">
            <div className="p-4 border-b border-slate-700">
              <div className="flex items-center gap-2 text-white">
                <MessageSquare className="w-5 h-5 text-[#C8A661]" />
                <span className="font-medium">AI Assistant</span>
              </div>
            </div>
            
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {aiChat.length === 0 && (
                  <div className="text-center text-slate-500 py-8">
                    <Brain className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Ask AI for help with your book</p>
                    <div className="mt-4 space-y-2">
                      {[
                        "Generate a table of contents",
                        "Suggest chapter titles",
                        "Expand this section",
                        "Improve the tone",
                        "Add more detail here"
                      ].map((suggestion) => (
                        <Button
                          key={suggestion}
                          variant="outline"
                          size="sm"
                          className="w-full text-xs border-slate-600 text-slate-300"
                          onClick={() => {
                            setAiInput(suggestion);
                            sendAiMessage.mutate();
                          }}
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
                {aiChat.map((msg, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-[#C8A661]/20 ml-4"
                        : "bg-slate-700/50 mr-4"
                    }`}
                  >
                    <div className="text-xs text-slate-400 mb-1">
                      {msg.role === "user" ? "You" : "AI Assistant"}
                    </div>
                    <div className="text-sm text-white whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isGenerating && (
                  <div className="flex items-center gap-2 text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">AI is thinking...</span>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-slate-700">
              <div className="flex gap-2">
                <Textarea
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Ask AI for help..."
                  className="bg-slate-800 border-slate-600 text-white text-sm resize-none h-20"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendAiMessage.mutate();
                    }
                  }}
                  data-testid="input-ai-chat"
                />
              </div>
              <Button
                className="w-full mt-2 bg-[#C8A661] hover:bg-[#b89551]"
                onClick={() => sendAiMessage.mutate()}
                disabled={sendAiMessage.isPending || !aiInput.trim()}
                data-testid="button-send-ai"
              >
                {sendAiMessage.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showNewBookDialog && !project.title} onOpenChange={setShowNewBookDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#C8A661]" />
              Book Studio
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Load a saved project or start a new book. Works for any topic.
            </DialogDescription>
          </DialogHeader>
          
          {/* Tabs: Library / New Book */}
          <Tabs defaultValue="library" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-slate-800">
              <TabsTrigger value="library" data-testid="tab-library">
                <Library className="w-4 h-4 mr-2" />
                My Library
              </TabsTrigger>
              <TabsTrigger value="new" data-testid="tab-new-book">
                <FilePlus className="w-4 h-4 mr-2" />
                New Book
              </TabsTrigger>
            </TabsList>
            
            {/* Library Tab - Load saved projects */}
            <TabsContent value="library" className="space-y-3 mt-4">
              {loadingProjects ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-[#C8A661]" />
                  <span className="ml-2 text-slate-400">Loading your books...</span>
                </div>
              ) : savedProjects.length > 0 ? (
                <ScrollArea className="h-64">
                  <div className="space-y-2">
                    {savedProjects.map((saved) => (
                      <div
                        key={saved.id}
                        className="p-3 bg-slate-800 rounded-lg cursor-pointer hover:bg-slate-700 transition-colors border border-slate-700 hover:border-[#C8A661]"
                        onClick={async () => {
                          // Load full project from API
                          try {
                            const res = await fetch(`/api/book-studio/projects/${saved.id}`, {
                              credentials: 'include'
                            });
                            if (res.ok) {
                              const fullProject = await res.json();
                              setProject({
                                id: fullProject.id,
                                title: fullProject.title,
                                subtitle: fullProject.subtitle || "",
                                author: fullProject.author || "Nick Kremers",
                                description: fullProject.description || "",
                                genre: fullProject.genre || "Business & Finance",
                                targetAudience: fullProject.targetAudience || "",
                                chapters: fullProject.chapters || [],
                                createdAt: fullProject.createdAt,
                                updatedAt: fullProject.updatedAt,
                                wordCount: fullProject.wordCount || 0,
                                status: fullProject.status || "draft",
                                isIllustratedMode: fullProject.isIllustratedMode || false,
                                artStyle: fullProject.artStyle || "watercolor",
                                ageRange: fullProject.ageRange || "3-5",
                                characters: fullProject.characters || [],
                                pageIllustrations: fullProject.pageIllustrations || []
                              });
                              setShowNewBookDialog(false);
                              toast({ title: "Project loaded!", description: saved.title });
                            }
                          } catch (error) {
                            toast({ title: "Failed to load project", variant: "destructive" });
                          }
                        }}
                        data-testid={`button-load-project-${saved.id}`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-medium text-white">{saved.title}</h4>
                            <p className="text-xs text-slate-400">{saved.author}</p>
                          </div>
                          <Badge variant="outline" className="text-xs border-slate-600">
                            {saved.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                          <span>{saved.wordCount.toLocaleString()} words</span>
                          <span>{saved.genre}</span>
                          <span>Updated {new Date(saved.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <Library className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No saved books yet</p>
                  <p className="text-xs mt-1">Create your first book to get started</p>
                </div>
              )}
              
              <Button
                variant="outline"
                className="w-full border-slate-600 text-slate-300"
                onClick={async () => {
                  setLoadingProjects(true);
                  try {
                    const res = await fetch('/api/book-studio/projects', {
                      credentials: 'include'
                    });
                    if (res.ok) {
                      const projects = await res.json();
                      setSavedProjects(projects.map((p: any) => ({
                        id: p.id,
                        title: p.title,
                        author: p.author || "Unknown",
                        genre: p.genre || "General",
                        status: p.status || "draft",
                        wordCount: p.wordCount || 0,
                        updatedAt: p.updatedAt,
                        coverImage: p.coverImage
                      })));
                    }
                  } catch (error) {
                    toast({ title: "Failed to load library", variant: "destructive" });
                  } finally {
                    setLoadingProjects(false);
                  }
                }}
                data-testid="button-refresh-library"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh Library
              </Button>
            </TabsContent>
            
            {/* New Book Tab */}
            <TabsContent value="new" className="space-y-4 mt-4">
            {/* Quick Templates */}
            <div className="space-y-2">
              <Label className="text-xs text-slate-400">QUICK TEMPLATES</Label>
              <Button
                variant="outline"
                className="w-full border-[#C8A661] text-[#C8A661] hover:bg-[#C8A661]/10 justify-start"
                onClick={() => {
                  setProject(prev => ({
                    ...prev,
                    title: "The Laundromat Bible",
                    subtitle: "Three Generations' Guide to Building, Running, and Scaling a Profitable Laundry Business",
                    author: "Nick Kremers with Larry Larsen",
                    description: "This ain't your grandpa's laundry manual, but it's got his grit. Three generations of Kremers sweat—Grandpa's coin routes, Dad's Dexter fixes, my stroke comeback at 36—paired with Larry's 50+ years owning and consulting via laundromat123.com. This guide's for every hustler: single moms grinding, newbies dreaming, investors scaling.",
                    genre: "Business & Finance",
                    targetAudience: "First-time laundromat buyers, current operators looking to optimize, investors seeking to add laundromats to their portfolio, equipment distributors, and anyone rebuilding after setbacks.",
                    status: "writing"
                  }));
                  setShowNewBookDialog(false);
                  toast({ title: "The Laundromat Bible loaded!", description: "Ready to collaborate with Larry" });
                }}
                data-testid="button-load-bible"
              >
                <BookMarked className="w-4 h-4 mr-2" />
                The Laundromat Bible (Nick + Larry)
              </Button>
              
              <Button
                variant="outline"
                className="w-full border-green-500/50 text-green-400 hover:bg-green-500/10 justify-start"
                onClick={() => {
                  setProject(prev => ({
                    ...prev,
                    title: "Ultimate Stroke Recovery Bible",
                    subtitle: "From Hospital to Home: A Complete Guide to Rebuilding Your Life After Stroke",
                    author: "Nick Kremers",
                    description: "My personal journey from a devastating stroke at 36 to running a tech company. This book combines my experience with the latest rehab science, providing a comprehensive guide for stroke survivors and their caregivers.",
                    genre: "Health & Wellness",
                    targetAudience: "Stroke survivors, caregivers, family members, physical therapists, and anyone facing a major health setback.",
                    status: "writing"
                  }));
                  setShowNewBookDialog(false);
                  toast({ title: "Stroke Recovery Bible loaded!", description: "Let's help others recover" });
                }}
                data-testid="button-load-stroke"
              >
                <Heart className="w-4 h-4 mr-2" />
                Ultimate Stroke Recovery Bible
              </Button>
              
              <Button
                variant="outline"
                className="w-full border-purple-500/50 text-purple-400 hover:bg-purple-500/10 justify-start"
                onClick={() => {
                  setProject(prev => ({
                    ...prev,
                    title: "Stroked Out Sasquatch",
                    subtitle: "A Children's Picture Book About Overcoming Challenges",
                    author: "Nick Kremers",
                    description: "A heartwarming children's book about Sammy the Sasquatch who has a stroke and learns to walk, talk, and hug again with help from his forest friends. Teaches kids about resilience, patience, and supporting loved ones through tough times.",
                    genre: "Children's Picture Book",
                    targetAudience: "Children ages 3-8, families dealing with a parent's stroke, teachers and counselors.",
                    status: "planning",
                    isIllustratedMode: true,
                    artStyle: "watercolor",
                    ageRange: "3-5"
                  }));
                  setShowNewBookDialog(false);
                  setSidebarTab("illustrations");
                  toast({ title: "Stroked Out Sasquatch loaded!", description: "Illustrated book mode enabled" });
                }}
                data-testid="button-load-sasquatch"
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                Stroked Out Sasquatch (Illustrated)
              </Button>
            </div>
            
            <Separator className="bg-slate-700" />
            
            <div>
              <Label>Book Title</Label>
              <Input
                value={project.title}
                onChange={(e) => setProject(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., The Laundromat Bible"
                className="mt-1 bg-slate-800 border-slate-600"
                data-testid="dialog-input-title"
              />
            </div>
            <div>
              <Label>Subtitle (Optional)</Label>
              <Input
                value={project.subtitle}
                onChange={(e) => setProject(prev => ({ ...prev, subtitle: e.target.value }))}
                placeholder="e.g., Three Generations' Guide to a Profitable Empire"
                className="mt-1 bg-slate-800 border-slate-600"
              />
            </div>
            <div>
              <Label>Author</Label>
              <Input
                value={project.author}
                onChange={(e) => setProject(prev => ({ ...prev, author: e.target.value }))}
                className="mt-1 bg-slate-800 border-slate-600"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={project.description}
                onChange={(e) => setProject(prev => ({ ...prev, description: e.target.value }))}
                placeholder="What is your book about? Who is it for?"
                className="mt-1 bg-slate-800 border-slate-600 h-24"
                data-testid="dialog-input-description"
              />
            </div>
            <div>
              <Label>Genre</Label>
              <Select 
                value={project.genre} 
                onValueChange={(v) => {
                  setProject(prev => ({ 
                    ...prev, 
                    genre: v,
                    isIllustratedMode: v.includes("Children") || v.includes("Picture") ? true : prev.isIllustratedMode
                  }));
                }}
              >
                <SelectTrigger className="mt-1 bg-slate-800 border-slate-600" data-testid="dialog-select-genre">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENRES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            
            {/* Illustrated Book Toggle */}
            <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
              <div className="flex items-center gap-3">
                <ImageIcon className="w-5 h-5 text-[#C8A661]" />
                <div>
                  <Label className="text-sm">Illustrated Picture Book</Label>
                  <p className="text-xs text-slate-400">Create a book with AI-generated illustrations</p>
                </div>
              </div>
              <Switch
                checked={project.isIllustratedMode || false}
                onCheckedChange={(v) => setProject(prev => ({ ...prev, isIllustratedMode: v }))}
                data-testid="dialog-switch-illustrated"
              />
            </div>

            {/* Art Style (shown when illustrated mode is on) */}
            {project.isIllustratedMode && (
              <div>
                <Label>Art Style</Label>
                <Select 
                  value={project.artStyle || "watercolor"} 
                  onValueChange={(v) => setProject(prev => ({ ...prev, artStyle: v }))}
                >
                  <SelectTrigger className="mt-1 bg-slate-800 border-slate-600" data-testid="dialog-select-art-style">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ART_STYLES.map(style => (
                      <SelectItem key={style.id} value={style.id}>{style.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Age Range (shown when illustrated mode is on) */}
            {project.isIllustratedMode && (
              <div>
                <Label>Target Age Range</Label>
                <Select 
                  value={project.ageRange || "3-5"} 
                  onValueChange={(v) => setProject(prev => ({ ...prev, ageRange: v }))}
                >
                  <SelectTrigger className="mt-1 bg-slate-800 border-slate-600" data-testid="dialog-select-age-range">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AGE_RANGES.map(range => (
                      <SelectItem key={range.id} value={range.id}>{range.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              className="w-full bg-[#C8A661] hover:bg-[#b89551]"
              onClick={() => {
                setShowNewBookDialog(false);
                if (project.isIllustratedMode) {
                  setSidebarTab("illustrations");
                }
              }}
              disabled={!project.title}
              data-testid="dialog-button-create"
            >
              <FilePlus className="w-4 h-4 mr-2" />
              {project.isIllustratedMode ? "Create Picture Book" : "Create Book"}
            </Button>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showKdpExport} onOpenChange={setShowKdpExport}>
        <DialogContent className="bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Printer className="w-5 h-5 text-[#C8A661]" />
              KDP Print-Ready Export
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Export your illustrated book for Amazon Kindle Direct Publishing
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-slate-400">Trim Size</Label>
                <Select value={kdpTrimSize} onValueChange={setKdpTrimSize}>
                  <SelectTrigger className="mt-1 bg-slate-800 border-slate-600" data-testid="select-kdp-trim-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="8.5x8.5">Square (8.5" x 8.5")</SelectItem>
                    <SelectItem value="8.25x8.25">Square Alt (8.25" x 8.25")</SelectItem>
                    <SelectItem value="8x10">Portrait (8" x 10")</SelectItem>
                    <SelectItem value="6x9">Trade (6" x 9")</SelectItem>
                    <SelectItem value="7x10">Large (7" x 10")</SelectItem>
                    <SelectItem value="8.25x6">Landscape (8.25" x 6")</SelectItem>
                    <SelectItem value="5x8">Pocket (5" x 8")</SelectItem>
                    <SelectItem value="5.5x8.5">Digest (5.5" x 8.5")</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-slate-400">Font Family</Label>
                <Select value={kdpFont} onValueChange={setKdpFont}>
                  <SelectTrigger className="mt-1 bg-slate-800 border-slate-600" data-testid="select-kdp-font">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="georgia">Georgia (Classic)</SelectItem>
                    <SelectItem value="times">Times New Roman</SelectItem>
                    <SelectItem value="garamond">Garamond (Elegant)</SelectItem>
                    <SelectItem value="palatino">Palatino</SelectItem>
                    <SelectItem value="baskerville">Baskerville</SelectItem>
                    <SelectItem value="caslon">Caslon</SelectItem>
                    <SelectItem value="bookman">Bookman</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-slate-400">Page Margins</Label>
                <Select value={kdpMargins} onValueChange={setKdpMargins}>
                  <SelectTrigger className="mt-1 bg-slate-800 border-slate-600" data-testid="select-kdp-margins">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minimal">Minimal (0.5")</SelectItem>
                    <SelectItem value="standard">Standard (0.75")</SelectItem>
                    <SelectItem value="generous">Generous (1")</SelectItem>
                    <SelectItem value="gutter">Gutter-Optimized (inside 0.875")</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg mt-5">
                <div>
                  <Label className="text-xs text-slate-400">Include Bleed</Label>
                  <p className="text-[10px] text-slate-500">+0.125" on each edge</p>
                </div>
                <Switch 
                  checked={kdpBleed} 
                  onCheckedChange={setKdpBleed}
                  data-testid="switch-kdp-bleed"
                />
              </div>
            </div>
            
            <div className="bg-slate-800/50 p-4 rounded-lg space-y-2">
              <h4 className="font-semibold text-sm">Book Details</h4>
              <div className="grid grid-cols-2 gap-2 text-sm text-slate-400">
                <span>Title:</span>
                <span className="text-white">{project.title}</span>
                <span>Author:</span>
                <span className="text-white">{project.author}</span>
                <span>Pages:</span>
                <span className="text-white">{pageIllustrations.length + 3} (incl. front/back matter)</span>
                <span>Art Style:</span>
                <span className="text-white">{project.artStyle || "Watercolor"}</span>
              </div>
            </div>
            
            <div className="bg-amber-900/30 border border-amber-700/50 p-3 rounded-lg space-y-2">
              <p className="text-xs text-amber-200 font-semibold">Print to PDF Instructions:</p>
              <ol className="text-xs text-amber-200/90 list-decimal list-inside space-y-1">
                <li>Download the HTML file</li>
                <li>Open in Chrome or Firefox</li>
                <li>Press Ctrl+P (Cmd+P on Mac)</li>
                <li>Set "Destination" to "Save as PDF"</li>
                <li>Set "Paper size" to match your trim size</li>
                <li>Set "Margins" to "None"</li>
                <li>Enable "Background graphics"</li>
                <li>Save and upload to KDP</li>
              </ol>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 border-slate-600"
                onClick={() => setShowKdpExport(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-[#C8A661] hover:bg-[#b89551]"
                onClick={() => exportKdpMutation.mutate()}
                disabled={exportKdpMutation.isPending}
                data-testid="button-confirm-kdp-export"
              >
                {exportKdpMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Export for KDP
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Flipbook Preview Dialog */}
      <Dialog open={showFlipbook} onOpenChange={setShowFlipbook}>
        <DialogContent className="max-w-4xl bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#C8A661]" />
              Flipbook Preview
            </DialogTitle>
          </DialogHeader>
          <div className="relative">
            <div className="aspect-[4/3] bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg overflow-hidden shadow-2xl">
              {pageIllustrations[flipbookPageIndex]?.imageUrl ? (
                <div className="relative w-full h-full">
                  <img 
                    src={pageIllustrations[flipbookPageIndex].imageUrl}
                    alt={`Page ${flipbookPageIndex + 1}`}
                    className="w-full h-full object-contain"
                  />
                  {pageIllustrations[flipbookPageIndex].pageText && 
                   pageIllustrations[flipbookPageIndex].textPosition !== "none" && (
                    <div className={`absolute ${
                      pageIllustrations[flipbookPageIndex].textPosition === "bottom" 
                        ? "bottom-0 left-0 right-0 p-6" 
                        : "top-0 left-0 right-0 p-6"
                    }`}>
                      <div className="bg-white/95 backdrop-blur-sm rounded-lg p-4 shadow-lg">
                        <p className="text-xl font-serif text-gray-800 leading-relaxed text-center">
                          {pageIllustrations[flipbookPageIndex].pageText}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <p className="text-amber-600">Page {flipbookPageIndex + 1} - No illustration</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between mt-4">
              <Button
                variant="outline"
                onClick={() => setFlipbookPageIndex(prev => Math.max(0, prev - 1))}
                disabled={flipbookPageIndex === 0}
                data-testid="flipbook-prev"
              >
                <ChevronLeft className="w-4 h-4 mr-2" /> Previous
              </Button>
              <span className="text-slate-400">
                Page {flipbookPageIndex + 1} of {pageIllustrations.length}
              </span>
              <Button
                variant="outline"
                onClick={() => setFlipbookPageIndex(prev => Math.min(pageIllustrations.length - 1, prev + 1))}
                disabled={flipbookPageIndex >= pageIllustrations.length - 1}
                data-testid="flipbook-next"
              >
                Next <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Cover Designer Dialog */}
      <Dialog open={showCoverDesigner} onOpenChange={setShowCoverDesigner}>
        <DialogContent className="max-w-5xl bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#C8A661]" />
              Cover Designer
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Design your book cover for KDP publishing
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-6">
            {/* Cover Preview */}
            <div className="space-y-4">
              <Label className="text-slate-400">Preview</Label>
              <div className="flex gap-2 justify-center">
                {/* Back Cover */}
                <div 
                  className="w-40 h-56 rounded-l-lg shadow-xl flex flex-col p-4 text-center"
                  style={{ backgroundColor: coverSettings.backgroundColor, color: coverSettings.textColor }}
                >
                  <p className="text-[8px] flex-1 overflow-hidden">
                    {coverSettings.backBlurb || "Back cover blurb..."}
                  </p>
                  <p className="text-[7px] mt-2">{coverSettings.backAuthor}</p>
                </div>
                {/* Spine */}
                <div 
                  className="w-6 h-56 flex items-center justify-center"
                  style={{ backgroundColor: coverSettings.backgroundColor, color: coverSettings.textColor }}
                >
                  <p className="text-[6px] whitespace-nowrap transform -rotate-90">
                    {coverSettings.spineText || project.title}
                  </p>
                </div>
                {/* Front Cover */}
                <div 
                  className="w-40 h-56 rounded-r-lg shadow-xl flex flex-col items-center justify-center p-4 text-center relative overflow-hidden"
                  style={{ backgroundColor: coverSettings.backgroundColor, color: coverSettings.textColor }}
                >
                  {coverSettings.frontImageUrl && (
                    <img 
                      src={coverSettings.frontImageUrl} 
                      alt="Cover" 
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                  )}
                  <div className="relative z-10">
                    <h3 className="text-sm font-bold">{coverSettings.frontTitle || project.title}</h3>
                    <p className="text-[8px] mt-1">{coverSettings.frontSubtitle || project.subtitle}</p>
                    <p className="text-[8px] mt-4">{coverSettings.frontAuthor || project.author}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Cover Settings */}
            <div className="space-y-3">
              <div>
                <Label className="text-slate-400 text-xs">Front Title</Label>
                <Input
                  value={coverSettings.frontTitle || project.title}
                  onChange={(e) => setCoverSettings(prev => ({ ...prev, frontTitle: e.target.value }))}
                  className="mt-1 bg-slate-800 border-slate-600 text-white text-sm"
                  data-testid="input-cover-title"
                />
              </div>
              <div>
                <Label className="text-slate-400 text-xs">Subtitle</Label>
                <Input
                  value={coverSettings.frontSubtitle}
                  onChange={(e) => setCoverSettings(prev => ({ ...prev, frontSubtitle: e.target.value }))}
                  className="mt-1 bg-slate-800 border-slate-600 text-white text-sm"
                />
              </div>
              <div>
                <Label className="text-slate-400 text-xs">Author</Label>
                <Input
                  value={coverSettings.frontAuthor || project.author}
                  onChange={(e) => setCoverSettings(prev => ({ ...prev, frontAuthor: e.target.value }))}
                  className="mt-1 bg-slate-800 border-slate-600 text-white text-sm"
                />
              </div>
              <div>
                <Label className="text-slate-400 text-xs">Back Cover Blurb</Label>
                <Textarea
                  value={coverSettings.backBlurb}
                  onChange={(e) => setCoverSettings(prev => ({ ...prev, backBlurb: e.target.value }))}
                  placeholder="Brief description of your book..."
                  className="mt-1 bg-slate-800 border-slate-600 text-white text-sm resize-none h-20"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-slate-400 text-xs">Background Color</Label>
                  <Input
                    type="color"
                    value={coverSettings.backgroundColor}
                    onChange={(e) => setCoverSettings(prev => ({ ...prev, backgroundColor: e.target.value }))}
                    className="mt-1 h-8 p-1 cursor-pointer"
                  />
                </div>
                <div>
                  <Label className="text-slate-400 text-xs">Text Color</Label>
                  <Input
                    type="color"
                    value={coverSettings.textColor}
                    onChange={(e) => setCoverSettings(prev => ({ ...prev, textColor: e.target.value }))}
                    className="mt-1 h-8 p-1 cursor-pointer"
                  />
                </div>
              </div>
              <Button
                className="w-full bg-[#C8A661] hover:bg-[#b89551]"
                onClick={() => {
                  // Use first page illustration as cover image
                  if (pageIllustrations[0]?.imageUrl) {
                    setCoverSettings(prev => ({ ...prev, frontImageUrl: pageIllustrations[0].imageUrl }));
                    toast({ title: "Cover image set from first page" });
                  }
                }}
                disabled={!pageIllustrations[0]?.imageUrl}
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                Use First Page as Cover
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* KDP Preflight Checklist Dialog */}
      <Dialog open={showKdpPreflight} onOpenChange={setShowKdpPreflight}>
        <DialogContent className="max-w-2xl bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#C8A661]" />
              KDP Preflight Checklist
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Verify your book is ready for Amazon KDP publishing
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Checklist items */}
            {[
              { 
                label: "Page Count", 
                check: pageIllustrations.length >= 24 && pageIllustrations.length % 2 === 0,
                detail: `${pageIllustrations.length} pages (24+ recommended, must be even)`
              },
              { 
                label: "All Pages Have Illustrations", 
                check: pageIllustrations.every(p => !!p.imageUrl),
                detail: `${pageIllustrations.filter(p => p.imageUrl).length}/${pageIllustrations.length} complete`
              },
              { 
                label: "All Pages Have Text", 
                check: pageIllustrations.filter(p => p.textPosition !== "none").every(p => !!p.pageText),
                detail: "Story text on visible text pages"
              },
              { 
                label: "Title Set", 
                check: !!project.title,
                detail: project.title || "Missing"
              },
              { 
                label: "Author Set", 
                check: !!project.author,
                detail: project.author || "Missing"
              },
              { 
                label: "Cover Designed", 
                check: !!coverSettings.frontTitle || !!coverSettings.frontImageUrl,
                detail: coverSettings.frontTitle ? "Ready" : "Not configured"
              }
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  item.check ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"
                }`}>
                  {item.check ? <CheckCircle2 className="w-4 h-4" /> : <span className="text-xs">!</span>}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-slate-400">{item.detail}</p>
                </div>
              </div>
            ))}
            
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                className="flex-1 border-slate-600"
                onClick={() => setShowCoverDesigner(true)}
              >
                <Palette className="w-4 h-4 mr-2" />
                Design Cover
              </Button>
              <Button
                className="flex-1 bg-[#C8A661] hover:bg-[#b89551]"
                onClick={() => {
                  setShowKdpPreflight(false);
                  setShowKdpExport(true);
                }}
              >
                <Printer className="w-4 h-4 mr-2" />
                Export for KDP
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invite Collaborator Dialog */}
      <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <DialogContent className="max-w-md bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#C8A661]" />
              Invite Collaborator
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Add team members to collaborate on "{project.title || 'this book'}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-400 text-xs">Email Address</Label>
              <Input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="collaborator@email.com"
                className="mt-1 bg-slate-800 border-slate-600 text-white"
                data-testid="input-invite-email"
              />
            </div>
            <div>
              <Label className="text-slate-400 text-xs">Role</Label>
              <Select value={inviteRole} onValueChange={(v: "editor" | "reviewer") => setInviteRole(v)}>
                <SelectTrigger className="mt-1 bg-slate-800 border-slate-600 text-white" data-testid="select-invite-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="editor">Editor (can edit)</SelectItem>
                  <SelectItem value="reviewer">Reviewer (comments only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Current Team */}
            <div className="bg-slate-800/50 rounded-lg p-3">
              <Label className="text-slate-400 text-xs mb-2 block">Current Team</Label>
              <div className="space-y-2">
                {collaborators.map(collab => (
                  <div key={collab.id} className="flex items-center gap-2">
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: collab.color }}
                    >
                      {collab.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <span className="text-xs text-white flex-1">{collab.name}</span>
                    <Badge variant="outline" className="text-[10px] border-slate-600 text-slate-400">
                      {collab.role}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1 border-slate-600"
                onClick={() => setShowInviteDialog(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-[#C8A661] hover:bg-[#b89551]"
                onClick={async () => {
                  if (inviteEmail.trim() && project.id) {
                    try {
                      const res = await fetch(`/api/book-studio/projects/${project.id}/collaborators`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({
                          email: inviteEmail.trim(),
                          name: inviteEmail.split('@')[0],
                          role: inviteRole,
                          canEdit: inviteRole === 'editor',
                          canComment: true,
                          canExport: inviteRole === 'editor'
                        })
                      });
                      const data = await res.json();
                      if (res.ok) {
                        const newCollab: Collaborator = {
                          id: data.id,
                          name: data.name,
                          email: data.email,
                          role: data.role,
                          color: data.color || "#C8A661",
                          isOnline: false
                        };
                        setCollaborators(prev => [...prev, newCollab]);
                        setActivities(prev => [{
                          id: crypto.randomUUID(),
                          userId: "nick",
                          userName: "Nick Kremers",
                          action: "join",
                          target: newCollab.name,
                          timestamp: new Date().toISOString(),
                          details: `Invited as ${inviteRole}`
                        }, ...prev]);
                        toast({ title: `Invitation sent to ${inviteEmail}`, description: "Email notification sent" });
                        setInviteEmail("");
                        setShowInviteDialog(false);
                      } else {
                        toast({ title: "Failed to invite", description: data.error || "Could not send invite", variant: "destructive" });
                      }
                    } catch (err) {
                      toast({ title: "Error", description: "Failed to send invitation", variant: "destructive" });
                    }
                  }
                }}
                disabled={!inviteEmail.trim()}
                data-testid="button-send-invite"
              >
                <Send className="w-4 h-4 mr-2" />
                Send Invite
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Image Generation Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="max-w-md bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-indigo-400" />
              Generate AI Illustration
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Create an AI-generated image for your chapter
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-400 text-xs">Image Description</Label>
              <Textarea
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Describe the image you want to generate... (e.g., 'A cozy laundromat interior with vintage machines and warm lighting')"
                className="mt-1 bg-slate-800 border-slate-600 text-white min-h-[100px]"
                data-testid="input-image-prompt"
              />
            </div>
            <div className="text-xs text-slate-500">
              Uses DALL-E 3 for high-quality professional illustrations. The image will be inserted at your cursor position.
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 border-slate-600"
                onClick={() => setShowImageDialog(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                onClick={async () => {
                  if (!imagePrompt.trim()) {
                    toast({ title: "Please enter an image description", variant: "destructive" });
                    return;
                  }
                  setIsGeneratingImage(true);
                  try {
                    const chapterTitle = currentChapter?.title || project.title;
                    const res = await fetch('/api/book-studio/generate/chapter-illustration', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      credentials: 'include',
                      body: JSON.stringify({
                        chapterTitle,
                        chapterContent: editorContent.replace(/<[^>]*>/g, ' ').slice(0, 500),
                        bookGenre: project.genre,
                        artStyle: project.artStyle || 'professional',
                        customPrompt: imagePrompt
                      })
                    });
                    const data = await res.json();
                    if (data.imageUrl && tiptapEditor) {
                      tiptapEditor.chain().focus().setImage({ src: data.imageUrl, alt: imagePrompt }).run();
                      toast({ title: "Image Generated", description: "Illustration inserted into your chapter" });
                      setShowImageDialog(false);
                      setImagePrompt("");
                    } else {
                      toast({ title: "Generation Failed", description: data.error || "Could not generate image", variant: "destructive" });
                    }
                  } catch (err: any) {
                    toast({ title: "Error", description: err.message || "Failed to generate image", variant: "destructive" });
                  } finally {
                    setIsGeneratingImage(false);
                  }
                }}
                disabled={isGeneratingImage || !imagePrompt.trim()}
                data-testid="button-generate-image-confirm"
              >
                {isGeneratingImage ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Image
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Writing Assistant Dialog - Admin Only with Cost-Optimized AI Tiers */}
      <Dialog open={showAIAssistant} onOpenChange={setShowAIAssistant}>
        <DialogContent className="max-w-4xl h-[80vh] bg-slate-900 text-white border-slate-700 flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-5 h-5 text-[#C8A661]" />
              AI Writing Assistant
              {/* Current Model Badge with Cost Tier */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="ml-2 border-slate-600 gap-2">
                    <div 
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: AI_MODELS.find(m => m.id === activeAIModel)?.color }}
                    >
                      {AI_MODELS.find(m => m.id === activeAIModel)?.icon}
                    </div>
                    <span className="text-xs">{AI_MODELS.find(m => m.id === activeAIModel)?.name}</span>
                    <Badge 
                      variant="outline" 
                      className={`text-[10px] px-1 ${getCostTierColor(AI_MODELS.find(m => m.id === activeAIModel)?.costTier || "budget")}`}
                    >
                      {getCostTierLabel(AI_MODELS.find(m => m.id === activeAIModel)?.costTier || "budget")}
                    </Badge>
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-72 bg-slate-800 border-slate-700">
                  <DropdownMenuLabel className="text-slate-400 text-xs">
                    Cost-Optimized AI Selection
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-slate-700" />
                  
                  {/* Budget Tier */}
                  <DropdownMenuLabel className="text-green-400 text-xs flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    Budget AI (Daily Use)
                  </DropdownMenuLabel>
                  {AI_MODELS.filter(m => m.costTier === "budget").map(model => (
                    <DropdownMenuItem
                      key={model.id}
                      onClick={() => setActiveAIModel(model.id)}
                      className={`cursor-pointer ${activeAIModel === model.id ? "bg-slate-700" : ""}`}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div 
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: model.color }}
                        >
                          {model.icon}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-white flex items-center gap-2">
                            {model.name}
                            {model.isDefault && (
                              <Badge variant="outline" className="text-[10px] px-1 bg-green-500/20 text-green-400 border-green-500/30">
                                Default
                              </Badge>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">{model.description}</div>
                        </div>
                        <div className="text-[10px] text-slate-500">{model.costPerToken}</div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                  
                  <DropdownMenuSeparator className="bg-slate-700" />
                  
                  {/* Premium Tier */}
                  <DropdownMenuLabel className="text-amber-400 text-xs flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Premium AI (Polish & Perfect)
                  </DropdownMenuLabel>
                  {AI_MODELS.filter(m => m.costTier === "premium").map(model => (
                    <DropdownMenuItem
                      key={model.id}
                      onClick={() => setActiveAIModel(model.id)}
                      className={`cursor-pointer ${activeAIModel === model.id ? "bg-slate-700" : ""}`}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div 
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: model.color }}
                        >
                          {model.icon}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-white">{model.name}</div>
                          <div className="text-[10px] text-slate-400">{model.description}</div>
                        </div>
                        <div className="text-[10px] text-slate-500">{model.costPerToken}</div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                  
                  <DropdownMenuSeparator className="bg-slate-700" />
                  
                  {/* Research Tier */}
                  <DropdownMenuLabel className="text-blue-400 text-xs flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Research AI (Facts & Citations)
                  </DropdownMenuLabel>
                  {AI_MODELS.filter(m => m.costTier === "research").map(model => (
                    <DropdownMenuItem
                      key={model.id}
                      onClick={() => setActiveAIModel(model.id)}
                      className={`cursor-pointer ${activeAIModel === model.id ? "bg-slate-700" : ""}`}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div 
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: model.color }}
                        >
                          {model.icon}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-white">{model.name}</div>
                          <div className="text-[10px] text-slate-400">{model.description}</div>
                        </div>
                        <div className="text-[10px] text-slate-500">{model.costPerToken}</div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Smart cost optimization: Budget AI for chat/drafts, Premium AI for polish. Admin only.
            </DialogDescription>
          </DialogHeader>
          
          {/* Mode Selector with Auto-Routing Indicator */}
          <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-700">
            {[
              { id: "chat", label: "Chat", icon: MessageCircle, desc: "Conversational writing help", tier: "budget" as CostTier },
              { id: "generate", label: "Generate", icon: Wand2, desc: "Create new content", tier: "budget" as CostTier },
              { id: "analyze", label: "Analyze", icon: Search, desc: "Review and improve", tier: "budget" as CostTier },
              { id: "polish", label: "Polish", icon: WandSparkles, desc: "Perfect your prose", tier: "premium" as CostTier }
            ].map(mode => (
              <Tooltip key={mode.id}>
                <TooltipTrigger asChild>
                  <Button
                    variant={aiAssistantMode === mode.id ? "default" : "outline"}
                    size="sm"
                    className={`${aiAssistantMode === mode.id ? "bg-[#C8A661] text-white" : "border-slate-600"} gap-1`}
                    onClick={() => {
                      setAIAssistantMode(mode.id as typeof aiAssistantMode);
                      // Auto-route to optimal model for mode
                      const optimalModel = getOptimalModel(mode.id as TaskType);
                      setActiveAIModel(optimalModel);
                    }}
                    data-testid={`button-ai-mode-${mode.id}`}
                  >
                    <mode.icon className="h-4 w-4" />
                    {mode.label}
                    <span className={`w-2 h-2 rounded-full ${mode.tier === "premium" ? "bg-amber-500" : "bg-green-500"}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 text-white border-slate-700">
                  <p>{mode.desc}</p>
                  <p className="text-xs text-slate-400">
                    Uses {mode.tier === "premium" ? "Premium AI (Claude)" : "Budget AI (Gemini Flash)"}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>

          {/* Chat Messages Area */}
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4 py-4">
              {aiChat.length === 0 ? (
                <div className="text-center text-slate-500 py-8">
                  <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">How can I help with your writing today?</p>
                  <p className="text-sm mt-2">I have context about "{project.title || 'your book'}" and can help with:</p>
                  <div className="flex flex-wrap gap-2 justify-center mt-4">
                    {[
                      "Expand this section",
                      "Improve flow",
                      "Add more detail",
                      "Simplify language",
                      "Generate chapter outline",
                      "Check consistency"
                    ].map(suggestion => (
                      <Button
                        key={suggestion}
                        variant="outline"
                        size="sm"
                        className="border-slate-600 text-slate-300"
                        onClick={() => setAiInput(suggestion)}
                      >
                        {suggestion}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                aiChat.map((msg, idx) => (
                  <div 
                    key={idx} 
                    className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ backgroundColor: AI_MODELS.find(m => m.id === activeAIModel)?.color }}
                      >
                        {AI_MODELS.find(m => m.id === activeAIModel)?.icon}
                      </div>
                    )}
                    <div 
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        msg.role === 'user' 
                          ? 'bg-[#C8A661] text-white' 
                          : 'bg-slate-800 text-slate-100'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      <p className="text-[10px] opacity-60 mt-1">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    {msg.role === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-bold shrink-0">
                        You
                      </div>
                    )}
                  </div>
                ))
              )}
              {aiIsThinking && (
                <div className="flex gap-3">
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ backgroundColor: AI_MODELS.find(m => m.id === activeAIModel)?.color }}
                  >
                    {AI_MODELS.find(m => m.id === activeAIModel)?.icon}
                  </div>
                  <div className="bg-slate-800 rounded-lg px-4 py-2 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-slate-400">Thinking...</span>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Context Info */}
          <div className="bg-slate-800/50 rounded-lg p-2 text-xs text-slate-400 flex items-center gap-4">
            <div className="flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              <span>{project.title || "Untitled"}</span>
            </div>
            {currentChapter && (
              <div className="flex items-center gap-1">
                <FileText className="w-3 h-3" />
                <span>{currentChapter.title}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <History className="w-3 h-3" />
              <span>{aiChat.length} messages in memory</span>
            </div>
          </div>

          {/* Input Area */}
          <div className="flex gap-2 pt-2">
            <Textarea
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder={
                aiAssistantMode === 'chat' ? "Ask me anything about your writing..." :
                aiAssistantMode === 'generate' ? "Describe what content to generate..." :
                aiAssistantMode === 'analyze' ? "Paste text to analyze or ask for review..." :
                "Paste text to polish and improve..."
              }
              className="flex-1 bg-slate-800 border-slate-600 text-white resize-none"
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (aiInput.trim()) {
                    const userMessage: AIMessage = {
                      role: 'user',
                      content: aiInput,
                      timestamp: new Date().toISOString()
                    };
                    setAiChat(prev => [...prev, userMessage]);
                    setAiInput('');
                    setAIIsThinking(true);
                    
                    // Simulate AI response (will be replaced with real API call)
                    setTimeout(() => {
                      const aiResponse: AIMessage = {
                        role: 'assistant',
                        content: `I understand you're working on "${project.title || 'your book'}". ${
                          aiAssistantMode === 'generate' ? "Here's generated content based on your request:\n\n[Generated content would appear here]" :
                          aiAssistantMode === 'analyze' ? "Here's my analysis:\n\n[Analysis would appear here]" :
                          aiAssistantMode === 'polish' ? "Here's the polished version:\n\n[Polished content would appear here]" :
                          "How can I help you further with this?"
                        }`,
                        timestamp: new Date().toISOString()
                      };
                      setAiChat(prev => [...prev, aiResponse]);
                      setAIIsThinking(false);
                    }, 1500);
                  }
                }
              }}
              data-testid="input-ai-chat"
            />
            <div className="flex flex-col gap-1">
              <Button 
                className="bg-[#C8A661] hover:bg-[#b89551]"
                disabled={!aiInput.trim() || aiIsThinking}
                onClick={() => {
                  if (aiInput.trim()) {
                    const userMessage: AIMessage = {
                      role: 'user',
                      content: aiInput,
                      timestamp: new Date().toISOString()
                    };
                    setAiChat(prev => [...prev, userMessage]);
                    setAiInput('');
                    setAIIsThinking(true);
                    
                    setTimeout(() => {
                      const aiResponse: AIMessage = {
                        role: 'assistant',
                        content: `Working on "${project.title || 'your book'}"...`,
                        timestamp: new Date().toISOString()
                      };
                      setAiChat(prev => [...prev, aiResponse]);
                      setAIIsThinking(false);
                    }, 1500);
                  }
                }}
                data-testid="button-send-ai"
              >
                <Send className="w-4 h-4" />
              </Button>
              {currentChapter && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon"
                      className="border-slate-600"
                      onClick={() => {
                        const text = tiptapEditor?.getText() || '';
                        setAiInput(`Please analyze and improve this text:\n\n${text.substring(0, 500)}...`);
                      }}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Insert current chapter text</TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manuscript Upload Dialog */}
      <Dialog open={showManuscriptUpload} onOpenChange={setShowManuscriptUpload}>
        <DialogContent className="max-w-2xl bg-slate-900 text-white border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileUp className="w-5 h-5 text-[#C8A661]" />
              Import Manuscript
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Upload your existing manuscript for AI analysis and import
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Upload Zone */}
            <div 
              className="border-2 border-dashed border-slate-600 rounded-lg p-8 text-center cursor-pointer hover:border-[#C8A661] transition-colors"
              onClick={() => manuscriptInputRef.current?.click()}
            >
              <input
                ref={manuscriptInputRef}
                type="file"
                accept=".docx,.md,.txt,.pdf"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setIsAnalyzingManuscript(true);
                    toast({ title: "Analyzing manuscript...", description: `${file.name} (${(file.size / 1024).toFixed(0)}KB)` });
                    
                    try {
                      // Upload and analyze via API (uses cost-optimized Gemini Flash)
                      const formData = new FormData();
                      formData.append('file', file);
                      
                      const response = await fetch('/api/book-studio/manuscript/analyze', {
                        method: 'POST',
                        body: formData,
                        credentials: 'include'
                      });
                      
                      if (!response.ok) {
                        const error = await response.json();
                        throw new Error(error.error || 'Failed to analyze manuscript');
                      }
                      
                      const analysis = await response.json();
                      
                      setManuscriptAnalysis({
                        wordCount: analysis.wordCount,
                        chapterCount: analysis.chapterCount,
                        estimatedReadTime: analysis.estimatedReadTime,
                        suggestedGenre: analysis.suggestedGenre,
                        keyThemes: analysis.keyThemes || [],
                        writingStyleAnalysis: analysis.writingStyleAnalysis,
                        improvementSuggestions: analysis.improvementSuggestions || [],
                        chapters: analysis.chapters || []
                      });
                      
                      toast({ 
                        title: "Analysis complete!", 
                        description: `${analysis.wordCount.toLocaleString()} words in ${analysis.chapterCount} chapters` 
                      });
                    } catch (error: any) {
                      toast({ 
                        title: "Analysis failed", 
                        description: error.message || "Failed to analyze manuscript",
                        variant: "destructive"
                      });
                    } finally {
                      setIsAnalyzingManuscript(false);
                    }
                  }
                }}
                data-testid="input-manuscript-upload"
              />
              <Upload className="w-12 h-12 mx-auto mb-4 text-slate-400" />
              <p className="text-lg text-white">Drop your manuscript here</p>
              <p className="text-sm text-slate-400 mt-2">Supports DOCX, Markdown, TXT, and PDF</p>
            </div>

            {/* Analysis Results */}
            {isAnalyzingManuscript && (
              <div className="bg-slate-800/50 rounded-lg p-4 flex items-center gap-4">
                <Loader2 className="w-6 h-6 animate-spin text-[#C8A661]" />
                <div>
                  <p className="font-medium">Analyzing your manuscript...</p>
                  <p className="text-sm text-slate-400">This may take a moment for larger files</p>
                </div>
              </div>
            )}

            {manuscriptAnalysis && !isAnalyzingManuscript && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-[#C8A661]">{manuscriptAnalysis.wordCount.toLocaleString()}</p>
                    <p className="text-xs text-slate-400">Words</p>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-[#C8A661]">{manuscriptAnalysis.chapterCount}</p>
                    <p className="text-xs text-slate-400">Chapters</p>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-[#C8A661]">{manuscriptAnalysis.estimatedReadTime}</p>
                    <p className="text-xs text-slate-400">Read Time</p>
                  </div>
                </div>

                <div className="bg-slate-800/50 rounded-lg p-4">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <BookCheck className="w-4 h-4 text-green-400" />
                    AI Analysis
                  </h4>
                  <p className="text-sm text-slate-300 mb-3">{manuscriptAnalysis.writingStyleAnalysis}</p>
                  
                  <h5 className="text-sm font-medium mb-1 text-slate-400">Improvement Suggestions:</h5>
                  <ul className="text-sm space-y-1">
                    {manuscriptAnalysis.improvementSuggestions.map((suggestion, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-300">
                        <Lightbulb className="w-3 h-3 mt-1 text-amber-400 shrink-0" />
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    className="flex-1 border-slate-600"
                    onClick={() => {
                      setManuscriptAnalysis(null);
                    }}
                  >
                    Upload Different File
                  </Button>
                  <Button 
                    className="flex-1 bg-[#C8A661] hover:bg-[#b89551]"
                    onClick={() => {
                      if (manuscriptAnalysis) {
                        // Import chapters into project
                        const newChapters = manuscriptAnalysis.chapters.map((ch, idx) => ({
                          id: crypto.randomUUID(),
                          title: ch.title,
                          content: ch.content,
                          wordCount: ch.wordCount,
                          status: "draft" as const,
                          images: []
                        }));
                        setProject(prev => ({
                          ...prev,
                          chapters: [...prev.chapters, ...newChapters],
                          wordCount: prev.wordCount + manuscriptAnalysis.wordCount
                        }));
                        toast({ title: "Manuscript imported!", description: `${newChapters.length} chapters added` });
                        setShowManuscriptUpload(false);
                        setManuscriptAnalysis(null);
                      }
                    }}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Import to Project
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AuthGuard>
  );
}
