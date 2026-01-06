import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Mail, Send, Users, Plus, CheckCircle, Clock, Image, Upload, 
  Download, FileText, Eye, Trash2, Copy, Save, X, Bold, Italic, 
  Link as LinkIcon, List, Heading1, Heading2, AlignLeft, AlignCenter
} from "lucide-react";

interface Subscriber {
  id: string;
  email: string;
  firstName: string | null;
  status: string;
  source: string | null;
  subscribedAt: string;
}

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  htmlContent: string;
  createdAt: string;
}

interface UploadedImage {
  url: string;
  filename: string;
}

export default function AdminNewsletter() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  
  // State
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("subscribers");
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  const [formData, setFormData] = useState({
    subject: "",
    htmlContent: "",
    textContent: "",
  });

  // Saved templates (localStorage for now)
  const [templates, setTemplates] = useState<EmailTemplate[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('newsletter-templates') || '[]');
    } catch {
      return [];
    }
  });

  const saveTemplates = (newTemplates: EmailTemplate[]) => {
    setTemplates(newTemplates);
    localStorage.setItem('newsletter-templates', JSON.stringify(newTemplates));
  };

  // Queries
  const { data: subscribers = [], isLoading } = useQuery<Subscriber[]>({
    queryKey: ['/api/newsletter/subscribers'],
    enabled: isAuthenticated && user?.isAdmin,
  });

  // Mutations
  const sendNewsletterMutation = useMutation({
    mutationFn: async (data: { subject: string; content: string; htmlContent?: string }) => {
      const response = await apiRequest("POST", "/api/newsletter/send", {
        subject: data.subject,
        content: data.content,
        htmlContent: data.htmlContent,
      });
      return response.json();
    },
    onSuccess: () => {
      setIsComposeOpen(false);
      setFormData({ subject: "", htmlContent: "", textContent: "" });
      setUploadedImages([]);
      toast({ title: "Newsletter sent!", description: `Sent to ${activeSubscribers.length} subscribers` });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const importSubscribersMutation = useMutation({
    mutationFn: async (subscribers: { email: string; firstName?: string }[]) => {
      const response = await apiRequest("POST", "/api/admin/newsletter/subscribers/import", { subscribers });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/newsletter/subscribers'] });
      toast({ 
        title: "Import Complete", 
        description: `Imported ${data.imported} subscribers, skipped ${data.skipped} duplicates` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Import Failed", description: error.message, variant: "destructive" });
    },
  });

  // Computed
  const activeSubscribers = subscribers.filter(s => s.status === 'active');
  const unsubscribedCount = subscribers.filter(s => s.status === 'unsubscribed').length;

  // Handlers
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/admin/newsletter/upload-image', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      const data = await response.json();
      setUploadedImages(prev => [...prev, { url: data.url, filename: data.filename }]);
      
      // Insert image tag at cursor or end
      const imageTag = `<img src="${data.url}" alt="${data.filename}" style="max-width: 100%; height: auto;" />`;
      setFormData(prev => ({
        ...prev,
        htmlContent: prev.htmlContent + '\n' + imageTag + '\n'
      }));
      
      toast({ title: "Image uploaded", description: "Image added to your newsletter" });
    } catch (error: any) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        toast({ title: "Invalid CSV", description: "File must have headers and data", variant: "destructive" });
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      const emailIdx = headers.findIndex(h => h.includes('email'));
      const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('first'));
      
      if (emailIdx === -1) {
        toast({ title: "Invalid CSV", description: "Must have an 'email' column", variant: "destructive" });
        return;
      }

      const subscribers = lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/"/g, ''));
        return {
          email: cols[emailIdx] || '',
          firstName: nameIdx >= 0 ? cols[nameIdx] : undefined,
        };
      }).filter(s => s.email && s.email.includes('@'));

      if (subscribers.length === 0) {
        toast({ title: "No valid emails", description: "No valid email addresses found", variant: "destructive" });
        return;
      }

      importSubscribersMutation.mutate(subscribers);
    };
    reader.readAsText(file);
    
    if (csvInputRef.current) csvInputRef.current.value = '';
  };

  const handleExportCSV = () => {
    window.location.href = '/api/admin/newsletter/subscribers/export';
  };

  const handleSaveTemplate = () => {
    if (!formData.subject) {
      toast({ title: "Error", description: "Subject is required", variant: "destructive" });
      return;
    }

    const newTemplate: EmailTemplate = {
      id: Date.now().toString(),
      name: formData.subject,
      subject: formData.subject,
      htmlContent: formData.htmlContent,
      createdAt: new Date().toISOString(),
    };

    saveTemplates([...templates, newTemplate]);
    toast({ title: "Template saved", description: "You can reuse this template later" });
  };

  const handleLoadTemplate = (template: EmailTemplate) => {
    setFormData({
      subject: template.subject,
      htmlContent: template.htmlContent,
      textContent: "",
    });
    toast({ title: "Template loaded" });
  };

  const handleDeleteTemplate = (id: string) => {
    saveTemplates(templates.filter(t => t.id !== id));
    toast({ title: "Template deleted" });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject || !formData.htmlContent) {
      toast({ title: "Error", description: "Subject and content are required", variant: "destructive" });
      return;
    }
    
    if (confirm(`Send newsletter to ${activeSubscribers.length} subscribers?`)) {
      // Strip HTML for text fallback
      const textContent = formData.htmlContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      sendNewsletterMutation.mutate({
        subject: formData.subject,
        content: textContent,
        htmlContent: formData.htmlContent,
      });
    }
  };

  const insertFormatting = (tag: string, wrapper?: string) => {
    const selection = window.getSelection()?.toString() || 'text';
    let insertion = '';
    
    switch (tag) {
      case 'bold':
        insertion = `<strong>${selection}</strong>`;
        break;
      case 'italic':
        insertion = `<em>${selection}</em>`;
        break;
      case 'h1':
        insertion = `<h1 style="margin: 20px 0; font-size: 28px;">${selection}</h1>`;
        break;
      case 'h2':
        insertion = `<h2 style="margin: 16px 0; font-size: 22px;">${selection}</h2>`;
        break;
      case 'link':
        const url = prompt('Enter URL:');
        if (url) insertion = `<a href="${url}" style="color: #C8A661;">${selection}</a>`;
        break;
      case 'list':
        insertion = `<ul style="margin: 16px 0; padding-left: 20px;"><li>${selection}</li></ul>`;
        break;
      case 'center':
        insertion = `<div style="text-align: center;">${selection}</div>`;
        break;
      case 'button':
        const btnUrl = prompt('Enter button URL:');
        if (btnUrl) insertion = `<a href="${btnUrl}" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Call to Action</a>`;
        break;
    }
    
    if (insertion) {
      setFormData(prev => ({
        ...prev,
        htmlContent: prev.htmlContent + insertion
      }));
    }
  };

  if (authLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation('/');
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Newsletter Command Center</h1>
          <p className="text-muted-foreground">Create, manage, and send professional newsletters</p>
        </div>
        <Button size="lg" onClick={() => setIsComposeOpen(true)} data-testid="button-compose-newsletter">
          <Mail className="w-4 h-4 mr-2" />
          Compose Newsletter
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Subscribers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subscribers.length}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{activeSubscribers.length}</div>
            <p className="text-xs text-muted-foreground">Can receive emails</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unsubscribed</CardTitle>
            <X className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{unsubscribedCount}</div>
            <p className="text-xs text-muted-foreground">Opted out</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Templates</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{templates.length}</div>
            <p className="text-xs text-muted-foreground">Saved templates</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="import-export">Import / Export</TabsTrigger>
        </TabsList>

        {/* Subscribers Tab */}
        <TabsContent value="subscribers">
          <Card>
            <CardHeader>
              <CardTitle>Subscriber List</CardTitle>
              <CardDescription>
                {subscribers.length} total subscribers · {activeSubscribers.length} active
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-12 bg-muted rounded animate-pulse" />
                  ))}
                </div>
              ) : subscribers.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="w-16 h-16 mx-auto mb-4" />
                  <p className="mb-4">No subscribers yet</p>
                  <Button variant="outline" onClick={() => setActiveTab("import-export")}>
                    <Upload className="w-4 h-4 mr-2" />
                    Import Subscribers
                  </Button>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {subscribers.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between p-3 rounded-md border hover:bg-muted/50"
                        data-testid={`subscriber-${sub.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{sub.email}</div>
                          <div className="text-sm text-muted-foreground">
                            {sub.firstName && `${sub.firstName} · `}
                            {new Date(sub.subscribedAt).toLocaleDateString()}
                            {sub.source && ` · ${sub.source}`}
                          </div>
                        </div>
                        <Badge variant={sub.status === 'active' ? 'default' : 'secondary'}>
                          {sub.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Saved Templates</CardTitle>
              <CardDescription>Reuse your best-performing newsletter designs</CardDescription>
            </CardHeader>
            <CardContent>
              {templates.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="w-16 h-16 mx-auto mb-4" />
                  <p className="mb-4">No templates saved yet</p>
                  <Button variant="outline" onClick={() => setIsComposeOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Template
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center justify-between p-4 rounded-md border"
                    >
                      <div className="flex-1">
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-muted-foreground">
                          Created {new Date(template.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleLoadTemplate(template)}>
                          <Copy className="w-4 h-4 mr-1" />
                          Use
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteTemplate(template.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Import/Export Tab */}
        <TabsContent value="import-export">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Import Subscribers
                </CardTitle>
                <CardDescription>Upload a CSV file with email addresses</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Your CSV should have an "email" column. Optional: include "firstName" or "name" column.
                </p>
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleCSVImport}
                    className="hidden"
                    data-testid="input-csv-upload"
                  />
                  <Button 
                    variant="outline" 
                    onClick={() => csvInputRef.current?.click()}
                    disabled={importSubscribersMutation.isPending}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {importSubscribersMutation.isPending ? 'Importing...' : 'Choose CSV File'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="w-5 h-5" />
                  Export Subscribers
                </CardTitle>
                <CardDescription>Download all subscribers as CSV</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Export your complete subscriber list including email, name, status, and subscription date.
                </p>
                <Button onClick={handleExportCSV} className="w-full" data-testid="button-export-csv">
                  <Download className="w-4 h-4 mr-2" />
                  Download CSV ({subscribers.length} subscribers)
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Compose Dialog */}
      <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Compose Newsletter</DialogTitle>
            <DialogDescription>
              Create and send to {activeSubscribers.length} active subscribers
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSend} className="flex-1 overflow-y-auto space-y-4">
            {/* Subject */}
            <div className="space-y-2">
              <Label htmlFor="subject">Subject Line *</Label>
              <Input
                id="subject"
                value={formData.subject}
                onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="Your newsletter subject..."
                required
                data-testid="input-subject"
              />
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap gap-1 p-2 border rounded-md bg-muted/50">
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('bold')} title="Bold">
                <Bold className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('italic')} title="Italic">
                <Italic className="w-4 h-4" />
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('h1')} title="Heading 1">
                <Heading1 className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('h2')} title="Heading 2">
                <Heading2 className="w-4 h-4" />
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('link')} title="Insert Link">
                <LinkIcon className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('list')} title="Bullet List">
                <List className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => insertFormatting('center')} title="Center">
                <AlignCenter className="w-4 h-4" />
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <Button 
                type="button" 
                size="sm" 
                variant="ghost" 
                onClick={() => insertFormatting('button')}
                className="text-xs"
              >
                + CTA Button
              </Button>
              <div className="flex-1" />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button 
                type="button" 
                size="sm" 
                variant="outline" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <Image className="w-4 h-4 mr-1" />
                {isUploading ? 'Uploading...' : 'Add Image'}
              </Button>
            </div>

            {/* HTML Content Editor */}
            <div className="space-y-2">
              <Label htmlFor="htmlContent">Email Content (HTML)</Label>
              <Textarea
                id="htmlContent"
                value={formData.htmlContent}
                onChange={(e) => setFormData(prev => ({ ...prev, htmlContent: e.target.value }))}
                placeholder="<h1>Welcome!</h1>
<p>Start typing your newsletter content here...</p>
<p>Use the toolbar above to format text, add images, and insert call-to-action buttons.</p>"
                className="min-h-[300px] font-mono text-sm"
                required
                data-testid="input-content"
              />
            </div>

            {/* Uploaded Images Preview */}
            {uploadedImages.length > 0 && (
              <div className="space-y-2">
                <Label>Uploaded Images</Label>
                <div className="flex flex-wrap gap-2">
                  {uploadedImages.map((img, idx) => (
                    <div key={idx} className="relative group">
                      <img src={img.url} alt={img.filename} className="w-20 h-20 object-cover rounded border" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="text-white h-8 w-8"
                          onClick={() => {
                            navigator.clipboard.writeText(img.url);
                            toast({ title: "URL copied!" });
                          }}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter className="flex-wrap gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={handleSaveTemplate}>
                <Save className="w-4 h-4 mr-2" />
                Save as Template
              </Button>
              <Button type="button" variant="outline" onClick={() => setIsPreviewOpen(true)}>
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
              <Button 
                type="submit" 
                disabled={sendNewsletterMutation.isPending || !formData.subject || !formData.htmlContent}
                data-testid="button-send-newsletter"
              >
                <Send className="w-4 h-4 mr-2" />
                {sendNewsletterMutation.isPending ? 'Sending...' : `Send to ${activeSubscribers.length} subscribers`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Email Preview</DialogTitle>
            <DialogDescription>How your newsletter will appear to subscribers</DialogDescription>
          </DialogHeader>
          
          <div className="border rounded-lg p-6 bg-white">
            <div className="text-sm text-muted-foreground mb-2">Subject: {formData.subject || '(No subject)'}</div>
            <Separator className="my-4" />
            <div 
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: formData.htmlContent || '<p>No content yet</p>' }}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>
              Close Preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
