import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ShieldCheck, ShieldX, Eye, CheckCircle } from 'lucide-react';

type ProviderRow = {
  id: string;
  user_id: string;
  company_name: string;
  city: string;
  state_province: string;
  verification_status: string;
  verification_documents: any;
  rejection_reason: string | null;
  created_at: string;
  kind: 'supplier' | 'service_provider';
};

type SupportRequest = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  request_type: string;
  status: string;
  created_at: string;
};

const STATUSES = ['pending', 'submitted', 'under_review', 'approved', 'rejected', 'suspended'];

const AdminDashboard = () => {
  const { isAdmin, loading: roleLoading } = useIsAdmin();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<ProviderRow[]>([]);
  const [filter, setFilter] = useState<string>('submitted');
  const [selected, setSelected] = useState<ProviderRow | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [supportLoading, setSupportLoading] = useState(false);

  useEffect(() => {
    if (!roleLoading && !isAdmin) navigate('/');
  }, [roleLoading, isAdmin, navigate]);

  const load = async () => {
    setLoading(true);
    const [sup, prov] = await Promise.all([
      supabase
        .from('supplier_profiles')
        .select('id,user_id,company_name,city,state_province,verification_status,verification_documents,rejection_reason,created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('service_provider_profiles')
        .select('id,user_id,company_name,city,state_province,verification_status,verification_documents,rejection_reason,created_at')
        .order('created_at', { ascending: false }),
    ]);
    const merged: ProviderRow[] = [
      ...(sup.data || []).map((r: any) => ({ ...r, kind: 'supplier' as const })),
      ...(prov.data || []).map((r: any) => ({ ...r, kind: 'service_provider' as const })),
    ];
    setRows(merged);
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  const loadSupport = async () => {
    setSupportLoading(true);
    const { data } = await supabase
      .from('support_requests')
      .select('*')
      .order('created_at', { ascending: false });
    setSupportRequests(data ?? []);
    setSupportLoading(false);
  };

  const resolveRequest = async (id: string) => {
    setBusy(true);
    const { error } = await supabase
      .from('support_requests')
      .update({ status: 'resolved' })
      .eq('id', id);
    setBusy(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setSupportRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'resolved' } : r));
      toast({ title: 'Marked resolved' });
    }
  };

  const filtered = rows.filter((r) => (filter === 'all' ? true : r.verification_status === filter));

  const updateStatus = async (row: ProviderRow, status: string, rejection?: string) => {
    setBusy(true);
    const table = row.kind === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase
      .from(table)
      .update({
        verification_status: status,
        rejection_reason: rejection ?? null,
        reviewed_by: userData.user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', row.id);
    setBusy(false);
    if (error) {
      toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: `Provider ${status}`, description: row.company_name });
    setRejectOpen(false);
    setSelected(null);
    setReason('');
    load();
  };

  const statusBadge = (s: string) => {
    const variant =
      s === 'approved' ? 'default'
      : s === 'rejected' || s === 'suspended' ? 'destructive'
      : 'secondary';
    return <Badge variant={variant as any}>{s}</Badge>;
  };

  if (roleLoading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>;
  }
  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
        <p className="text-muted-foreground mb-6">Manage provider verification and support requests.</p>

        <Tabs defaultValue="providers" onValueChange={(v) => { if (v === 'support') loadSupport(); }}>
          <TabsList className="mb-6">
            <TabsTrigger value="providers">Provider Verification</TabsTrigger>
            <TabsTrigger value="support">Support Requests <span className="ml-1 text-xs opacity-70">({supportRequests.length || ''})</span></TabsTrigger>
          </TabsList>

          <TabsContent value="support">
            {supportLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
            ) : supportRequests.length === 0 ? (
              <p className="text-muted-foreground py-12 text-center">No support requests yet. Click the tab to load them.</p>
            ) : (
              <div className="grid gap-4">
                {supportRequests.map((r) => (
                  <Card key={r.id}>
                    <CardHeader className="flex flex-row items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <CardTitle className="text-base">{r.subject}</CardTitle>
                          <Badge variant={r.request_type === 'delete_account' ? 'destructive' : 'outline'}>
                            {r.request_type.replace(/_/g, ' ')}
                          </Badge>
                          <Badge variant={r.status === 'resolved' ? 'secondary' : 'default'}>
                            {r.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{r.name} · {r.email}</p>
                        <p className="text-sm mt-2 whitespace-pre-wrap">{r.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">{new Date(r.created_at).toLocaleString('en-ZA')}</p>
                      </div>
                      {r.status !== 'resolved' && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => resolveRequest(r.id)}>
                          <CheckCircle className="w-4 h-4 mr-1" /> Mark resolved
                        </Button>
                      )}
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="providers">
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="flex-wrap">
            {['submitted', 'under_review', 'pending', 'approved', 'rejected', 'suspended', 'all'].map((s) => (
              <TabsTrigger key={s} value={s}>
                {s} {s !== 'all' && <span className="ml-1 text-xs opacity-70">({rows.filter(r => r.verification_status === s).length})</span>}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={filter} className="mt-6">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
            ) : filtered.length === 0 ? (
              <p className="text-muted-foreground py-12 text-center">No providers in this state.</p>
            ) : (
              <div className="grid gap-4">
                {filtered.map((r) => (
                  <Card key={`${r.kind}-${r.id}`}>
                    <CardHeader className="flex flex-row items-start justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg">{r.company_name}</CardTitle>
                        <div className="flex flex-wrap gap-2 mt-2 items-center">
                          <Badge variant="outline">{r.kind === 'supplier' ? 'Supplier' : 'Service on Demand'}</Badge>
                          {statusBadge(r.verification_status)}
                          <span className="text-sm text-muted-foreground">{r.city}, {r.state_province}</span>
                        </div>
                        {r.rejection_reason && (
                          <p className="text-sm text-destructive mt-2">Rejection: {r.rejection_reason}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setSelected(r)}>
                          <Eye className="w-4 h-4 mr-1" /> View
                        </Button>
                        <Button size="sm" onClick={() => updateStatus(r, 'approved')} disabled={busy || r.verification_status === 'approved'}>
                          <ShieldCheck className="w-4 h-4 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => { setSelected(r); setRejectOpen(true); }} disabled={busy}>
                          <ShieldX className="w-4 h-4 mr-1" /> Reject
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <DocumentList docs={r.verification_documents} userId={r.user_id} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
          </TabsContent>
        </Tabs>

        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject {selected?.company_name}</DialogTitle>
            </DialogHeader>
            <Textarea placeholder="Reason for rejection (shared with provider)" value={reason} onChange={(e) => setReason(e.target.value)} rows={5} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
              <Button variant="destructive" disabled={!reason.trim() || busy} onClick={() => selected && updateStatus(selected, 'rejected', reason.trim())}>
                Reject Provider
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

const DocumentList = ({ docs, userId }: { docs: any; userId: string }) => {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const entries = docs && typeof docs === 'object' ? Object.entries(docs) : [];

  const sign = async (path: string, key: string) => {
    const { data } = await supabase.storage.from('verification-docs').createSignedUrl(path, 600);
    if (data?.signedUrl) setUrls((u) => ({ ...u, [key]: data.signedUrl }));
  };

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No verification documents uploaded yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {entries.map(([key, value]: [string, any]) => {
        const path = typeof value === 'string' ? value : value?.path;
        if (!path) return null;
        return (
          <div key={key} className="border rounded-md p-3 flex items-center justify-between">
            <span className="text-sm capitalize">{key.replace(/_/g, ' ')}</span>
            {urls[key] ? (
              <a className="text-sm text-primary underline" href={urls[key]} target="_blank" rel="noreferrer">Open</a>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => sign(path, key)}>Reveal</Button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default AdminDashboard;
