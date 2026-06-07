import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileCheck2, Loader2 } from 'lucide-react';

type Props = {
  kind: 'supplier' | 'service_provider';
  profileId: string;
  userId: string;
  verificationStatus: string;
  initialDocs?: Record<string, any> | null;
  rejectionReason?: string | null;
};

const DOC_FIELDS = [
  { key: 'id_document', label: 'ID document (RSA ID, passport)' },
  { key: 'proof_of_address', label: 'Proof of address (utility bill, lease)' },
  { key: 'business_registration', label: 'Business registration (CIPC)' },
  { key: 'tax_document', label: 'Tax clearance / SARS document' },
  { key: 'work_permit', label: 'Work permit / residency (if applicable)' },
  { key: 'references', label: 'References (letters, contacts)' },
  { key: 'certifications', label: 'Certifications / qualifications' },
];

export default function VerificationDocumentsUpload({
  kind, profileId, userId, verificationStatus, initialDocs, rejectionReason,
}: Props) {
  const { toast } = useToast();
  const [docs, setDocs] = useState<Record<string, { path: string; name: string }>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialDocs && typeof initialDocs === 'object') {
      const normalised: Record<string, { path: string; name: string }> = {};
      for (const [k, v] of Object.entries(initialDocs)) {
        if (typeof v === 'string') normalised[k] = { path: v, name: v.split('/').pop() || v };
        else if (v && typeof v === 'object' && (v as any).path) normalised[k] = v as any;
      }
      setDocs(normalised);
    }
  }, [initialDocs]);

  const handleUpload = async (key: string, file: File) => {
    setUploadingKey(key);
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${userId}/${kind}/${key}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('verification-docs').upload(path, file, { upsert: true });
    setUploadingKey(null);
    if (error) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
      return;
    }
    setDocs((d) => ({ ...d, [key]: { path, name: file.name } }));
    toast({ title: 'Uploaded', description: file.name });
  };

  const saveAndSubmit = async (status: 'submitted' | 'draft') => {
    setSubmitting(true);
    const table = kind === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
    const payload: any = { verification_documents: docs };
    if (status === 'submitted') {
      payload.verification_status = 'submitted';
      payload.verification_submitted_at = new Date().toISOString();
      payload.rejection_reason = null;
    }
    const { error } = await supabase.from(table).update(payload).eq('id', profileId);
    setSubmitting(false);
    if (error) {
      toast({ title: 'Save failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({
      title: status === 'submitted' ? 'Submitted for review' : 'Documents saved',
      description: status === 'submitted' ? 'An admin will review your application.' : 'You can come back and submit when ready.',
    });
  };

  const statusVariant =
    verificationStatus === 'approved' ? 'default'
    : verificationStatus === 'rejected' || verificationStatus === 'suspended' ? 'destructive'
    : 'secondary';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          Verification documents
          <Badge variant={statusVariant as any}>{verificationStatus}</Badge>
        </CardTitle>
        {rejectionReason && (
          <p className="text-sm text-destructive">Rejected: {rejectionReason}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Upload these documents so we can verify your business. Only you and our review team can access them.
        </p>

        {DOC_FIELDS.map((f) => {
          const existing = docs[f.key];
          return (
            <div key={f.key} className="border rounded-md p-3 flex items-center justify-between gap-3">
              <div>
                <Label className="text-sm font-medium">{f.label}</Label>
                {existing && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <FileCheck2 className="w-3 h-3" /> {existing.name}
                  </p>
                )}
              </div>
              <label className="cursor-pointer">
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={(e) => { const f2 = e.target.files?.[0]; if (f2) handleUpload(f.key, f2); }}
                />
                <Button asChild size="sm" variant="outline" disabled={uploadingKey === f.key}>
                  <span>
                    {uploadingKey === f.key ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 mr-1" />}
                    {existing ? 'Replace' : 'Upload'}
                  </span>
                </Button>
              </label>
            </div>
          );
        })}

        <div className="flex gap-2 pt-2">
          <Button variant="outline" onClick={() => saveAndSubmit('draft')} disabled={submitting}>
            Save draft
          </Button>
          <Button onClick={() => saveAndSubmit('submitted')} disabled={submitting || Object.keys(docs).length === 0}>
            {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Submit for review
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
